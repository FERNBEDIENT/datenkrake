# Datenkrake Kiosk (Electron shell for the touch TV)

Fullscreen, unclosable Electron window that shows
`https://kiosk.datenkrake.gastspiel.rath.li/kiosk`. Meant for an Ubuntu box
plugged into the convention TV. Login happens on your phone via QR code.

Lives outside the pnpm workspace on purpose (own `npm install`, own lockfile) —
adding Electron to the monorepo would change `pnpm-lock.yaml` and break the
Docker `--frozen-lockfile` build.

## Behaviour

| state | what it does |
|---|---|
| **locked** (default on start) | kiosk + fullscreen, always on top, no menu, no frame, no context menu. `close`, Alt+F4, Ctrl+W, Ctrl+Q, F11, minimize and "leave fullscreen" are all swallowed. Quit requests (`app.quit`, window-all-closed) are refused. If the window somehow disappears it is recreated. |
| **unlocked** | normal resizable window with a title bar. Can be closed / quit like any app. |

Extras: single instance, display sleep blocked, renderer crash → reload,
page unresponsive 30 s → reload, network down → "Verbindung wird hergestellt"
page with exponential retry, navigation restricted to the allowed hosts
(dashboard, kiosk, Keycloak), no popups, no permission prompts, scrollbars
and text selection hidden, optional hidden cursor.

## Key combinations

Hold **Ctrl + Alt + Shift** and press:

| key | effect |
|---|---|
| **W W** (twice within 1.5 s) | toggle locked ⇄ windowed. With `unlockPin` set: type the PIN blind, then Enter. |
| R | reload (ignoring cache) |
| H | back to the start URL |
| Q | quit — *only while unlocked* |
| D | devtools — *only while unlocked* |
| L | logout → shows a fresh QR code — *only while unlocked* |

The combo is checked in the main process (`before-input-event`), so the page
can't intercept it and no global shortcut is registered system-wide. Ctrl+Alt+F-keys
are deliberately avoided (they switch VTs on Linux).

## Login with the phone (QR code)

The kiosk is behind oauth2-proxy + Keycloak. The TV has no keyboard, so the
shell uses the **OAuth 2.0 Device Authorization Grant** (RFC 8628):

1. Shell asks Keycloak for a device code and shows `verification_uri_complete`
   as a QR code (plus the short code as text).
2. You scan it, log in on the phone, confirm the code.
3. Shell polls the token endpoint, gets `id_token` + `refresh_token`
   (`offline_access` → survives reboots; stored encrypted in
   `~/.config/datenkrake-kiosk/auth.json`).
4. Every request to the kiosk host carries `Authorization: Bearer <id_token>`.
   oauth2-proxy validates that JWT instead of looking for a cookie. The token
   is refreshed in the background a minute before it expires.
5. If the server ever bounces us to `/stickbug` anyway, the token is dropped
   and a new QR code appears.

### Server setup (one-time)

1. **Keycloak** — public client `datenkrake-kiosk` in realm `datenkrake` with
   *OAuth 2.0 Device Authorization Grant* enabled, standard/direct flows off,
   `offline_access` as optional scope:
   ```sh
   KC_ADMIN_PASSWORD=… bash scripts/keycloak-create-kiosk-client.sh
   ```
   (or click it together in the admin console — the script just does that.)
2. **oauth2-proxy** — already in `infra/compose.prod.yml`:
   ```
   OAUTH2_PROXY_SKIP_JWT_BEARER_TOKENS: "true"
   OAUTH2_PROXY_OIDC_EXTRA_AUDIENCES: datenkrake-kiosk
   ```
   Roll it out on the server: `docker compose --env-file .env -f infra/compose.prod.yml up -d oauth2-proxy`.
   nginx forwards the `Authorization` header into the `auth_request` subrequest
   unchanged, so no nginx change is needed.

Set `auth.enabled: false` to fall back to the old behaviour (cookie login on
the dashboard domain, redirected automatically when the shell lands on `/stickbug`).

## Configuration

Defaults in [kiosk.config.js](kiosk.config.js). Override (in this order of
precedence) via CLI flags (`--url=… --windowed --hide-cursor --zoom=1.25`),
env vars (`KIOSK_URL`, `KIOSK_ZOOM`, `KIOSK_HIDE_CURSOR`, `KIOSK_UNLOCK_PIN`,
`KIOSK_START_WINDOWED`, `KIOSK_ALWAYS_ON_TOP`, `KIOSK_REFOCUS_ON_BLUR`,
`KIOSK_RELOAD_EVERY_MS`, `KIOSK_RELOCK_AFTER_MS`, `KIOSK_AUTH`,
`KIOSK_AUTH_ISSUER`, `KIOSK_AUTH_CLIENT_ID`, `KIOSK_ALLOW_ANY_HOST`) or a JSON
file at `~/.config/datenkrake-kiosk/config.json`, e.g.

```json
{ "hideCursor": true, "unlockPin": "2468", "unlock": { "presses": 3 } }
```

To resize the UI on the TV itself, use the kiosk page's own setting instead:
Einstellungen → System → Anzeige. It's stored per device in the page's
localStorage (kept in the `persist:kiosk` partition) and multiplies with `zoom`.

## Development

```sh
cd kiosk-electron
npm install
npm start                # locked, fullscreen — Ctrl+Alt+Shift+W W to get out
npm run start:windowed   # starts unlocked
node scripts/smoke.js    # automated check: close is refused, combo unlocks, quit works
```

## Build for Ubuntu

```sh
npm run dist:wsl         # from Windows: builds inside the "Ubuntu" WSL distro
npm run dist             # on a Linux host / inside WSL
```

Output: `dist/datenkrake-kiosk-1.0.7.deb` and `dist/datenkrake-kiosk-1.0.7.AppImage`.

`dist:wsl` runs [scripts/build-linux-wsl.sh](scripts/build-linux-wsl.sh): it
installs Node 22 into WSL if missing, rsyncs the sources to
`~/build/datenkrake-kiosk` on the Linux side (the Windows `node_modules` holds
the Windows Electron binary and must not be reused), runs `npm ci` +
`electron-builder --linux`, and copies the artifacts back to `dist/`.
Building Linux targets directly on Windows does not work (app-builder crashes).

## Install on the TV box (Ubuntu 22.04 – 26.04)

```sh
sudo apt install ./datenkrake-kiosk-1.0.7.deb
datenkrake-kiosk                 # that's it — fullscreen, locked
```

Works from the app grid, a terminal inside the session, an ssh shell, or via
`sudo`. The installed `datenkrake-kiosk` is a wrapper
([build/launcher.sh](build/launcher.sh), put in place by
[scripts/after-pack.js](scripts/after-pack.js); the real Electron binary is
`datenkrake-kiosk.bin` next to it). It finds the graphical session via
`loginctl`, re-execs as the session user if started as root, picks X11/XWayland
with its auth cookie (`/run/user/<uid>/gdm/Xauthority` or
`.mutter-Xwaylandauth.*`) or falls back to native Wayland, sets the session bus
and runs the binary with `--no-sandbox`. `datenkrake-kiosk --windowed` for an
unlocked window. Stop it with the unlock combo + close, Ctrl+Alt+Shift+Q, or
`pkill -f datenkrake-kiosk.bin`. Env knobs: `KIOSK_FORCE_WAYLAND=1`,
`KIOSK_DISABLE_GPU=1`, `KIOSK_SANDBOX=1`, `KIOSK_NO_WRAPPER=1`, plus every
`KIOSK_*` from the configuration section.

Optional extras via `install.sh` (autostart on login, screen-blanking off,
`kiosk` as a short alias):

```sh
sudo bash linux/install.sh dist/datenkrake-kiosk-1.0.7.deb <desktop-user>
```

Then enable **automatic login** for that user (Settings → Users, or
`AutomaticLogin=<user>` in `/etc/gdm3/custom.conf`) and reboot. First boot
shows the QR code; after that the stored refresh token logs in by itself.

Prefer systemd over autostart? Use `linux/datenkrake-kiosk.service` as a
user unit (`systemctl --user enable --now datenkrake-kiosk`). It restarts the
shell if it ever dies and `systemctl --user stop` is the official way to end
it (SIGTERM is honoured even while locked).

Notes:

- `--no-sandbox` in the launchers: the Chromium SUID sandbox helper isn't
  set up by AppImages and some Ubuntu kernels disable unprivileged user
  namespaces; the shell only shows our own site, so this is acceptable. Drop
  the flag if `datenkrake-kiosk` starts fine without it.
- Wayland (Ubuntu default with GNOME): works, but "always on top" and
  kiosk hints are weaker than on X11. For a dedicated kiosk box pick
  "Ubuntu on Xorg" at the login screen once; GDM remembers it.
- Touch: the page is what handles touch; the shell disables pinch zoom and
  swipe-back navigation, and turns on Chromium's smooth scrolling (off by
  default on Linux) so wheel and keyboard scrolls glide.
- Logs go to stdout (`journalctl --user -u datenkrake-kiosk -f` with the unit).
- `KIOSK_DISABLE_GPU=1` (or `--disable-gpu`) for boxes without usable GL.

## DMX lights

Two DMX fixtures, one per kiosk, hang on an **Enttec Open DMX USB** (FTDI
FT232R, USB `0403:6001`) plugged into one of the kiosk boxes. On the kiosk page
they are Home Assistant lights: a "Lichter" card on the Überblick with HA's
tile (tap the icon to toggle, slide for brightness) and, on a tap, HA's
more-info dialog (big brightness slider, power, colour wheel, favourite colours,
attributes). Each screen shows only its own light.

```
kiosk 1 page ─┐                                        ┌─ heartbeat every 5 s
kiosk 2 page ─┴─ POST /kiosk/data/lights ─▶ web server ─┴─ SSE /kiosk/data/lights/stream ─▶ shell with dongle ─▶ USB ─▶ DMX
```

The state lives on the web server (in memory: a web restart switches both
lights off). The shell on the box with the dongle (`dmx.enabled`) follows it
over server-sent events with its normal login and renders it to DMX with a
0.4 s fade ([lights-bridge.js](lights-bridge.js), [dmx.js](dmx.js)). Without a
heartbeat for 15 s, or with the dongle unplugged, both lights show
"Nicht verfügbar" like an HA entity whose device is gone.

**On the box with the dongle** (Debian: it appears as `/dev/ttyUSB0`, group
`dialout`; `install.sh` adds the kiosk user to it). In
`~/.config/datenkrake-kiosk/config.json`:

```json
{ "dmx": { "enabled": true } }
```

or start with `KIOSK_DMX=1` / `--dmx`. `port` defaults to `auto` (the first
FTDI 0403:6001); set `"port": "/dev/ttyUSB0"` (or `--dmx-port=`) to pin it.
The other box needs nothing.

**On each screen:** Einstellungen → System → Anzeige (PIN) → Licht → switch on
"Kiosk 1" or "Kiosk 2". The row "DMX-Brücke" below shows whether the bridge is
online and which port it sends on.

**Fixtures:** the default assumes 3-channel RGB fixtures, light 1 at DMX
address 1, light 2 at address 4. Change `dmx.lights` once the fixtures are known
(the whole list replaces the default):

```json
{ "dmx": { "enabled": true, "lights": [
  { "id": "kiosk_1", "name": "Kiosk 1", "address": 1, "channels": "drgb" },
  { "id": "kiosk_2", "name": "Kiosk 2", "address": 5, "channels": ["dimmer", "red", "green", "blue", 0, 0] }
] } }
```

`channels` is `dimmer`, `rgb`, `drgb`, `rgbw`, `drgbw` or a list per slot
(`dimmer` `red` `green` `blue` `white`, or a fixed value 0–255 for strobe/mode
slots). The layout decides what the card offers: colour wheel for rgb/rgbw,
only brightness for `dimmer`. Keep the ids `kiosk_1` / `kiosk_2`, or pick the
light again in each screen's settings.

**Finding out what a fixture does** (stop the kiosk first, only one program can
open the port):

```sh
node scripts/dmx-test.js ports              # is the dongle there?
node scripts/dmx-test.js chase 1 8          # channel 1…8 to full, 2 s each: watch what lights up
node scripts/dmx-test.js set 1=255 2=0 3=0  # hold values until Ctrl+C
node scripts/dmx-test.js light drgb 1 255 80 0 128   # a colour through a layout at an address
node scripts/dmx-test.js blackout
```

Many cheap PARs need a mode channel at 0 (or a dimmer at 255) before RGB does
anything; the chase shows that. Tests without hardware: `npm test`.

## Troubleshooting

**Lights show "Nicht verfügbar"** — look at "DMX-Brücke" in the Anzeige
settings and at the shell's log (`lights:` / `dmx:` lines). "Noch nie verbunden":
no shell with `dmx.enabled` is running. "kein DMX: … Permission denied": the
kiosk user isn't in `dialout` yet (log out and in after `install.sh`). "no Open
DMX found" and `/dev/ttyUSB0` gone: unplug/replug; if `dmesg` mentions brltty,
`sudo apt remove brltty`. "Access denied"/"busy": another program
(`dmx-test.js`, a second shell) has the port open.

**`Authorization required, but no authorization protocol specified`, white window, `Failed to connect to the bus: Could not parse server address`, `Exiting GPU process`**
— reproduced 1:1 in a GNOME 50 Wayland session (Ubuntu 26.04): this is the raw
binary started with `DISPLAY=:0` but without the X auth cookie, i.e. from
outside the desktop session (ssh, `sudo`, a unit that hardcodes `DISPLAY`).
On Ubuntu's default Wayland session `:0` is XWayland and its cookie is
`/run/user/<uid>/.mutter-Xwaylandauth.*`; on an Xorg session it's
`/run/user/<uid>/gdm/Xauthority`. The browser process connects to the display
before any JavaScript runs, so the app can't repair this itself — the launcher
has to. Fix: since 1.0.4 the packaged `datenkrake-kiosk` is a wrapper that handles this
(older builds: start through `kiosk` from `install.sh`). It finds the cookie / Wayland socket, sets the ozone platform
explicitly (Chromium's `auto` only picks Wayland when `XDG_SESSION_TYPE=wayland`)
and re-execs as the session user when run as root. Verified: from a clean env,
via `sudo`, and from autostart. `KIOSK_FORCE_WAYLAND=1` uses native
Wayland instead of XWayland (works, but Electron's kiosk handling is less solid there).

If even `kiosk` fails with "no X auth cookie and no Wayland socket found", no
desktop session is running for that user — the box is sitting at the GDM login
screen. Log the kiosk user in / enable automatic login.

**Blank/black window, `GLDisplayEGL::Initialize failed` even inside the session**
— no usable GL driver (VM, ancient GPU): set `KIOSK_DISABLE_GPU=1`.
