-- R06 Upload streaks: weeks in a row with at least one upload (Shorts included),
-- Monday-start weeks in Berlin time, public videos only. Snapshot 2026-10-30, so the week
-- of 2026-10-26 is the current one.
CREATE OR REPLACE TEMP TABLE wk AS
SELECT DISTINCT v.channel_id, v.is_short,
  date_trunc('week', timezone('Europe/Berlin', v.published_at::timestamptz))::date AS w
FROM videos v JOIN room r ON r.channel_id = v.channel_id;

CREATE OR REPLACE TEMP TABLE streaks AS
WITH x AS (SELECT DISTINCT channel_id, w FROM wk),
g AS (SELECT channel_id, w, w - (7 * row_number() OVER (PARTITION BY channel_id ORDER BY w))::int AS grp FROM x)
SELECT channel_id, min(w) AS first_week, max(w) AS last_week, count(*) AS weeks FROM g GROUP BY channel_id, grp;

-- longest streak ever and the streak running now, per room channel
SELECT r.name,
  max(s.weeks) AS longest_weeks,
  arg_max(s.first_week, s.weeks) AS longest_from, arg_max(s.last_week, s.weeks) AS longest_to,
  coalesce(max(s.weeks) FILTER (WHERE s.last_week = DATE '2026-10-26'), 0) AS running_weeks,
  max(s.first_week) FILTER (WHERE s.last_week = DATE '2026-10-26') AS running_since
FROM streaks s JOIN room r USING (channel_id)
GROUP BY 1 ORDER BY running_weeks DESC, longest_weeks DESC;

-- long-form only, same definition
WITH x AS (SELECT DISTINCT channel_id, w FROM wk WHERE NOT is_short),
g AS (SELECT channel_id, w, w - (7 * row_number() OVER (PARTITION BY channel_id ORDER BY w))::int AS grp FROM x),
s AS (SELECT channel_id, min(w) f, max(w) l, count(*) n FROM g GROUP BY channel_id, grp)
SELECT r.name, max(n) AS longest_longform, coalesce(max(n) FILTER (WHERE l >= DATE '2026-10-19'), 0) AS running_longform_to_last_week
FROM s JOIN room r USING (channel_id) GROUP BY 1 ORDER BY 2 DESC LIMIT 5;

-- when simon42 passes Spiel und Zeug's 164 if he keeps going: week number 165
SELECT DATE '2023-10-23' + INTERVAL (7 * 164) DAY AS week_simon42_would_reach_165;
