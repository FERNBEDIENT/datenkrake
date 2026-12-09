-- Longest run of consecutive ISO weeks (Berlin, Monday start) with >= 1 upload, per channel,
-- and whether the run is still alive (reaches the export week starting 2026-10-12).
SET TimeZone = 'UTC';
WITH w AS (
  SELECT DISTINCT channel_id, date_trunc('week', timezone('Europe/Berlin', published_at::TIMESTAMPTZ))::DATE AS wk FROM videos),
isl AS (
  SELECT channel_id, wk, date_diff('week', DATE '2000-01-03', wk) - row_number() OVER (PARTITION BY channel_id ORDER BY wk) AS grp FROM w),
runs AS (
  SELECT channel_id, min(wk) AS from_wk, max(wk) AS to_wk, count(*) AS weeks FROM isl GROUP BY channel_id, grp)
SELECT c.title, r.channel_id, r.weeks, r.from_wk, r.to_wk, r.to_wk >= DATE '2026-10-12' AS alive
FROM runs r JOIN channels c ON c.id = r.channel_id
QUALIFY row_number() OVER (PARTITION BY r.channel_id ORDER BY r.weeks DESC) = 1
ORDER BY r.weeks DESC LIMIT 8;
-- Longest runs still alive
WITH w AS (
  SELECT DISTINCT channel_id, date_trunc('week', timezone('Europe/Berlin', published_at::TIMESTAMPTZ))::DATE AS wk FROM videos),
isl AS (SELECT channel_id, wk, date_diff('week', DATE '2000-01-03', wk) - row_number() OVER (PARTITION BY channel_id ORDER BY wk) AS grp FROM w),
runs AS (SELECT channel_id, min(wk) AS from_wk, max(wk) AS to_wk, count(*) AS weeks FROM isl GROUP BY channel_id, grp)
SELECT c.title, r.* FROM runs r JOIN channels c ON c.id = r.channel_id WHERE to_wk >= DATE '2026-10-12' ORDER BY weeks DESC LIMIT 5;
-- What ended Steuer dein Leben's run: uploads 2026-08-01 to 2026-09-01
SELECT id, timezone('Europe/Berlin', published_at::TIMESTAMPTZ) AS berlin, is_short, title FROM videos
WHERE channel_id = 'UC6tOdC66bmw1PTYZ9Mxup0g' AND published_at BETWEEN TIMESTAMP '2026-08-01' AND TIMESTAMP '2026-09-01' ORDER BY published_at;
