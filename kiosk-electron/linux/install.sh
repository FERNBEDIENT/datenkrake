#!/usr/bin/env bash
# Ubuntu setup for the Datenkrake kiosk TV.
#
#   sudo bash linux/install.sh dist/datenkrake-kiosk-1.0.0.deb [kiosk-user]
#
# - installs the .deb
# - disables screen blanking / DPMS / the GNOME screensaver for the kiosk user
# - installs the autostart entry so the kiosk starts with the desktop session
#
# Enable automatic login for the kiosk user yourself (Settings → Users →
# Automatic Login, or AutomaticLogin= in /etc/gdm3/custom.conf).
set -euo pipefail

DEB="${1:?path to datenkrake-kiosk-*.deb}"
KIOSK_USER="${2:-${SUDO_USER:-$USER}}"
HOME_DIR=$(getent passwd "$KIOSK_USER" | cut -d: -f6)

echo "installing $DEB"
apt-get install -y "$DEB"

echo "autostart for $KIOSK_USER"
install -d -o "$KIOSK_USER" -g "$KIOSK_USER" "$HOME_DIR/.config/autostart" "$HOME_DIR/.config/datenkrake-kiosk"
install -o "$KIOSK_USER" -g "$KIOSK_USER" -m 0644 \
  "$(dirname "$0")/datenkrake-kiosk.desktop" "$HOME_DIR/.config/autostart/datenkrake-kiosk.desktop"

# `kiosk` = run it by hand from any shell (terminal, ssh, sudo) without the service.
install -m 0755 "$(dirname "$0")/kiosk" /usr/local/bin/kiosk

if [[ ! -f "$HOME_DIR/.config/datenkrake-kiosk/config.json" ]]; then
  cat >"$HOME_DIR/.config/datenkrake-kiosk/config.json" <<'JSON'
{
  "hideCursor": true,
  "unlockPin": ""
}
JSON
  chown "$KIOSK_USER:$KIOSK_USER" "$HOME_DIR/.config/datenkrake-kiosk/config.json"
fi

# No blanking / sleeping / lock screen for the kiosk user (GNOME + X fallbacks).
if command -v gsettings >/dev/null; then
  sudo -u "$KIOSK_USER" DBUS_SESSION_BUS_ADDRESS="unix:path=/run/user/$(id -u "$KIOSK_USER")/bus" bash -c '
    gsettings set org.gnome.desktop.session idle-delay 0 || true
    gsettings set org.gnome.desktop.screensaver lock-enabled false || true
    gsettings set org.gnome.desktop.screensaver idle-activation-enabled false || true
    gsettings set org.gnome.settings-daemon.plugins.power sleep-inactive-ac-type "nothing" || true
    gsettings set org.gnome.settings-daemon.plugins.power idle-dim false || true
    gsettings set org.gnome.desktop.notifications show-banners false || true
  ' 2>/dev/null || echo "(gsettings: no session bus for $KIOSK_USER yet; re-run once logged in, or set these by hand)"
fi
cat >"$HOME_DIR/.config/autostart/datenkrake-kiosk-noblank.desktop" <<'EOF'
[Desktop Entry]
Type=Application
Name=Datenkrake Kiosk – no screen blanking
Exec=sh -c 'xset s off; xset s noblank; xset -dpms'
Terminal=false
X-GNOME-Autostart-enabled=true
EOF
chown "$KIOSK_USER:$KIOSK_USER" "$HOME_DIR/.config/autostart/datenkrake-kiosk-noblank.desktop"

echo
echo "done. Log the kiosk user in (or reboot with autologin) and the kiosk starts fullscreen."
echo "Run by hand any time with:  kiosk   (also from ssh / sudo; kiosk --windowed for a look around)"
echo "Unlock: hold Ctrl+Alt+Shift and press W twice. Logs: ~/.config/datenkrake-kiosk/ + journalctl."
