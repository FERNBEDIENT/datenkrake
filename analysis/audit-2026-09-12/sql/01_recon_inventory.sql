-- Recon pass, run against production before the snapshot existed. Read-only.
-- These are the provenance of the "what is in this database" numbers in
-- ../DATA_DICTIONARY.md; the snapshot-derived versions live in
-- ../data-snapshot/table_inventory.csv and column_stats.csv.

-- 1. Postgres version and the clock the export timestamp comes from.
SELECT version();
SELECT now() AS db_clock;

-- 2. Every table with its live row estimate and on-disk size.
--    This is where channel_stats_purged_20260619 turned up: it is in the database
--    but not in packages/db/src/schema.ts.
SELECT c.relname,
       s.n_live_tup,
       pg_size_pretty(pg_total_relation_size(c.oid)) AS total_size,
       pg_total_relation_size(c.oid)                 AS bytes
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
LEFT JOIN pg_stat_user_tables s ON s.relid = c.oid
WHERE n.nspname = 'public' AND c.relkind = 'r'
ORDER BY pg_total_relation_size(c.oid) DESC;

SELECT pg_size_pretty(pg_database_size('datenkrake')) AS db_size;

-- 3. Full column inventory (183 columns across 31 tables).
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position;
