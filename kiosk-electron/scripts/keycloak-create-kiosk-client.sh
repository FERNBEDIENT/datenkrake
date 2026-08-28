#!/usr/bin/env bash
# Creates the public Keycloak client the kiosk uses for the QR / device-flow login.
#
#   KC_ADMIN_PASSWORD=… bash scripts/keycloak-create-kiosk-client.sh
#
# Idempotent: re-running updates the existing client. Needs curl + jq.
set -euo pipefail

KC_URL="${KC_URL:-https://identitaet.rathblume.de}"
KC_REALM="${KC_REALM:-datenkrake}"
KC_ADMIN_USER="${KC_ADMIN_USER:-admin}"
: "${KC_ADMIN_PASSWORD:?set KC_ADMIN_PASSWORD (Keycloak master admin)}"
CLIENT_ID="${CLIENT_ID:-datenkrake-kiosk}"

token=$(curl -fsS -X POST "$KC_URL/realms/master/protocol/openid-connect/token" \
  -d grant_type=password -d client_id=admin-cli \
  -d "username=$KC_ADMIN_USER" --data-urlencode "password=$KC_ADMIN_PASSWORD" | jq -r .access_token)

api() { curl -fsS -H "Authorization: Bearer $token" -H 'content-type: application/json' "$@"; }

body=$(jq -n --arg id "$CLIENT_ID" '{
  clientId: $id,
  name: "Datenkrake Kiosk (TV)",
  description: "Electron kiosk shell. Logs in on a phone via the OAuth 2.0 device flow.",
  enabled: true,
  protocol: "openid-connect",
  publicClient: true,
  standardFlowEnabled: false,
  implicitFlowEnabled: false,
  directAccessGrantsEnabled: false,
  serviceAccountsEnabled: false,
  attributes: {
    "oauth2.device.authorization.grant.enabled": "true",
    # Give the TV a bit more time to be scanned than the 10 min default.
    "oauth2.device.code.lifespan": "900",
    "oauth2.device.polling.interval": "5"
  },
  defaultClientScopes: ["openid", "profile", "email", "roles", "web-origins"],
  optionalClientScopes: ["offline_access"]
}')

existing=$(api "$KC_URL/admin/realms/$KC_REALM/clients?clientId=$CLIENT_ID" | jq -r '.[0].id // empty')
if [[ -n "$existing" ]]; then
  api -X PUT "$KC_URL/admin/realms/$KC_REALM/clients/$existing" -d "$body"
  echo "updated client $CLIENT_ID ($existing)"
else
  api -X POST "$KC_URL/admin/realms/$KC_REALM/clients" -d "$body"
  echo "created client $CLIENT_ID"
fi

echo
echo "Next: in infra/compose.prod.yml oauth2-proxy has"
echo "  OAUTH2_PROXY_SKIP_JWT_BEARER_TOKENS=true"
echo "  OAUTH2_PROXY_OIDC_EXTRA_AUDIENCES=$CLIENT_ID"
echo "→ on the server: docker compose --env-file .env -f infra/compose.prod.yml up -d oauth2-proxy"
