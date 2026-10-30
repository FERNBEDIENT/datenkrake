-- method: Wochen am Stück mit mindestens einem Upload (Shorts zählen mit, Wochen ab Montag in Berliner Zeit, nur heute öffentliche Videos), je Kanal die längste Serie (bei zwei gleich langen die jüngere) und die laufende (bis zur Woche des Snapshots); dazu nur lange Videos. Spiel und Zeug: Samstage ab 04.01.2025 bis zum letzten Samstag vor dem Snapshot mit einem langen Video, davon zwischen 9:00 und 9:04 Uhr.
CREATE TEMP TABLE _wk AS
SELECT DISTINCT key, short, date_trunc('week', pub_local)::DATE AS w FROM v;
CREATE TEMP TABLE _cur AS SELECT date_trunc('week', berlin((SELECT ts FROM snap)))::DATE AS w;
CREATE TEMP TABLE _st AS
WITH x AS (SELECT DISTINCT key, w FROM _wk),
g AS (SELECT key, w, w - (7 * row_number() OVER (PARTITION BY key ORDER BY w))::INTEGER AS grp FROM x)
SELECT key, min(w) AS first_week, max(w) AS last_week, count(*) AS weeks FROM g GROUP BY key, grp;
CREATE TEMP TABLE _stl AS
WITH x AS (SELECT DISTINCT key, w FROM _wk WHERE NOT short),
g AS (SELECT key, w, w - (7 * row_number() OVER (PARTITION BY key ORDER BY w))::INTEGER AS grp FROM x)
SELECT key, min(w) AS first_week, max(w) AS last_week, count(*) AS weeks FROM g GROUP BY key, grp;
-- @rows
SELECT ch.key AS ch,
       (SELECT max(weeks) FROM _st WHERE key = ch.key) AS longest_weeks,
              -- two equally long streaks: the more recent one counts
       (SELECT first(first_week ORDER BY weeks DESC, last_week DESC) FROM _st WHERE key = ch.key) AS longest_from,
       (SELECT first(last_week ORDER BY weeks DESC, last_week DESC) FROM _st WHERE key = ch.key) AS longest_to,
       coalesce((SELECT max(weeks) FROM _st WHERE key = ch.key AND last_week >= (SELECT w FROM _cur) - 7), 0) AS running_weeks,
       (SELECT max(first_week) FROM _st WHERE key = ch.key AND last_week >= (SELECT w FROM _cur) - 7) AS running_since,
       (SELECT max(weeks) FROM _stl WHERE key = ch.key) AS longest_weeks_long,
       coalesce((SELECT max(weeks) FROM _stl WHERE key = ch.key AND last_week >= (SELECT w FROM _cur) - 7), 0) AS running_weeks_long
FROM ch ORDER BY longest_weeks DESC NULLS LAST, ch;
CREATE TEMP TABLE _sats AS
SELECT CAST(g AS DATE) AS sat
FROM generate_series(TIMESTAMP '2025-01-04', berlin((SELECT ts FROM snap)) - INTERVAL 1 DAY, INTERVAL 7 DAY) t(g);
CREATE TEMP TABLE _suz AS
SELECT s.sat,
       count(v.id) FILTER (WHERE NOT v.short) AS longform,
       count(v.id) FILTER (WHERE NOT v.short AND hour(v.pub_local) = 9 AND minute(v.pub_local) < 5) AS at_0900,
       min(v.pub_local) FILTER (WHERE NOT v.short) AS first_long
FROM _sats s LEFT JOIN v ON v.key = 'spiel_und_zeug' AND v.pub_local::DATE = s.sat
GROUP BY 1;
-- @list spiel_und_zeug_missed_saturdays
SELECT sat FROM _suz WHERE longform = 0 ORDER BY sat;
-- @values spiel_und_zeug_saturdays
WITH x AS (SELECT sat, longform > 0 AS ok,
                  row_number() OVER (ORDER BY sat) - row_number() OVER (PARTITION BY longform > 0 ORDER BY sat) AS grp FROM _suz),
runs AS (SELECT min(sat) AS from_sat, max(sat) AS to_sat, count(*) AS n FROM x WHERE ok GROUP BY grp)
SELECT count(*) AS saturdays, min(sat) AS first_sat, max(sat) AS last_sat,
       count(*) FILTER (WHERE longform > 0) AS with_longform,
       count(*) FILTER (WHERE at_0900 > 0) AS at_0900,
       (SELECT max(n) FROM runs) AS longest_run,
       (SELECT n FROM runs ORDER BY to_sat DESC LIMIT 1) AS current_run,
       (SELECT strftime(first_long, '%H:%M:%S') FROM _suz WHERE sat = DATE '2025-10-25') AS gastspiel_2025_upload_time
FROM _suz;
-- @values
SELECT (SELECT w FROM _cur) AS current_week, count(*) AS n FROM ch;
