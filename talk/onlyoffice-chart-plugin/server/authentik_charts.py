"""Create the authentik app that gates the chart library on office.internal.fernbedient.com.

Runs on VM 103 next to slides.py. The client secret is generated elsewhere and passed in
through CHARTS_CLIENT_SECRET; the API token through AK_TOKEN. Neither is printed.
Access is limited to the group realm-datenkrake. Idempotent: re-running updates in place.
"""
import json, os, urllib.error, urllib.request

BASE = "http://127.0.0.1:9000/api/v3"
TOK = os.environ["AK_TOKEN"]
SECRET = os.environ["CHARTS_CLIENT_SECRET"]
REF_CLIENT = "nextcloud-slides"   # copied for flows, signing key and scope mappings
CLIENT_ID = "datenkrake-charts"
SLUG = "datenkrake-charts"
HOST = "office.internal.fernbedient.com"
CALLBACK = "https://%s/datenkrake-charts/oauth2/callback" % HOST
GROUP = "realm-datenkrake"


def api(path, method="GET", body=None):
    req = urllib.request.Request(
        BASE + path, method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Authorization": "Bearer " + TOK, "Content-Type": "application/json"})
    with urllib.request.urlopen(req) as r:
        return json.loads(r.read() or "{}")


ref = [p for p in api("/providers/oauth2/?search=" + REF_CLIENT)["results"]
       if p["client_id"] == REF_CLIENT][0]
groups = {g["name"]: g["pk"] for g in api("/core/groups/?page_size=100")["results"]}

payload = {
    "name": CLIENT_ID,
    "client_id": CLIENT_ID,
    "client_secret": SECRET,
    "client_type": "confidential",
    "grant_types": ["authorization_code", "refresh_token"],
    "sub_mode": ref["sub_mode"],
    "include_claims_in_id_token": True,
    "issuer_mode": "per_provider",
    "authorization_flow": ref["authorization_flow"],
    "invalidation_flow": ref["invalidation_flow"],
    "signing_key": ref["signing_key"],
    "access_code_validity": ref["access_code_validity"],
    "property_mappings": ref["property_mappings"],
    "redirect_uris": [
        {"matching_mode": "strict", "url": CALLBACK, "redirect_uri_type": "authorization"},
    ],
}

found = [p for p in api("/providers/oauth2/?search=" + CLIENT_ID)["results"]
         if p["client_id"] == CLIENT_ID]
if found:
    prov = api("/providers/oauth2/%d/" % found[0]["pk"], "PATCH", payload)
    print("provider updated:", prov["pk"])
else:
    prov = api("/providers/oauth2/", "POST", payload)
    print("provider created:", prov["pk"])

app_body = {
    "name": "Diagramme fuer die Folien",
    "slug": SLUG,
    "provider": prov["pk"],
    "group": "Datenkrake",
    "policy_engine_mode": "any",
    # blank://blank hides the tile in the launcher: this app is only a gate for the
    # ONLYOFFICE chart plugin and has no page of its own.
    "meta_launch_url": "blank://blank",
    "meta_description": "Zugang zur Diagramm-Bibliothek des ONLYOFFICE-Plugins (CCC-Talk).",
}
try:
    app = api("/core/applications/%s/" % SLUG, "PATCH", app_body)
    print("application updated:", app["slug"])
except urllib.error.HTTPError as e:
    if e.code != 404:
        raise
    app = api("/core/applications/", "POST", app_body)
    print("application created:", app["slug"])

existing = api("/policies/bindings/?target=" + app["pk"])["results"]
if any(b.get("group") == groups[GROUP] for b in existing):
    print("binding already present for", GROUP)
else:
    api("/policies/bindings/", "POST",
        {"target": app["pk"], "group": groups[GROUP], "order": 0,
         "enabled": True, "negate": False, "timeout": 30})
    print("binding created:", GROUP)

print("grant_types:   ", prov["grant_types"])
print("issuer:        ", "https://identitaet.rathblume.de/application/o/%s/" % SLUG)
