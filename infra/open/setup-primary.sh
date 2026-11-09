#!/bin/sh
# One-off, idempotent: lets the replica replicate from the main postgres.
# Run on the VM as root from /opt/datenkrake:  sh infra/open/setup-primary.sh
#   - REPLICATION_PASSWORD in .env (generated, never printed)
#   - role "replicator" and the physical slot "open_replica"
#   - max_slot_wal_keep_size so a dead replica can't fill the disk with WAL
#   - a pg_hba line for replication from the docker network
set -eu
cd /opt/datenkrake
PG=datenkrake-postgres-1

grep -q '^REPLICATION_PASSWORD=' .env || echo "REPLICATION_PASSWORD=$(openssl rand -hex 24)" >> .env
PW=$(grep '^REPLICATION_PASSWORD=' .env | cut -d= -f2-)

docker exec -i -e PW="$PW" "$PG" psql -U datenkrake -v ON_ERROR_STOP=1 -q <<'SQL'
\getenv pw PW
SELECT format('CREATE ROLE replicator REPLICATION LOGIN PASSWORD %L', :'pw')
  WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'replicator') \gexec
SELECT format('ALTER ROLE replicator PASSWORD %L', :'pw') \gexec
SELECT pg_create_physical_replication_slot('open_replica')
  WHERE NOT EXISTS (SELECT FROM pg_replication_slots WHERE slot_name = 'open_replica');
ALTER SYSTEM SET max_slot_wal_keep_size = '2GB';
SQL

docker exec "$PG" sh -c 'grep -q "^host replication replicator" "$PGDATA/pg_hba.conf" ||
  sed -i "1i host replication replicator samenet scram-sha-256" "$PGDATA/pg_hba.conf"'
docker exec "$PG" psql -U datenkrake -qtAc 'SELECT pg_reload_conf()'
echo "primary ready for the replica"
