# Deck online hinter SSO

Ziel: `https://vortrag.datenkrake.gastspiel.rath.li/viewer/`, statisch aus `/var/www/vortrag` auf VM 102
(`/` und alles außerhalb von `/viewer/` gibt 404),
geschützt durch den gemeinsamen oauth2-proxy (wer im Dashboard angemeldet ist, kommt rein).
DNS stimmt schon (Wildcard auf VM 102).

Einmalig (Zertifikat und vhost; erledigt am 30.10.2026, Zertifikat erneuert certbot selbst):

```sh
ssh ubuntu@62.176.249.205 'sudo certbot certonly --nginx --non-interactive --keep-until-expiring -d vortrag.datenkrake.gastspiel.rath.li'
scp talk/vortrag-2026-11-14/deploy/nginx-vortrag.conf ubuntu@62.176.249.205:/tmp/nginx-vortrag.conf
ssh ubuntu@62.176.249.205 'sudo cp /tmp/nginx-vortrag.conf /etc/nginx/sites-available/vortrag.datenkrake.gastspiel.rath.li && sudo ln -sf /etc/nginx/sites-available/vortrag.datenkrake.gastspiel.rath.li /etc/nginx/sites-enabled/ && sudo nginx -t && sudo systemctl reload nginx'
```

Inhalt aktualisieren (nach jeder Änderung am Deck, z. B. nach dem Snapshot vom 12.11.):

```sh
bash talk/vortrag-2026-11-14/deploy/deploy.sh
```

Ohne Sitzung leitet der vhost zum Login auf `datenkrake.gastspiel.rath.li`. Weil
`OAUTH2_PROXY_WHITELIST_DOMAINS` diesen Host nicht kennt, landet man nach dem Login im Dashboard
und öffnet den Vortrags-Link noch einmal. Die Live-Folien, die Referentenansicht (Taste `s`)
und die Anwesenheits-Schalter (Taste `p`) funktionieren dort wie lokal.
