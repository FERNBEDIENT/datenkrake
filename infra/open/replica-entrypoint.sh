#!/bin/sh
# Starts the public read-only replica. On first start (or after a failed clone) it copies the
# primary with pg_basebackup over the replication slot "open_replica" (infra/open/setup-primary.sh).
set -eu

if [ ! -s "$PGDATA/PG_VERSION" ]; then
  rm -rf "$PGDATA"
  until pg_isready -q -h postgres -U replicator; do sleep 2; done
  PGPASSWORD="$REPLICATION_PASSWORD" pg_basebackup -h postgres -U replicator -D "$PGDATA" \
    -X stream -S open_replica -R --checkpoint=fast
fi

exec postgres \
  -c listen_addresses='*' \
  -c hba_file=/open/pg_hba.conf \
  -c ssl=on -c ssl_cert_file=/tls/fullchain.pem -c ssl_key_file=/tls/privkey.pem \
  -c hot_standby=on -c max_standby_streaming_delay=60s \
  -c shared_buffers=256MB
