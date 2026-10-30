-- How often the Datenkrake asked for a channel's subscriber count, and how often the
-- displayed number actually changed (YouTube shows 3 significant digits).
-- 39 kiosk channels, all channel_stats rows up to the export (2026-10-30 03:09 UTC).
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

CREATE OR REPLACE TEMP TABLE cs AS
SELECT s.channel_id, vis.title, s.observed_at, s.subscribers,
       lag(s.subscribers) OVER (PARTITION BY s.channel_id ORDER BY s.observed_at) AS prev
FROM channel_stats s JOIN vis ON vis.id = s.channel_id
WHERE s.subscribers IS NOT NULL;

-- 1. per channel: polls, changes of the displayed number, polls per change
SELECT title, count(*) AS polls,
       count(*) FILTER (WHERE prev IS NOT NULL AND subscribers <> prev) AS changes,
       count(*) FILTER (WHERE prev IS NOT NULL AND subscribers > prev) AS ups,
       count(*) FILTER (WHERE prev IS NOT NULL AND subscribers < prev) AS downs,
       round(count(*) / nullif(count(*) FILTER (WHERE prev IS NOT NULL AND subscribers <> prev), 0)) AS polls_per_change,
       min(observed_at)::date AS since, arg_max(subscribers, observed_at) AS latest
FROM cs GROUP BY 1 ORDER BY polls_per_change DESC NULLS FIRST;

-- 2. all 39 together
SELECT count(*) AS polls,
       count(*) FILTER (WHERE prev IS NOT NULL AND subscribers <> prev) AS changes,
       round(100.0 * count(*) FILTER (WHERE prev IS NOT NULL AND subscribers <> prev) / count(*), 2) AS pct_polls_with_change
FROM cs;

-- 3. Spiel und Zeug only: the changes, to see whether they are real steps or flicker
--    (a number that goes up and comes back within a day is YouTube rounding/replicas)
SELECT observed_at, prev, subscribers
FROM cs WHERE title = 'Spiel und Zeug' AND prev IS NOT NULL AND subscribers <> prev
ORDER BY observed_at;

-- 4. second way for haus:automation: every displayed value, with its first and last poll
SELECT subscribers, count(*) AS polls, min(observed_at) AS first_seen, max(observed_at) AS last_seen
FROM channel_stats WHERE channel_id = 'UCRDCsZvUg75Bibp9qYbHivw'
GROUP BY 1 ORDER BY first_seen;

-- 5. Smartzeug's flicker in October (not growth): every change since 29.09.
SELECT observed_at, prev, subscribers FROM cs
WHERE title = 'Smartzeug' AND prev IS NOT NULL AND subscribers <> prev AND observed_at >= '2026-09-29'
ORDER BY observed_at;
