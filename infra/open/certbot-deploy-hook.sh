#!/bin/sh
# certbot deploy hook: copies the open.datenkrake cert where the public replica can read it
# (owned by the container's postgres user, uid 70) and reloads it.
# Install: cp infra/open/certbot-deploy-hook.sh /etc/letsencrypt/renewal-hooks/deploy/datenkrake-open.sh
set -eu
case " ${RENEWED_DOMAINS:-} " in
  *" open.datenkrake.gastspiel.rath.li "*) ;;
  *) exit 0 ;;
esac
install -d -o 70 -g 70 -m 700 /opt/datenkrake/open-tls
install -o 70 -g 70 -m 600 "$RENEWED_LINEAGE/fullchain.pem" "$RENEWED_LINEAGE/privkey.pem" /opt/datenkrake/open-tls/
docker exec datenkrake-open-replica-1 psql -U datenkrake -qtAc 'SELECT pg_reload_conf()' || true
