-- R01 Das Home-Assistant-Rennen: who in the room has the monthly Home Assistant
-- release video out first.
-- Run: .venv-analysis/Scripts/python.exe talk/vortrag-2026-11-14/kandidaten/raum/run.py <this file>
-- (run.py loads 00_room.sql first: temp tables room, vis; TimeZone UTC.)
-- A release video = a title with a version number 20YY.M (2018-2026) and "Home Assistant",
-- "HA" or "#homeassistant". Shorts count too (Smartzeug sometimes uploads a Short copy
-- two minutes before the long video; the long one would win the same months).

CREATE OR REPLACE TEMP TABLE rel AS
SELECT v.id, v.channel_id, vis.name, vis.in_room, v.is_short, v.published_at, v.title,
  regexp_extract(v.title, '(^|[^0-9.])(20(1[89]|2[0-6])\.(1[0-2]|[1-9]))([^0-9]|$)', 2) AS version
FROM videos v JOIN vis ON vis.channel_id = v.channel_id
WHERE regexp_matches(v.title, '(^|[^0-9.])20(1[89]|2[0-6])\.(1[0-2]|[1-9])([^0-9]|$)')
  AND regexp_matches(lower(v.title), 'home ?assistant|(^|[^a-z])ha([^a-z]|$)|#homeassistant');

-- first upload per channel and version, room only
CREATE OR REPLACE TEMP TABLE firsts AS
SELECT version, name, min(published_at) AS t FROM rel WHERE in_room GROUP BY 1, 2;

CREATE OR REPLACE TEMP TABLE ranked AS
SELECT *, row_number() OVER (PARTITION BY version ORDER BY t) AS rn,
       count(*) OVER (PARTITION BY version) AS nch
FROM firsts;

-- 1) wins per creator, versions where at least two room channels made a video
SELECT a.name AS first_in_room, count(*) AS wins,
       round(median(epoch(b.t - a.t) / 3600), 1) AS median_lead_hours
FROM ranked a JOIN ranked b ON a.version = b.version AND a.rn = 1 AND b.rn = 2
GROUP BY 1 ORDER BY wins DESC;

SELECT count(DISTINCT version) AS versions_with_2plus_room_channels FROM ranked WHERE nch >= 2;

-- 2) every race, with the runner-up and how many hours simon42 came after the winner
SELECT a.version, a.name AS first_in_room, timezone('Europe/Berlin', a.t::timestamptz) AS first_berlin,
       b.name AS second_in_room, round(epoch(b.t - a.t) / 3600, 1) AS lead_hours,
       (SELECT round(epoch(s.t - a.t) / 3600, 1) FROM firsts s WHERE s.version = a.version AND s.name = 'simon42') AS simon42_after_hours
FROM ranked a JOIN ranked b ON a.version = b.version AND a.rn = 1 AND b.rn = 2
ORDER BY a.t;

-- 3) since Smartzeug's first release video (2022.9): races won
SELECT count(*) FILTER (WHERE a.name = 'Smartzeug') AS smartzeug_wins, count(*) AS races
FROM ranked a JOIN ranked b ON a.version = b.version AND a.rn = 1 AND b.rn = 2
WHERE a.t >= (SELECT min(t) FROM firsts WHERE name = 'Smartzeug');

-- 4) the last two races to the minute
SELECT version, name, timezone('Europe/Berlin', t::timestamptz) AS berlin
FROM firsts WHERE version IN ('2026.10', '2026.11') ORDER BY version, t;

-- 5) the same race over all 39 visible channels
WITH r AS (SELECT version, name, min(published_at) t FROM rel GROUP BY 1, 2),
q AS (SELECT *, row_number() OVER (PARTITION BY version ORDER BY t) rn, count(*) OVER (PARTITION BY version) nch FROM r)
SELECT name AS first_of_39, count(*) AS wins FROM q WHERE rn = 1 AND nch >= 2 GROUP BY 1 ORDER BY wins DESC;
