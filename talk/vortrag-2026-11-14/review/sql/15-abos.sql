-- abos: subscriber gain per visible channel, daily max on 2026-06-20 vs the last measured day; net total and simon42 share
WITH d AS (
  SELECT cs.channel_id, (cs.observed_at::timestamptz AT TIME ZONE 'Europe/Berlin')::date AS day, max(subscribers) AS subs
  FROM channel_stats cs JOIN vch USING (channel_id) GROUP BY 1, 2),
f AS (SELECT channel_id, min(day) AS first_day, max(day) AS last_day FROM d GROUP BY 1),
g AS (
  SELECT c.key, f.first_day, f.last_day,
         (SELECT subs FROM d WHERE d.channel_id = f.channel_id AND d.day = DATE '2026-06-20') AS s_start,
         (SELECT subs FROM d WHERE d.channel_id = f.channel_id AND d.day = f.last_day) AS s_end
  FROM f JOIN vch c USING (channel_id))
SELECT key, first_day, last_day, s_start, s_end, s_end - s_start AS gain,
       round((s_end - s_start) / sum(s_end - s_start) OVER (), 4) AS share,
       sum(s_end - s_start) OVER () AS total_net
FROM g ORDER BY gain DESC NULLS LAST;
-- latest first measurement day among the visible channels
WITH d AS (SELECT channel_id, min((observed_at::timestamptz AT TIME ZONE 'Europe/Berlin')::date) AS first_day
           FROM channel_stats JOIN vch USING (channel_id) GROUP BY 1)
SELECT c.key, d.first_day FROM d JOIN vch c USING (channel_id) ORDER BY first_day DESC LIMIT 4;
-- UTC days instead of Berlin days: simon42 and net total
WITH d AS (
  SELECT channel_id, observed_at::date AS day, max(subscribers) AS subs FROM channel_stats JOIN vch USING (channel_id) GROUP BY 1, 2),
l AS (SELECT channel_id, max(day) AS last_day FROM d GROUP BY 1)
SELECT sum(e.subs - s.subs) AS total_utc,
       sum(e.subs - s.subs) FILTER (WHERE l.channel_id = 'UCiU--5PKQOMdfMTG7dTKc7g') AS simon42_utc
FROM l JOIN d e ON e.channel_id = l.channel_id AND e.day = l.last_day
LEFT JOIN d s ON s.channel_id = l.channel_id AND s.day = DATE '2026-06-20';
