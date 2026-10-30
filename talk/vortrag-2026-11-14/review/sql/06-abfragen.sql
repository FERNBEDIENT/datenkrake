-- abfragen: polls of the displayed subscriber count (channel_stats), changes = value differs from the previous poll; haus:automation and all 39
WITH s AS (
  SELECT c.key, s.observed_at, s.subscribers,
         lag(s.subscribers) OVER (PARTITION BY s.channel_id ORDER BY s.observed_at) AS prev
  FROM channel_stats s JOIN vch c USING (channel_id))
SELECT key, count(*) AS polls, count(*) FILTER (WHERE subscribers IS NULL) AS null_polls,
       count(*) FILTER (WHERE prev IS NOT NULL AND subscribers IS DISTINCT FROM prev) AS changes,
       count(*) FILTER (WHERE subscribers > prev) AS ups, count(*) FILTER (WHERE subscribers < prev) AS downs,
       min(observed_at) AS first_poll, max(observed_at) FILTER (WHERE prev IS NOT NULL AND subscribers <> prev) AS last_change_utc,
       arg_max(subscribers, observed_at) AS latest
FROM s WHERE key = 'haus_automation' GROUP BY key;

-- the displayed values of haus:automation, with first and last poll per value
SELECT subscribers, count(*) AS polls, min(observed_at) AS first_seen_utc, max(observed_at) AS last_seen_utc,
       (min(observed_at)::timestamptz AT TIME ZONE 'Europe/Berlin') AS first_seen_berlin
FROM channel_stats JOIN vch USING (channel_id) WHERE key = 'haus_automation' GROUP BY subscribers ORDER BY 3;

-- all 39: polls, changes, share
WITH s AS (
  SELECT s.channel_id, s.subscribers,
         lag(s.subscribers) OVER (PARTITION BY s.channel_id ORDER BY s.observed_at) AS prev
  FROM channel_stats s JOIN vch USING (channel_id))
SELECT count(*) AS polls_all_rows, count(*) FILTER (WHERE prev IS NOT NULL) AS polls_with_predecessor,
       count(*) FILTER (WHERE subscribers IS NULL) AS null_polls,
       count(*) FILTER (WHERE prev IS NOT NULL AND subscribers <> prev) AS changes,
       round(100.0 * count(*) FILTER (WHERE prev IS NOT NULL AND subscribers <> prev) / count(*), 3) AS pct_of_all_rows,
       round(100.0 * count(*) FILTER (WHERE prev IS NOT NULL AND subscribers <> prev) / count(*) FILTER (WHERE prev IS NOT NULL), 3) AS pct_of_polls_with_prev
FROM s;

-- is haus:automation the channel with the fewest changes? (ranking, 39 channels)
WITH s AS (
  SELECT c.key, s.subscribers, lag(s.subscribers) OVER (PARTITION BY s.channel_id ORDER BY s.observed_at) AS prev
  FROM channel_stats s JOIN vch c USING (channel_id))
SELECT key, count(*) AS polls, count(*) FILTER (WHERE prev IS NOT NULL AND subscribers <> prev) AS changes
FROM s GROUP BY key ORDER BY changes, polls DESC LIMIT 8;
