// Default configuration. Every key can be overridden by
//   1. a JSON file at <userData>/config.json  (~/.config/datenkrake-kiosk/config.json on Ubuntu)
//   2. environment variables (KIOSK_URL, KIOSK_ZOOM, KIOSK_HIDE_CURSOR, KIOSK_START_WINDOWED, ...)
//   3. CLI flags (--url=..., --windowed)
// Precedence: CLI > env > config.json > this file.
module.exports = {
  // Page to show.
  url: 'https://kiosk.datenkrake.gastspiel.rath.li/kiosk',

  // ---- Login with the phone (QR code) -----------------------------------
  // OAuth 2.0 Device Authorization Grant against Keycloak. The TV shows a QR
  // code, the phone logs in, the kiosk polls for the tokens and then sends
  // `Authorization: Bearer <id_token>` to `bearerHosts`. oauth2-proxy on the
  // server verifies that JWT (OAUTH2_PROXY_SKIP_JWT_BEARER_TOKENS=true +
  // OAUTH2_PROXY_OIDC_EXTRA_AUDIENCES=<clientId>). See README "Server setup".
  auth: {
    enabled: true,
    issuer: 'https://identitaet.rathblume.de/realms/datenkrake',
    // Public Keycloak client with "OAuth 2.0 Device Authorization Grant" enabled.
    clientId: 'datenkrake-kiosk',
    // offline_access → refresh token that survives the SSO session, so a reboot
    // doesn't need a new scan.
    scope: 'openid profile email offline_access',
    bearerHosts: ['kiosk.datenkrake.gastspiel.rath.li', 'datenkrake.gastspiel.rath.li'],
    // Which token goes into the Authorization header. The id_token's `aud` is the
    // client id, which is what oauth2-proxy checks by default.
    bearerToken: 'id_token',
  },

  // ---- Fallback when auth.enabled = false: classic cookie login ----------
  // Unauthenticated visitors are bounced to `unauthPath` (no login page there).
  // Login happens on the main dashboard domain; the cookie is
  // Domain=datenkrake.gastspiel.rath.li and therefore valid on the kiosk subdomain
  // too. When the shell lands on `unauthPath` it navigates to `loginUrl` once.
  // With auth.enabled = true, landing on `unauthPath` means the bearer token was
  // rejected → tokens are dropped and the QR code is shown again.
  unauthPath: '/stickbug',
  loginUrl:
    'https://datenkrake.gastspiel.rath.li/oauth2/start?rd=' +
    encodeURIComponent('https://kiosk.datenkrake.gastspiel.rath.li/kiosk'),

  // Hosts the shell may navigate to inside the window. Everything else is blocked.
  // The dashboard domain + Keycloak have to be allowed for the login flow.
  allowedHosts: [
    'kiosk.datenkrake.gastspiel.rath.li',
    'datenkrake.gastspiel.rath.li',
    'identitaet.rathblume.de',
  ],
  // Set to true to allow navigation to any https host (less strict).
  allowAnyHost: false,

  // The "hard" key combination. Modifiers must all be held; `key` is the
  // letter. It has to be pressed `presses` times within `pressWindowMs`.
  unlock: {
    modifiers: ['control', 'alt', 'shift'],
    key: 'w',
    presses: 2,
    pressWindowMs: 1500,
  },
  // Optional PIN required after the key combination (empty = no PIN).
  // The PIN is typed blind after the combo, then Enter. Wrong PIN = stays locked.
  unlockPin: '',

  // Automatically go back to kiosk mode after this many ms in windowed mode (0 = never).
  relockAfterMs: 0,

  // Same modifiers as `unlock` plus these letters:
  //   r = reload, h = go to start URL            (always)
  //   q = quit, d = devtools, l = logout (new QR) (only while unlocked)

  zoom: 1.0,
  hideCursor: false,
  alwaysOnTop: true,
  // Re-grab focus whenever the window loses it (only while locked). Turn off if an
  // on-screen keyboard (onboard, GNOME OSK) can't get input.
  refocusOnBlur: false,
  preventDisplaySleep: true,
  // Reload the page on this interval in ms (0 = never). Useful for long-running TVs.
  reloadEveryMs: 0,
  // Remove the mouse cursor / text selection / scrollbars like a real kiosk.
  kioskCss: true,
  // Start in windowed mode (for development).
  startWindowed: false,

  // ---- DMX lights (Enttec Open DMX USB) ----------------------------------
  // Only on the box the dongle is plugged into: set `"dmx": {"enabled": true}`
  // in its config.json (or KIOSK_DMX=1 / --dmx). That shell then drives the
  // lights from the state on the server (/kiosk/data/lights); every kiosk
  // switches them from the "Lichter" card. See README "DMX lights".
  dmx: {
    enabled: false,
    // 'auto' = the first FTDI 0403:6001 (Open DMX), else e.g. '/dev/ttyUSB0' or 'COM31'.
    port: 'auto',
    // Frames per second. DMX tops out at ~44; 30 is plenty and easy on the USB.
    fps: 30,
    // One entry per fixture. `id` becomes the entity light.<id> on the kiosk.
    // `channels`: dimmer | rgb | drgb | rgbw | drgbw, or a list per DMX slot
    // from `address` on, e.g. ["dimmer", "red", "green", "blue", 0, 0] for a
    // 6-channel PAR whose strobe and macro slots must stay at 0.
    lights: [
      { id: 'kiosk_1', name: 'Kiosk 1', address: 1, channels: 'rgb' },
      { id: 'kiosk_2', name: 'Kiosk 2', address: 4, channels: 'rgb' },
    ],
  },
};
