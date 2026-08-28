#!/usr/bin/env bash
# Installed as /opt/Datenkrake Kiosk/datenkrake-kiosk (→ /usr/bin/datenkrake-kiosk)
# by the .deb / AppImage; the real Electron executable sits next to it as
# datenkrake-kiosk.bin (see scripts/after-pack.js).
#
# Why a wrapper: the Electron browser process opens the display before any of
# the app's JavaScript runs. Started from outside the desktop session (ssh,
# sudo, a unit without the session env) it has no X auth cookie → "Authorization
# required, but no authorization protocol specified", a dead GPU process and a
# white window. So the display/auth setup has to happen here, before exec.
#
#   datenkrake-kiosk               # fullscreen, locked
#   datenkrake-kiosk --windowed    # unlocked window
#   KIOSK_URL=… datenkrake-kiosk   # any KIOSK_* override (see kiosk.config.js)
#   KIOSK_FORCE_WAYLAND=1          # native Wayland instead of X11/XWayland
#   KIOSK_NO_WRAPPER=1             # skip all of this and exec the raw binary
set -uo pipefail

HERE="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")" && pwd)"
BIN="$HERE/datenkrake-kiosk.bin"
[[ -x "$BIN" ]] || { echo "datenkrake-kiosk: $BIN missing" >&2; exit 1; }

if [[ "${KIOSK_NO_WRAPPER:-0}" == 1 ]]; then exec "$BIN" "$@"; fi

# ---- run as the user who owns the graphical session -----------------------
sess_user=""
if command -v loginctl >/dev/null 2>&1; then
  while read -r sid _; do
    [[ -n "$sid" ]] || continue
    t=$(loginctl show-session "$sid" -p Type --value 2>/dev/null || true)
    if [[ "$t" == x11 || "$t" == wayland ]]; then
      sess_user=$(loginctl show-session "$sid" -p Name --value 2>/dev/null || true)
      [[ -n "$sess_user" ]] && break
    fi
  done < <(loginctl list-sessions --no-legend 2>/dev/null || true)
fi
sess_user="${sess_user:-${SUDO_USER:-$(id -un)}}"
if [[ "$(id -u)" == 0 && "$sess_user" != root ]] && command -v sudo >/dev/null 2>&1; then
  # X cookie, session bus and ~/.config belong to the session user.
  exec sudo -u "$sess_user" -H "$HERE/datenkrake-kiosk" "$@"
fi

uid=$(id -u)
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$uid}"

# ---- display selection -----------------------------------------------------
# Electron's kiosk/fullscreen handling is most solid on X11, so prefer X (an
# Xorg session, or XWayland inside a GNOME Wayland session) whenever its auth
# cookie can be found; fall back to native Wayland (needs no cookie).
find_xauth() {
  [[ -r "${XAUTHORITY:-/nonexistent}" ]] && { echo "$XAUTHORITY"; return; }
  for f in "$XDG_RUNTIME_DIR/gdm/Xauthority" "$XDG_RUNTIME_DIR"/.mutter-Xwaylandauth.* "$HOME/.Xauthority"; do
    [[ -r "$f" ]] && { echo "$f"; return; }
  done
}
find_wayland() {
  [[ -n "${WAYLAND_DISPLAY:-}" ]] && { echo "$WAYLAND_DISPLAY"; return; }
  for s in "$XDG_RUNTIME_DIR"/wayland-[0-9]*; do
    [[ -S "$s" ]] && { basename "$s"; return; }
  done
}
xauth=$(find_xauth || true)
wl=$(find_wayland || true)
if [[ "${KIOSK_FORCE_WAYLAND:-0}" != 1 && -n "$xauth" ]]; then
  export DISPLAY="${DISPLAY:-:0}" XAUTHORITY="$xauth"
  unset WAYLAND_DISPLAY
  export ELECTRON_OZONE_PLATFORM_HINT="${ELECTRON_OZONE_PLATFORM_HINT:-x11}" XDG_SESSION_TYPE=x11
elif [[ -n "$wl" ]]; then
  export WAYLAND_DISPLAY="$wl"
  # Chromium's "auto" hint only picks Wayland when XDG_SESSION_TYPE=wayland, so be explicit.
  export ELECTRON_OZONE_PLATFORM_HINT="${ELECTRON_OZONE_PLATFORM_HINT:-wayland}" XDG_SESSION_TYPE=wayland
else
  export DISPLAY="${DISPLAY:-:0}"
  export ELECTRON_OZONE_PLATFORM_HINT="${ELECTRON_OZONE_PLATFORM_HINT:-x11}" XDG_SESSION_TYPE=x11
  echo "datenkrake-kiosk: no X auth cookie and no Wayland socket in $XDG_RUNTIME_DIR — is a desktop session running for $(id -un)? (GDM login screen = nobody logged in)" >&2
fi

# ---- session bus -----------------------------------------------------------
if [[ -S "$XDG_RUNTIME_DIR/bus" ]]; then
  export DBUS_SESSION_BUS_ADDRESS="unix:path=$XDG_RUNTIME_DIR/bus"
fi

# ---- sandbox ---------------------------------------------------------------
# The kiosk only shows our own site. Chromium's SUID sandbox helper is often
# unusable on Ubuntu (AppArmor blocks unprivileged user namespaces; AppImages
# can't be SUID), which would abort the start — so run without it unless asked.
extra=()
if [[ "${KIOSK_SANDBOX:-0}" != 1 ]]; then extra+=(--no-sandbox); fi
if [[ "${KIOSK_DISABLE_GPU:-0}" == 1 ]]; then extra+=(--disable-gpu); fi

exec "$BIN" "${extra[@]}" "$@"
