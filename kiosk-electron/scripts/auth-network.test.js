// Netzwerk-Robustheit von DeviceAuth (auth.js) – ohne Electron, ohne echten IdP.
// Aufruf im App-Verzeichnis:  node scripts/auth-network.test.js [pfad/zu/auth.js]
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Module = require('module');

// electron.safeStorage mocken (auth.js nutzt sonst den Keyring)
const origLoad = Module._load;
Module._load = function (req, ...rest) {
  if (req === 'electron') return { safeStorage: { isEncryptionAvailable: () => false } };
  return origLoad.call(this, req, ...rest);
};

// Zeit raffen: alle Timer höchstens 20 ms
const realSetTimeout = global.setTimeout;
global.setTimeout = (fn, ms, ...a) => realSetTimeout(fn, Math.min(ms, 20), ...a);
const sleep = (ms) => new Promise((r) => realSetTimeout(r, ms));

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = () => `x.${b64({ exp: Math.floor(Date.now() / 1000) + 300, email: 'kiosk@test' })}.y`;

// Simulierter Keycloak; net.up = false -> fetch() wirft wie bei fehlendem Netz
const net = { up: false, grant: 'ok' };
global.fetch = async (url) => {
  if (!net.up) throw new TypeError('fetch failed');
  const res = (status, body) => ({ ok: status < 300, status, json: async () => body });
  if (url.endsWith('/.well-known/openid-configuration'))
    return res(200, { token_endpoint: 'https://idp/token', device_authorization_endpoint: 'https://idp/device' });
  if (url === 'https://idp/token')
    return net.grant === 'invalid'
      ? res(400, { error: 'invalid_grant' })
      : res(200, { access_token: jwt(), id_token: jwt(), refresh_token: 'rt-neu' });
  return res(404, {});
};

const { DeviceAuth } = require(path.resolve(process.argv[2] || './auth.js'));

function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'auth-'));
  const store = path.join(dir, 'auth.json');
  fs.writeFileSync(store, JSON.stringify({ refresh_token: 'rt-alt' }));
  const a = new DeviceAuth({ issuer: 'https://idp', clientId: 'c', scope: 's', bearerHosts: [],
    bearerToken: 'id_token', storeFile: store, log: () => {} });
  const events = [];
  a.onChange = (s) => events.push(s);
  a.startDeviceLogin = async () => events.push('QR-CODE');
  net.up = false; net.grant = 'ok';
  return { a, store, events };
}

const tests = {
  'Start ohne Netz: Login bleibt, nach Netzrückkehr angemeldet': async () => {
    const { a, store } = setup();
    const r = await a.resume();
    assert.strictEqual(r, 'pending', `resume() soll 'pending' liefern, nicht ${r}`);
    assert.ok(fs.existsSync(store), 'gespeicherter Login wurde gelöscht');
    net.up = true; await sleep(200);
    assert.ok(a.isAuthenticated(), 'nach Netzrückkehr nicht angemeldet');
    clearTimeout(a.refreshTimer);
  },
  'invalid_grant: abmelden, genau ein unauthenticated-Event': async () => {
    const { a, store, events } = setup();
    net.up = true; net.grant = 'invalid';
    assert.strictEqual(await a.resume(), false);
    assert.ok(!fs.existsSync(store), 'ungültiger Login wurde nicht gelöscht');
    assert.deepStrictEqual(events.filter((e) => e === 'unauthenticated'), ['unauthenticated']);
  },
  'Netzausfall beim Refresh: Refresh-Schleife läuft weiter': async () => {
    const { a } = setup();
    net.up = true; await a.resume(); clearTimeout(a.refreshTimer);
    net.up = false; a.tokens.exp = 0;
    await a.refresh().catch(() => {}); // genau das macht der Refresh-Timer
    net.up = true; await sleep(250);
    assert.ok(a.isAuthenticated(), 'nach Netzrückkehr nicht wieder angemeldet');
    clearTimeout(a.refreshTimer);
  },
};

(async () => {
  let failed = 0;
  for (const [name, fn] of Object.entries(tests)) {
    try { await fn(); console.log(`ok    ${name}`); }
    catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
  }
  console.log(failed ? `\n${failed} Test(s) fehlgeschlagen` : '\nAlle Tests bestanden');
  process.exit(failed ? 1 : 0);
})();
