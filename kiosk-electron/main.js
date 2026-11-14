'use strict';
// Datenkrake kiosk shell.
//
// Locked (default): fullscreen kiosk window, always on top, no menu, no frame,
// close / Alt+F4 / Ctrl+Q / window-all-closed are all swallowed. Leaving
// fullscreen is reverted immediately. The only way out is the unlock combo
// (see kiosk.config.js), which switches to a normal resizable window that can
// be closed like any other. Pressing the combo again re-locks.

const {
  app,
  BrowserWindow,
  Menu,
  powerSaveBlocker,
  session,
  dialog,
} = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DeviceAuth } = require('./auth.js');

// ------------------------------------------------- linux session env fix ----
// When the shell is started from outside the desktop session (sudo, an ssh
// shell with DISPLAY=:0, a systemd unit before the session env was imported)
// the X cookie and the session bus are missing. Chromium then prints
// "Authorization required, but no authorization protocol specified", the GPU
// process dies and rendering falls back to the slow X11 software path.
// Repair what we can before any child process is spawned.
if (process.platform === 'linux') {
  const env = process.env;
  const uid = process.getuid();
  const readable = (f) => {
    try {
      fs.accessSync(f, fs.constants.R_OK);
      return true;
    } catch {
      return false;
    }
  };
  const runDir = env.XDG_RUNTIME_DIR || `/run/user/${uid}`;
  env.XDG_RUNTIME_DIR = runDir;
  // GNOME on Wayland (Ubuntu default): DISPLAY=:0 is XWayland, whose cookie is
  // .mutter-Xwaylandauth.*; native Wayland needs no cookie at all → prefer it.
  if (!env.WAYLAND_DISPLAY) {
    try {
      const sock = fs.readdirSync(runDir).filter((f) => /^wayland-\d+$/.test(f)).sort()[0];
      if (sock) env.WAYLAND_DISPLAY = sock;
    } catch {
      /* ignore */
    }
  }
  if (env.DISPLAY && !readable(env.XAUTHORITY || '')) {
    const candidates = [path.join(runDir, 'gdm/Xauthority'), path.join(os.homedir(), '.Xauthority')];
    try {
      for (const f of fs.readdirSync(runDir)) if (f.startsWith('.mutter-Xwaylandauth')) candidates.push(path.join(runDir, f));
    } catch {
      /* ignore */
    }
    try {
      for (const d of fs.readdirSync('/run/user')) {
        candidates.push(`/run/user/${d}/gdm/Xauthority`);
        try {
          for (const f of fs.readdirSync(`/run/user/${d}`)) if (f.startsWith('.mutter-Xwaylandauth')) candidates.push(`/run/user/${d}/${f}`);
        } catch {
          /* ignore */
        }
      }
    } catch {
      /* ignore */
    }
    const found = candidates.find(readable);
    if (found) env.XAUTHORITY = found;
  }
  const bus = `/run/user/${uid}/bus`;
  if (!/^(unix|tcp|unixexec):/.test(env.DBUS_SESSION_BUS_ADDRESS || '')) {
    if (fs.existsSync(bus)) env.DBUS_SESSION_BUS_ADDRESS = `unix:path=${bus}`;
    else delete env.DBUS_SESSION_BUS_ADDRESS;
  }
  if (!env.ELECTRON_OZONE_PLATFORM_HINT) {
    env.ELECTRON_OZONE_PLATFORM_HINT = env.WAYLAND_DISPLAY ? 'wayland' : 'x11';
  }
}

// ---------------------------------------------------------------- config ----

const defaults = require('./kiosk.config.js');

function loadConfig() {
  const cfg = JSON.parse(JSON.stringify(defaults));

  // 1. <userData>/config.json
  const userFile = path.join(app.getPath('userData'), 'config.json');
  if (fs.existsSync(userFile)) {
    try {
      Object.assign(cfg, JSON.parse(fs.readFileSync(userFile, 'utf8')));
      log(`config: loaded ${userFile}`);
    } catch (err) {
      log(`config: ${userFile} is not valid JSON (${err.message}), ignoring`);
    }
  }

  // 2. env
  const env = process.env;
  const bool = (v) => v === '1' || v === 'true' || v === 'yes';
  if (env.KIOSK_URL) cfg.url = env.KIOSK_URL;
  if (env.KIOSK_LOGIN_URL) cfg.loginUrl = env.KIOSK_LOGIN_URL;
  if (env.KIOSK_ZOOM) cfg.zoom = Number(env.KIOSK_ZOOM) || cfg.zoom;
  if (env.KIOSK_HIDE_CURSOR) cfg.hideCursor = bool(env.KIOSK_HIDE_CURSOR);
  if (env.KIOSK_START_WINDOWED) cfg.startWindowed = bool(env.KIOSK_START_WINDOWED);
  if (env.KIOSK_ALWAYS_ON_TOP) cfg.alwaysOnTop = bool(env.KIOSK_ALWAYS_ON_TOP);
  if (env.KIOSK_REFOCUS_ON_BLUR) cfg.refocusOnBlur = bool(env.KIOSK_REFOCUS_ON_BLUR);
  if (env.KIOSK_ALLOW_ANY_HOST) cfg.allowAnyHost = bool(env.KIOSK_ALLOW_ANY_HOST);
  if (env.KIOSK_UNLOCK_PIN !== undefined) cfg.unlockPin = env.KIOSK_UNLOCK_PIN;
  if (env.KIOSK_RELOAD_EVERY_MS) cfg.reloadEveryMs = Number(env.KIOSK_RELOAD_EVERY_MS) || 0;
  if (env.KIOSK_RELOCK_AFTER_MS) cfg.relockAfterMs = Number(env.KIOSK_RELOCK_AFTER_MS) || 0;

  // 3. CLI
  for (const arg of process.argv.slice(1)) {
    if (arg.startsWith('--url=')) cfg.url = arg.slice('--url='.length);
    else if (arg === '--windowed') cfg.startWindowed = true;
    else if (arg === '--hide-cursor') cfg.hideCursor = true;
    else if (arg.startsWith('--zoom=')) cfg.zoom = Number(arg.slice('--zoom='.length)) || cfg.zoom;
  }

  cfg.auth = Object.assign({}, defaults.auth, cfg.auth || {});
  if (env.KIOSK_AUTH !== undefined) cfg.auth.enabled = bool(env.KIOSK_AUTH);
  if (env.KIOSK_AUTH_ISSUER) cfg.auth.issuer = env.KIOSK_AUTH_ISSUER;
  if (env.KIOSK_AUTH_CLIENT_ID) cfg.auth.clientId = env.KIOSK_AUTH_CLIENT_ID;
  cfg.unlock = Object.assign({}, defaults.unlock, cfg.unlock || {});
  cfg.unlock.key = String(cfg.unlock.key).toLowerCase();
  cfg.unlock.modifiers = (cfg.unlock.modifiers || []).map((m) => String(m).toLowerCase());
  cfg.unlock.presses = Math.max(1, Number(cfg.unlock.presses) || 1);
  cfg.dmx = Object.assign({}, defaults.dmx, cfg.dmx || {});
  if (env.KIOSK_DMX !== undefined) cfg.dmx.enabled = bool(env.KIOSK_DMX);
  if (env.KIOSK_DMX_PORT) cfg.dmx.port = env.KIOSK_DMX_PORT;
  for (const arg of process.argv.slice(1)) {
    if (arg === '--dmx') cfg.dmx.enabled = true;
    else if (arg.startsWith('--dmx-port=')) cfg.dmx.port = arg.slice('--dmx-port='.length);
  }
  return cfg;
}

// DMX lights bridge (only on the box with the Open DMX dongle, cfg.dmx.enabled).
let lightsBridge = null;
function startLights(ses) {
  if (!cfg.dmx.enabled) return;
  try {
    const { LightsBridge } = require('./lights-bridge.js');
    lightsBridge = new LightsBridge({
      origin: new URL(cfg.url).origin,
      dmx: cfg.dmx,
      // the window's session: same cookies, and auth.install() adds the bearer
      fetch: (url, init) => ses.fetch(url, init),
      bearer: () => (auth ? auth.bearer() : null),
      log,
    }).start();
  } catch (e) {
    log(`lights: not started: ${e.message}`);
  }
}

function log(...args) {
  const ts = new Date().toISOString();
  console.log(`[kiosk ${ts}]`, ...args);
}

// ------------------------------------------------------------- app setup ----

// Only one instance. A second launch just focuses the running one.
if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

app.setName('datenkrake-kiosk');
// Stable userData dir so the SSO cookie survives updates and repackaging.
app.setPath('userData', path.join(app.getPath('appData'), 'datenkrake-kiosk'));

// TV-friendly chromium flags.
app.commandLine.appendSwitch('disable-pinch');
app.commandLine.appendSwitch('overscroll-history-navigation', '0');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-features', 'TranslateUI');
// Animated wheel/keyboard scrolling; Chromium leaves it off on Linux.
app.commandLine.appendSwitch('enable-smooth-scrolling');
// Old TV boxes / VMs without usable GL: KIOSK_DISABLE_GPU=1 (or --disable-gpu).
if (process.env.KIOSK_DISABLE_GPU === '1' || process.argv.includes('--disable-gpu')) {
  app.disableHardwareAcceleration();
}

let cfg;
let auth = null; // DeviceAuth when cfg.auth.enabled
let mode = 'app'; // 'app' | 'login' — what the window is currently showing
let win = null;
let locked = true;
let quitting = false;
let powerBlockerId = null;
let relockTimer = null;
let reloadTimer = null;
let retryTimer = null;
let retryDelay = 3000;

// Unlock-combo state.
let comboPresses = [];
let pinBuffer = null; // null = not entering a PIN, string = digits typed so far

// ------------------------------------------------------------- helpers ----

function hostAllowed(urlStr) {
  let u;
  try {
    u = new URL(urlStr);
  } catch {
    return false;
  }
  if (u.protocol === 'about:' || u.protocol === 'data:') return true;
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
  if (cfg.allowAnyHost) return true;
  return cfg.allowedHosts.some((h) => u.hostname === h || u.hostname.endsWith('.' + h));
}

const PAGE_CSS = `html,body{height:100%;margin:0;background:#0b0d10;color:#c9d1d9;font:18px/1.5 system-ui,sans-serif}
.c{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.75rem;text-align:center;padding:2rem;box-sizing:border-box}
h1{font-size:1.6rem;font-weight:500;margin:0}p{margin:0;color:#8b949e}code{color:#8b949e;font-size:.9em}
.qr{width:min(48vh,60vw);height:min(48vh,60vw);margin:1rem 0}.qr svg{width:100%;height:100%;display:block}
.code{font:600 2.4rem/1 ui-monospace,monospace;letter-spacing:.15em;color:#e6edf3;border:1px solid #30363d;padding:.5rem 1rem;border-radius:4px}
.small{font-size:.85rem;color:#6e7681}`;

function page(bodyHtml) {
  const html = `<!doctype html><meta charset="utf-8"><title>Datenkrake Kiosk</title><style>${PAGE_CSS}</style>${bodyHtml}`;
  return 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
}

function offlinePage(reason) {
  return page(`<div class="c"><h1>Verbindung wird hergestellt …</h1>
<p>${escapeHtml(reason || '')}</p>
<p><code>${escapeHtml(cfg.url)}</code></p></div>`);
}

function loginPage(device) {
  if (!device) {
    return page(`<div class="c"><h1>Anmeldung wird vorbereitet …</h1>
<p><code>${escapeHtml(cfg.auth.issuer)}</code></p></div>`);
  }
  const expiresMin = Math.max(1, Math.round((device.expires_at - Date.now()) / 60000));
  return page(`<div class="c">
<h1>Mit dem Handy anmelden</h1>
<p>QR-Code scannen, auf dem Handy einloggen und den Code bestätigen.</p>
<div class="qr">${device.qrSvg}</div>
<div class="code">${escapeHtml(device.user_code)}</div>
<p class="small">oder <code>${escapeHtml(device.verification_uri)}</code> öffnen und den Code eingeben · gültig ${expiresMin} min</p>
</div>`);
}

function showLogin() {
  mode = 'login';
  clearTimeout(retryTimer);
  if (win && !win.isDestroyed()) win.loadURL(loginPage(auth && auth.device));
}

function showApp() {
  mode = 'app';
  if (win && !win.isDestroyed()) win.loadURL(cfg.url);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function scheduleRetry(reason) {
  clearTimeout(retryTimer);
  log(`load failed (${reason}); retrying in ${retryDelay / 1000}s`);
  retryTimer = setTimeout(() => {
    retryDelay = Math.min(retryDelay * 2, 60000);
    if (win && !win.isDestroyed() && mode === 'app') win.loadURL(cfg.url);
  }, retryDelay);
}

// ---------------------------------------------------------- lock state ----

function applyLocked(w) {
  locked = true;
  clearTimeout(relockTimer);
  w.setMenuBarVisibility(false);
  w.setClosable(false);
  w.setMinimizable(false);
  if (process.platform !== 'linux') w.setResizable(false); // see createWindow()
  w.setMovable(false);
  w.setKiosk(true);
  w.setFullScreen(true);
  if (cfg.alwaysOnTop) w.setAlwaysOnTop(true, 'screen-saver');
  w.focus();
  w.webContents.closeDevTools();
  log('LOCKED (kiosk mode)');
}

function applyUnlocked(w) {
  locked = false;
  w.setAlwaysOnTop(false);
  w.setKiosk(false);
  w.setFullScreen(false);
  w.setClosable(true);
  w.setMinimizable(true);
  w.setResizable(true);
  w.setMovable(true);
  w.setMenuBarVisibility(false);
  const { width, height } = require('electron').screen.getPrimaryDisplay().workAreaSize;
  w.setSize(Math.round(width * 0.8), Math.round(height * 0.8));
  w.center();
  log('UNLOCKED (windowed mode) — window can now be closed');
  if (cfg.relockAfterMs > 0) {
    clearTimeout(relockTimer);
    relockTimer = setTimeout(() => {
      if (win && !win.isDestroyed() && !locked) applyLocked(win);
    }, cfg.relockAfterMs);
  }
}

function toggleLock(w) {
  if (locked) applyUnlocked(w);
  else applyLocked(w);
}

// ------------------------------------------------------- key handling ----

function modifiersHeld(input) {
  const want = new Set(cfg.unlock.modifiers);
  const have = {
    control: !!input.control,
    alt: !!input.alt,
    shift: !!input.shift,
    meta: !!input.meta,
  };
  for (const m of ['control', 'alt', 'shift', 'meta']) {
    if (want.has(m) !== have[m]) return false;
  }
  return true;
}

function handleInput(w, event, input) {
  if (input.type !== 'keyDown') return;
  const key = String(input.key || '').toLowerCase();

  // PIN entry after the combo (typed blind, Enter to confirm, Escape to abort).
  if (pinBuffer !== null) {
    event.preventDefault();
    if (key === 'enter') {
      const ok = pinBuffer === String(cfg.unlockPin);
      pinBuffer = null;
      if (ok) toggleLock(w);
      else log('wrong PIN');
    } else if (key === 'escape') {
      pinBuffer = null;
    } else if (key === 'backspace') {
      pinBuffer = pinBuffer.slice(0, -1);
    } else if (key.length === 1) {
      pinBuffer += key;
    }
    return;
  }

  if (!modifiersHeld(input)) {
    // While locked, swallow the usual escape hatches even if some WM/menu
    // would forward them. (Alt+F4 never reaches here; it's handled in 'close'.)
    if (locked && (key === 'f11' || (input.control && (key === 'w' || key === 'q')))) {
      event.preventDefault();
    }
    return;
  }

  // Modifiers held → one of our combos.
  if (key === cfg.unlock.key) {
    event.preventDefault();
    const now = Date.now();
    comboPresses = comboPresses.filter((t) => now - t <= cfg.unlock.pressWindowMs);
    comboPresses.push(now);
    if (comboPresses.length >= cfg.unlock.presses) {
      comboPresses = [];
      if (locked && cfg.unlockPin) {
        pinBuffer = '';
        log('combo accepted, waiting for PIN + Enter');
      } else {
        toggleLock(w);
      }
    } else {
      log(`combo ${comboPresses.length}/${cfg.unlock.presses}`);
    }
    return;
  }

  switch (key) {
    case 'r':
      event.preventDefault();
      w.webContents.reloadIgnoringCache();
      break;
    case 'h':
      event.preventDefault();
      if (mode === 'login') w.loadURL(loginPage(auth && auth.device));
      else w.loadURL(cfg.url);
      break;
    case 'l':
      if (!locked && auth) {
        event.preventDefault();
        log('logout requested');
        auth.stopDeviceLogin();
        auth.clear();
      }
      break;
    case 'q':
      if (!locked) {
        event.preventDefault();
        quitting = true;
        app.quit();
      }
      break;
    case 'd':
      if (!locked) {
        event.preventDefault();
        w.webContents.toggleDevTools();
      }
      break;
    default:
      break;
  }
}

// ----------------------------------------------------------- window ----

function createWindow() {
  const w = new BrowserWindow({
    show: false,
    // Real frame so windowed mode has a title bar; it's invisible in kiosk mode.
    frame: true,
    kiosk: !cfg.startWindowed,
    fullscreen: !cfg.startWindowed,
    alwaysOnTop: cfg.alwaysOnTop && !cfg.startWindowed,
    closable: cfg.startWindowed,
    minimizable: cfg.startWindowed,
    // Linux: keep resizable. Electron implements "not resizable" as min = max =
    // current size, which pins the window at 1280x720 under Wayland – fullscreen
    // is granted by the compositor but the window never grows.
    resizable: cfg.startWindowed || process.platform === 'linux',
    autoHideMenuBar: true,
    backgroundColor: '#0b0d10',
    width: 1280,
    height: 720,
    webPreferences: {
      partition: 'persist:kiosk', // keeps the SSO cookie across restarts
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      zoomFactor: cfg.zoom,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });
  win = w;
  locked = !cfg.startWindowed;

  const wc = w.webContents;

  // Close / Alt+F4 / SIGINT-triggered close: refuse while locked.
  w.on('close', (e) => {
    if (locked && !quitting) {
      e.preventDefault();
      log('close blocked (locked)');
      w.focus();
    }
  });

  // Anything that tries to leave fullscreen while locked is reverted.
  w.on('leave-full-screen', () => {
    if (locked && !quitting) setImmediate(() => !w.isDestroyed() && w.setFullScreen(true));
  });
  w.on('leave-html-full-screen', () => {
    if (locked && !quitting) setImmediate(() => !w.isDestroyed() && w.setFullScreen(true));
  });
  w.on('minimize', () => {
    if (locked && !quitting) setImmediate(() => !w.isDestroyed() && w.restore());
  });
  w.on('blur', () => {
    if (locked && cfg.refocusOnBlur && !quitting) setImmediate(() => !w.isDestroyed() && w.focus());
  });

  w.on('closed', () => {
    win = null;
    // A locked window vanished without us quitting (should not happen) → recreate.
    if (locked && !quitting) {
      log('window disappeared while locked — recreating');
      setTimeout(createWindow, 500);
    }
  });

  wc.on('before-input-event', (e, input) => handleInput(w, e, input));

  // Navigation policy.
  wc.on('will-navigate', (e, url) => {
    if (!hostAllowed(url)) {
      e.preventDefault();
      log(`blocked navigation to ${url}`);
    }
  });
  wc.setWindowOpenHandler(({ url }) => {
    // No popups. Same-host links open in place.
    if (hostAllowed(url)) w.loadURL(url);
    else log(`blocked popup to ${url}`);
    return { action: 'deny' };
  });

  // SSO: landing on the unauth page means the server rejected us.
  //  - device-flow auth: the bearer token is invalid → drop it, show the QR again
  //  - cookie fallback: run the classic login flow once
  let lastLoginRedirect = 0;
  wc.on('did-navigate', (_e, url) => {
    let u;
    try {
      u = new URL(url);
    } catch {
      return;
    }
    if (!cfg.unauthPath || u.pathname !== cfg.unauthPath) return;
    if (auth) {
      if (auth.isAuthenticated()) {
        log('server rejected the bearer token → logging out');
        auth.clear(); // onChange → showLogin + new device code
      } else if (mode !== 'login') {
        showLogin();
      }
      return;
    }
    if (cfg.loginUrl && Date.now() - lastLoginRedirect > 30000) {
      lastLoginRedirect = Date.now();
      log('not authenticated → starting SSO login');
      w.loadURL(cfg.loginUrl);
    }
  });

  // Recovery.
  wc.on('did-fail-load', (_e, code, desc, url, isMainFrame) => {
    if (!isMainFrame || code === -3 /* aborted */) return;
    w.loadURL(offlinePage(`${desc} (${code})`));
    scheduleRetry(`${desc} ${url}`);
  });
  wc.on('did-finish-load', () => {
    const url = wc.getURL();
    if (url.startsWith('data:')) return;
    retryDelay = 3000;
    clearTimeout(retryTimer);
    if (cfg.kioskCss || cfg.hideCursor) {
      const css = [
        cfg.kioskCss ? '::-webkit-scrollbar{display:none} html{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:none}' : '',
        cfg.hideCursor ? '*,*::before,*::after{cursor:none!important}' : '',
      ].join('');
      wc.insertCSS(css).catch(() => {});
    }
  });
  wc.on('render-process-gone', (_e, details) => {
    log(`renderer gone (${details.reason}); reloading`);
    setTimeout(() => !w.isDestroyed() && (mode === 'login' ? showLogin() : showApp()), 1000);
  });
  wc.on('unresponsive', () => {
    log('page unresponsive; reloading in 30s unless it recovers');
    const t = setTimeout(() => !w.isDestroyed() && wc.reloadIgnoringCache(), 30000);
    wc.once('responsive', () => clearTimeout(t));
  });
  wc.on('context-menu', (e) => {
    if (locked) e.preventDefault();
  });

  w.once('ready-to-show', () => {
    w.show();
    if (locked) applyLocked(w);
    else applyUnlocked(w);
  });

  if (mode === 'login') w.loadURL(loginPage(auth && auth.device));
  else w.loadURL(cfg.url);

  if (cfg.reloadEveryMs > 0) {
    clearInterval(reloadTimer);
    reloadTimer = setInterval(() => {
      if (win && !win.isDestroyed() && locked && mode === 'app') win.webContents.reload();
    }, cfg.reloadEveryMs);
  }
  return w;
}

// ------------------------------------------------------------ lifecycle ----

app.on('second-instance', () => {
  if (win && !win.isDestroyed()) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.on('window-all-closed', () => {
  // Only exit if we were unlocked (the user closed the window on purpose).
  if (!locked || quitting) app.quit();
});

app.on('before-quit', (e) => {
  if (locked && !quitting) {
    e.preventDefault();
    log('quit blocked (locked)');
  }
});

app.on('activate', () => {
  if (!win) createWindow();
});

// Let a real service stop (systemd → SIGTERM) end the process cleanly.
for (const sig of ['SIGTERM', 'SIGHUP']) {
  process.on(sig, () => {
    log(`${sig} received; exiting`);
    quitting = true;
    locked = false;
    app.quit();
  });
}

app.whenReady().then(async () => {
  cfg = loadConfig();
  log(`url: ${cfg.url}`);
  log(
    `unlock: hold ${cfg.unlock.modifiers.join('+')} and press "${cfg.unlock.key}" ${cfg.unlock.presses}x` +
      (cfg.unlockPin ? ', then PIN + Enter' : '')
  );
  log(`config file: ${path.join(app.getPath('userData'), 'config.json')}`);

  // No application menu → no Ctrl+Q / Ctrl+W / Ctrl+R accelerators at all.
  Menu.setApplicationMenu(null);

  if (cfg.preventDisplaySleep) {
    powerBlockerId = powerSaveBlocker.start('prevent-display-sleep');
  }

  // No permission prompts on a kiosk.
  const ses = session.fromPartition('persist:kiosk');
  ses.setPermissionRequestHandler((_wc, permission, cb) => {
    cb(['fullscreen', 'clipboard-read', 'clipboard-sanitized-write'].includes(permission));
  });

  if (cfg.auth.enabled) {
    auth = new DeviceAuth({
      issuer: cfg.auth.issuer,
      clientId: cfg.auth.clientId,
      scope: cfg.auth.scope,
      // Always include the kiosk URL's own host, so a KIOSK_URL override works.
      bearerHosts: [...new Set([...(cfg.auth.bearerHosts || []), new URL(cfg.url).hostname])],
      bearerToken: cfg.auth.bearerToken || 'id_token',
      storeFile: path.join(app.getPath('userData'), 'auth.json'),
      log,
    });
    auth.install(ses);
    auth.onChange = (state) => {
      if (state === 'authenticated') {
        if (mode === 'login') showApp();
      } else if (state === 'unauthenticated') {
        // logged out / token rejected → new QR code
        showLogin();
        auth.startDeviceLogin().catch((e) => auth._retryStart(e));
      } else if (state === 'device') {
        // new code (first one, or the previous expired) → refresh the page
        if (mode === 'login') showLogin();
      }
    };
    log(`auth: device flow via ${cfg.auth.issuer} (client ${cfg.auth.clientId})`);
    // Decide the first screen before the window exists to avoid a flash.
    let ok = false;
    try {
      ok = await auth.resume();
    } catch {
      ok = false;
    }
    if (ok === 'pending') {
      // Login server not reachable yet (e.g. router still booting): keep the
      // stored session. The "preparing login" page stays up until the background
      // refresh succeeds → onChange('authenticated') → showApp().
      mode = 'login';
    } else if (!ok) {
      mode = 'login';
      auth.startDeviceLogin().catch((e) => auth._retryStart(e));
    }
  }

  createWindow();
  startLights(ses);
});

app.on('will-quit', (e) => {
  if (powerBlockerId !== null && powerSaveBlocker.isStarted(powerBlockerId)) {
    powerSaveBlocker.stop(powerBlockerId);
  }
  // Send one dark frame and close the port before exiting (at most 1 s).
  if (lightsBridge) {
    const b = lightsBridge;
    lightsBridge = null;
    e.preventDefault();
    Promise.race([b.stop(), new Promise((r) => setTimeout(r, 1000))]).finally(() => app.quit());
  }
});

process.on('uncaughtException', (err) => {
  log('uncaught exception:', err && err.stack ? err.stack : err);
  // Keep the kiosk alive; if the window is gone the 'closed' handler recreates it.
  if (!win && !quitting) {
    try {
      createWindow();
    } catch (e) {
      dialog.showErrorBox('Datenkrake Kiosk', String(e));
    }
  }
});
