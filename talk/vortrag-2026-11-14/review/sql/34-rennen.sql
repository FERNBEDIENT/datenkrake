-- rennen: first video per Home Assistant release and channel (version 20YY.M in the title), races among the creators in the room, wins, closest gaps, beta videos
CREATE OR REPLACE TEMP VIEW rel AS
WITH t AS (
  SELECT vv.*, regexp_extract(title, '(20(?:1[89]|2[0-6]))\.(1[0-2]|[1-9])(?:[^0-9]|$)', 1) AS yy,
         regexp_extract(title, '(20(?:1[89]|2[0-6]))\.(1[0-2]|[1-9])(?:[^0-9]|$)', 2) AS mm
  FROM vv
  WHERE regexp_matches(title, '(?i)(home ?assistant|\bHA\b|#homeassistant)')
)
SELECT *, yy || '.' || mm AS version, make_date(yy::int, mm::int, 1) AS rel_month
FROM t WHERE yy <> '';

-- -- quiet
CREATE OR REPLACE TEMP VIEW first_per AS
SELECT version, rel_month, key, arg_min(id, published_at) AS video_id, min(published_at) AS published_utc,
       arg_min(title, published_at) AS title, arg_min(is_short, published_at) AS short,
       arg_min(was_livestream, published_at) AS live_or_premiere
FROM rel
WHERE published_at >= rel_month - INTERVAL 10 DAY   -- same rule as the slide's method sentence
GROUP BY 1, 2, 3;

SELECT count(*) AS rows_first_per, count(DISTINCT version) AS versions, count(DISTINCT key) AS channels FROM first_per;

-- races among the creators in the room (default attendees), at least two entrants
CREATE OR REPLACE TEMP VIEW race AS
WITH r AS (
  SELECT * FROM first_per
  WHERE key IN ('jan_poertner','smart_home_more','alex_kly','spiel_und_zeug','simon42','smartrev','smartzeug',
                't_flow','smarterkram','smarthome_yourself','tristan','verdrahtet','flotomation','haus_automation','richard_polzer')
), ranked AS (
  SELECT *, row_number() OVER (PARTITION BY version ORDER BY published_utc) AS rk,
         count(*) OVER (PARTITION BY version) AS entrants
  FROM r
)
SELECT * FROM ranked WHERE entrants >= 2;

SELECT count(DISTINCT version) AS races, min(rel_month) AS first_rel, max(rel_month) AS last_rel FROM race;
SELECT key, count(*) FILTER (WHERE rk = 1) AS wins, count(*) AS took_part FROM race GROUP BY 1 ORDER BY 2 DESC;

-- closest races: gap between first and second
WITH g AS (
  SELECT version, arg_min(key, rk) AS winner, max(key) FILTER (WHERE rk = 2) AS second,
         date_diff('second', min(published_utc) FILTER (WHERE rk = 1), min(published_utc) FILTER (WHERE rk = 2)) AS gap_s
  FROM race GROUP BY 1
)
SELECT * FROM g ORDER BY gap_s LIMIT 5;

-- Smartzeug's winning videos: how many are beta or preview videos, published before the release month?
SELECT count(*) AS smartzeug_wins,
       sum((published_utc < rel_month)::int) AS won_before_release_month,
       sum(regexp_matches(title, '(?i)beta')::int) AS beta_in_title,
       sum(short::int) AS shorts, sum(live_or_premiere::int) AS live_or_premiere
FROM race WHERE rk = 1 AND key = 'smartzeug';

-- all race winners: published before the 1st of the release month or with "Beta" in the title
SELECT key, count(*) AS wins, sum((published_utc < rel_month)::int) AS before_month,
       sum(regexp_matches(title, '(?i)beta')::int) AS beta
FROM race WHERE rk = 1 GROUP BY 1 ORDER BY 2 DESC;

-- the two closest races and the latest versions in detail
SELECT version, rk, key, published_utc, short, live_or_premiere, title FROM race
WHERE version IN ('2026.10', '2026.11', '2026.9') ORDER BY version, rk;

-- if beta videos are excluded (title contains "beta"): who wins then?
WITH r AS (
  SELECT version, rel_month, key, min(published_at) AS published_utc
  FROM rel WHERE published_at >= rel_month - INTERVAL 10 DAY AND NOT regexp_matches(title, '(?i)beta')
    AND key IN ('jan_poertner','smart_home_more','alex_kly','spiel_und_zeug','simon42','smartrev','smartzeug',
                't_flow','smarterkram','smarthome_yourself','tristan','verdrahtet','flotomation','haus_automation','richard_polzer')
  GROUP BY 1, 2, 3
), k AS (
  SELECT *, row_number() OVER (PARTITION BY version ORDER BY published_utc) AS rk, count(*) OVER (PARTITION BY version) AS e FROM r
)
SELECT count(DISTINCT version) AS races_no_beta,
       count(*) FILTER (WHERE rk = 1 AND key = 'smartzeug') AS smartzeug_wins,
       count(*) FILTER (WHERE rk = 1 AND key = 'smartrev') AS smartrev_wins,
       count(*) FILTER (WHERE rk = 1 AND key = 'simon42') AS simon42_wins
FROM k WHERE e >= 2;

-- only videos from the release day on (first Wednesday of the month ≈ day 1..7): published on/after the 1st of the release month
WITH r AS (
  SELECT version, rel_month, key, min(published_at) AS published_utc
  FROM rel WHERE published_at >= rel_month
    AND key IN ('jan_poertner','smart_home_more','alex_kly','spiel_und_zeug','simon42','smartrev','smartzeug',
                't_flow','smarterkram','smarthome_yourself','tristan','verdrahtet','flotomation','haus_automation','richard_polzer')
  GROUP BY 1, 2, 3
), k AS (
  SELECT *, row_number() OVER (PARTITION BY version ORDER BY published_utc) AS rk, count(*) OVER (PARTITION BY version) AS e FROM r
)
SELECT count(DISTINCT version) AS races_from_month_start,
       count(*) FILTER (WHERE rk = 1 AND key = 'smartzeug') AS smartzeug_wins,
       count(*) FILTER (WHERE rk = 1 AND key = 'smartrev') AS smartrev_wins
FROM k WHERE e >= 2;

-- release day = first Wednesday of the release month (HA's schedule; the beta starts one week earlier):
-- how many of the winning videos came out before the release day, i.e. in the beta week?
WITH w AS (
  SELECT *, rel_month + to_days(((3 - isodow(rel_month) + 7) % 7)::int) AS release_day FROM race WHERE rk = 1
)
SELECT key, count(*) AS wins, sum((published_utc < release_day)::int) AS before_release_day,
       min(published_utc - release_day) AS earliest_vs_release, max(published_utc - release_day) AS latest_vs_release
FROM w GROUP BY 1 ORDER BY 2 DESC;

-- races counted only with videos from the release day on (no beta-week videos)
WITH r AS (
  SELECT version, rel_month, key, min(published_at) AS published_utc
  FROM rel
  WHERE published_at >= rel_month + to_days(((3 - isodow(rel_month) + 7) % 7)::int)
    AND key IN ('jan_poertner','smart_home_more','alex_kly','spiel_und_zeug','simon42','smartrev','smartzeug',
                't_flow','smarterkram','smarthome_yourself','tristan','verdrahtet','flotomation','haus_automation','richard_polzer')
  GROUP BY 1, 2, 3
), k AS (
  SELECT *, row_number() OVER (PARTITION BY version ORDER BY published_utc) AS rk, count(*) OVER (PARTITION BY version) AS e FROM r
)
SELECT key, count(*) FILTER (WHERE rk = 1) AS wins_from_release_day, count(*) AS took_part,
       (SELECT count(DISTINCT version) FROM k WHERE e >= 2) AS races_total
FROM k WHERE e >= 2 GROUP BY 1 ORDER BY 2 DESC;

-- are any race winners streams or premieres (published_at = scheduled start)?
SELECT key, count(*) AS wins, sum(live_or_premiere::int) AS live_or_premiere, sum(short::int) AS shorts
FROM race WHERE rk = 1 GROUP BY 1 ORDER BY 2 DESC;
