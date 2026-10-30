-- Spiel und Zeug's Saturday 09:00 upload, and the first Gastspiel day (Sat 25.10.2025).
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

CREATE OR REPLACE TEMP VIEW vb AS
SELECT v.*, vis.title AS ch, timezone('Europe/Berlin', v.published_at::timestamptz)::timestamp AS pb
FROM videos v JOIN vis ON vis.id = v.channel_id;

CREATE OR REPLACE TEMP TABLE room(id VARCHAR);
INSERT INTO room VALUES
 ('UCM1jNA8DM90LE4ywxBe8RmA'),('UCiU--5PKQOMdfMTG7dTKc7g'),('UCRDCsZvUg75Bibp9qYbHivw'),
 ('UCYh0OOdITnYFgkO_vjuvupA'),('UC9GhECy9pXpEnzedm_w07wA'),('UCkwdS6Kc2yibIyjM04A0bFQ'),
 ('UCd-TcFifNC20TrnEiESNumw'),('UCvgSyOl0NdnpBEYF7fX7Y_A'),('UCmFmdM1ZMo0xJW-A4vMrcfw'),
 ('UCM7eEwh4LABV-lnG2yRdVFA'),('UCNvXHh8fiVdYo4NkbHph-9w'),('UCe06G4hqXjUlYhB-rDmns4g'),
 ('UCVYMlBWR5WRXQBRwWeFLn0A'),('UCO7l1F-8kyiveCXyqlj96CA'),('UCQFKC_zmRnhR3DcGL4JtWuQ');

-- every Saturday from 04.01.2025 to 24.10.2026 (Berlin calendar days)
CREATE OR REPLACE TEMP TABLE sats AS
SELECT CAST(DATE '2025-01-04' + to_days(CAST(i * 7 AS INTEGER)) AS DATE) AS sat
FROM range(0, 95) r(i);

CREATE OR REPLACE TEMP TABLE suz AS
SELECT s.sat,
       count(v.id) FILTER (WHERE NOT v.is_short) AS longform,
       count(v.id) FILTER (WHERE NOT v.is_short AND hour(v.pb) = 9 AND minute(v.pb) < 5) AS at_0900
FROM sats s LEFT JOIN vb v ON v.channel_id = 'UCM1jNA8DM90LE4ywxBe8RmA' AND v.pb::date = s.sat
GROUP BY 1;

-- 1. Saturdays with a long-form upload, and with one at 09:00-09:04 Berlin
SELECT count(*) AS saturdays, min(sat) AS first_sat, max(sat) AS last_sat,
       count(*) FILTER (WHERE longform > 0) AS with_longform,
       count(*) FILTER (WHERE at_0900 > 0) AS at_0900,
       string_agg(CASE WHEN longform = 0 THEN strftime(sat, '%d.%m.%Y') END, ', ') AS missed
FROM suz;

-- 2. longest run of consecutive Saturdays with a long-form upload
WITH x AS (SELECT sat, longform > 0 AS ok,
                  row_number() OVER (ORDER BY sat) - row_number() OVER (PARTITION BY longform > 0 ORDER BY sat) AS grp
           FROM suz)
SELECT min(sat) AS from_sat, max(sat) AS to_sat, count(*) AS saturdays_in_a_row
FROM x WHERE ok GROUP BY grp ORDER BY saturdays_in_a_row DESC LIMIT 3;

-- 3. the first Gastspiel day: who uploaded on Saturday 25.10.2025
SELECT pb, ch, is_short, title FROM vb WHERE pb::date = DATE '2025-10-25' ORDER BY pb;

-- 4. uploads from the 15 room channels on the Saturdays around it (27.09.-29.11.2025)
SELECT pb::date AS sat, count(*) AS all_uploads,
       count(*) FILTER (WHERE channel_id IN (SELECT id FROM room)) AS room_uploads,
       count(DISTINCT channel_id) FILTER (WHERE channel_id IN (SELECT id FROM room)) AS room_channels
FROM vb WHERE pb::date BETWEEN DATE '2025-09-27' AND DATE '2025-11-29' AND dayofweek(pb) = 6
GROUP BY 1 ORDER BY 1;

-- 5. room uploads per Saturday in 2025 (distribution, to see how unusual 1 is)
WITH s AS (
  SELECT sats.sat, count(v.id) AS room_uploads, count(DISTINCT v.channel_id) AS room_channels
  FROM sats LEFT JOIN vb v ON v.pb::date = sats.sat AND v.channel_id IN (SELECT id FROM room)
  WHERE year(sats.sat) = 2025 GROUP BY 1)
SELECT room_channels, count(*) AS saturdays FROM s GROUP BY 1 ORDER BY 1;

-- 6. second way: calendar years, Saturdays generated with generate_series, long-form
--    uploads matched by Berlin date
WITH s AS (SELECT CAST(g AS DATE) AS sat
           FROM generate_series(TIMESTAMP '2024-01-06', TIMESTAMP '2026-10-24', INTERVAL 7 DAY) t(g)),
u AS (SELECT DISTINCT pb::date AS d FROM vb WHERE channel_id = 'UCM1jNA8DM90LE4ywxBe8RmA' AND NOT is_short)
SELECT year(sat) AS y, count(*) AS saturdays, count(u.d) AS with_longform
FROM s LEFT JOIN u ON u.d = s.sat GROUP BY 1 ORDER BY 1;
