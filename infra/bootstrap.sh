#!/usr/bin/env bash
# One-shot server bootstrap. Runs the first time we deploy to datenkrake.gastspiel.rath.li.
# Idempotent: safe to re-run.
set -euo pipefail

APP_DIR=/opt/datenkrake
DOMAIN=datenkrake.gastspiel.rath.li

mkdir -p "$APP_DIR"

# --- DNS sanity ---
if ! getent hosts "$DOMAIN" >/dev/null; then
  echo "warning: $DOMAIN does not resolve. add an A record to 195.90.220.171 before running certbot."
fi

# --- nginx vhost ---
NGX_FILE=/etc/nginx/sites-enabled/$DOMAIN
if [ ! -f "$NGX_FILE" ]; then
  echo "[+] installing nginx vhost"
  install -m 644 "$APP_DIR/infra/nginx.conf" "$NGX_FILE"

  # Temporarily strip the ssl block so nginx -t passes before the cert exists.
  if [ ! -d "/etc/letsencrypt/live/$DOMAIN" ]; then
    # Comment out the ssl server block until cert exists.
    sed -i 's@^server {$@server { # ssl@' "$NGX_FILE"
    # Crude: comment-out the entire second server block so nginx -t passes.
    awk 'BEGIN{depth=0; blocks=0} /^server \{/{blocks++} {if(blocks>=2) print "# "$0; else print $0}' "$NGX_FILE" > "$NGX_FILE.tmp"
    mv "$NGX_FILE.tmp" "$NGX_FILE"
  fi

  nginx -t && systemctl reload nginx
fi

# --- TLS cert ---
if [ ! -d "/etc/letsencrypt/live/$DOMAIN" ]; then
  echo "[+] requesting cert for $DOMAIN"
  certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos -m admin@rath.li || {
    echo "certbot failed (DNS not propagated?). re-run bootstrap once DNS resolves."
    exit 1
  }
  # Restore full nginx config (with ssl block uncommented) then let certbot's edits merge.
  install -m 644 "$APP_DIR/infra/nginx.conf" "$NGX_FILE"
  nginx -t && systemctl reload nginx
fi

# --- basic auth ---
if [ ! -f /etc/nginx/datenkrake.htpasswd ]; then
  echo "[+] creating basic-auth file. set ADMIN_PASS in .env first if you want it shared with the api."
  echo "    run: htpasswd -c /etc/nginx/datenkrake.htpasswd admin"
fi

echo "[+] bootstrap done. now: cd $APP_DIR && bash infra/deploy.sh"
