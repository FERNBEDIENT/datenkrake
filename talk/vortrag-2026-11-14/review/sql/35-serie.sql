-- serie: longest and running weekly upload streaks (Mon–Sun, Berlin, Shorts included, videos in the snapshot), Spiel und Zeug Saturdays since 04.01.2025
CREATE OR REPLACE TEMP VIEW wk AS
SELECT DISTINCT key, date_trunc('week', pub_berlin)::date AS week FROM vv;

CREATE OR REPLACE TEMP VIEW streak AS
WITH g AS (
  SELECT key, week,
         date_diff('week', DATE '2000-01-03', week) - row_number() OVER (PARTITION BY key ORDER BY week) AS grp
  FROM wk
)
SELECT key, grp, min(week) AS w_from, max(week) AS w_to, count(*) AS weeks FROM g GROUP BY 1, 2;

-- snapshot 2026-10-30 03:09 UTC = Thursday; its week starts Monday 2026-10-26
SELECT date_trunc('week', (TIMESTAMP '2026-10-30 03:09:50')::timestamptz AT TIME ZONE 'Europe/Berlin')::date AS snapshot_week;

-- longest and running streak per in-room channel
WITH l AS (SELECT key, arg_max(weeks, weeks) AS longest, arg_max(w_from, weeks) AS l_from, arg_max(w_to, weeks) AS l_to FROM streak GROUP BY 1),
     r AS (SELECT key, weeks AS running, w_from AS running_since FROM streak WHERE w_to = DATE '2026-10-26')
SELECT l.key, l.longest, l.l_from, l.l_to, coalesce(r.running, 0) AS running, r.running_since
FROM l LEFT JOIN r USING (key)
WHERE l.key IN ('jan_poertner','smart_home_more','alex_kly','spiel_und_zeug','simon42','smartrev','smartzeug',
                't_flow','smarterkram','smarthome_yourself','tristan','verdrahtet','flotomation','haus_automation','richard_polzer')
ORDER BY l.longest DESC;

-- the scene (39): who holds longer streaks than the room's record
WITH l AS (SELECT key, max(weeks) AS longest FROM streak GROUP BY 1),
     r AS (SELECT key, weeks AS running FROM streak WHERE w_to = DATE '2026-10-26')
SELECT l.key, l.longest, coalesce(r.running, 0) AS running FROM l LEFT JOIN r USING (key) ORDER BY l.longest DESC LIMIT 6;

-- ties for the longest streak (arg_max picks one): Spiel und Zeug and simon42, all streaks ≥ 100 weeks
SELECT key, w_from, w_to, weeks FROM streak WHERE key IN ('spiel_und_zeug', 'simon42') AND weeks >= 50 ORDER BY key, w_from;

-- simon42 streak without Shorts
WITH wl AS (SELECT DISTINCT date_trunc('week', pub_berlin)::date AS week FROM vv WHERE key = 'simon42' AND NOT is_short),
g AS (SELECT week, date_diff('week', DATE '2000-01-03', week) - row_number() OVER (ORDER BY week) AS grp FROM wl)
SELECT min(week) AS w_from, max(week) AS w_to, count(*) AS weeks FROM g GROUP BY grp ORDER BY weeks DESC LIMIT 2;

-- Spiel und Zeug: Saturdays from 04.01.2025 to the last Saturday before the snapshot with a long video, and at 09:00–09:04
WITH sats AS (
  SELECT d::date AS sat FROM generate_series(DATE '2025-01-04', DATE '2026-10-25', INTERVAL 7 DAY) t(d)
), up AS (
  SELECT pub_berlin::date AS day, min(pub_berlin) AS first_up,
         bool_or(hour(pub_berlin) = 9 AND minute(pub_berlin) < 5) AS at_0900
  FROM vv WHERE key = 'spiel_und_zeug' AND NOT is_short GROUP BY 1
)
SELECT count(*) AS saturdays, count(up.day) AS with_long, sum(at_0900::int) AS at_0900,
       min(sat) AS first_sat, max(sat) AS last_sat,
       string_agg(CASE WHEN up.day IS NULL THEN sat::varchar END, ', ') AS missed
FROM sats LEFT JOIN up ON up.day = sats.sat;

-- Spiel und Zeug upload on the day of the first Gastspiel (25.10.2025, date from kandidaten/szene/dead_ends.md)
SELECT pub_berlin, published_at AS utc, is_short, title FROM vv
WHERE key = 'spiel_und_zeug' AND pub_berlin::date = DATE '2025-10-25' ORDER BY 1;
