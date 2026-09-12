# SQL

This audit works from an offline snapshot (`data/csv-2026-09-12/`), not from live queries —
that is what makes every number reproducible without production access. So the queries
here fall into two kinds:

1. **`00_export.sql`** — the only SQL that actually touched production. It is what
   `../scripts/export_snapshot.sh` runs, one `COPY … TO STDOUT` per table, in a session
   pinned read-only.
2. **`01_recon_*.sql`** — the recon queries run against production during the first pass,
   before the snapshot existed, to establish the schema, row counts and table sizes. They
   are kept because they are the provenance of the "what is even in here" numbers, and
   because they are the fastest way for someone else to sanity-check the snapshot against
   the live database.
3. **`02_*.sql`** — analysis logic expressed as SQL **for documentation only**. The audit
   computes these in pandas against the snapshot; the SQL is the readable statement of what
   the pandas is doing, and it runs as-is if you point psql at the database. Any figure
   citing one of these names it in `../manifest.csv`.

Every query is read-only. None of them writes, migrates, `VACUUM`s or `ANALYZE`s.
Run them the way the export script does, so a stray write errors instead of landing:

```bash
PGOPTIONS="-c default_transaction_read_only=on -c statement_timeout=900s" \
  psql -qX -U datenkrake -d datenkrake -f 01_recon_inventory.sql
```
