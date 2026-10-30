-- Live slide simulation: what a slide that polls the open API would have shown
-- during a 40-minute talk on past Saturday evenings.
-- The talk on 14.11.2026 is in CET (UTC+1). The collector slows down in every hour that
-- starts at 0, 3, 6, ..., 21 UTC (see L02), so the start is set in UTC:
--   slot 'good' = 19:00 UTC (= 20:00 Berlin on 14.11.), slot 'slow' = 18:00 UTC (= 19:00 Berlin on 14.11.).
-- For each Saturday and checkpoint (0, 5, 10, 20, 40 min after the start) it sums the
-- latest known view count (the newest video_stats row at or before the checkpoint)
-- over a set of videos, exactly what a client sees when it asks the API for the
-- newest row per video. Delta = sum at checkpoint - sum at start.
-- Sets: room = the 15 channels expected in the room; all = 39 kiosk channels.
--       age48h = published in the 48 h before the start (the hot tier by rule),
--       age7d  = published in the 7 days before the start.
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

CREATE OR REPLACE TEMP TABLE room(id VARCHAR);
INSERT INTO room VALUES
 ('UCM1jNA8DM90LE4ywxBe8RmA'),('UCiU--5PKQOMdfMTG7dTKc7g'),('UCRDCsZvUg75Bibp9qYbHivw'),
 ('UCYh0OOdITnYFgkO_vjuvupA'),('UC9GhECy9pXpEnzedm_w07wA'),('UCkwdS6Kc2yibIyjM04A0bFQ'),
 ('UCd-TcFifNC20TrnEiESNumw'),('UCvgSyOl0NdnpBEYF7fX7Y_A'),('UCmFmdM1ZMo0xJW-A4vMrcfw'),
 ('UCM7eEwh4LABV-lnG2yRdVFA'),('UCNvXHh8fiVdYo4NkbHph-9w'),('UCe06G4hqXjUlYhB-rDmns4g'),
 ('UCVYMlBWR5WRXQBRwWeFLn0A'),('UCO7l1F-8kyiveCXyqlj96CA'),('UCQFKC_zmRnhR3DcGL4JtWuQ');

-- talk start per Saturday and slot, naive UTC (the tables store UTC)
CREATE OR REPLACE TEMP TABLE starts AS
SELECT d || ' ' || slot AS sat, d + t AS t0
FROM (VALUES (DATE '2026-09-12'),(DATE '2026-09-19'),(DATE '2026-09-26'),(DATE '2026-10-03'),
             (DATE '2026-10-10'),(DATE '2026-10-17'),(DATE '2026-10-24')) s(d)
CROSS JOIN (VALUES ('good', TIME '19:00:00'), ('slow', TIME '18:00:00')) k(slot, t);

CREATE OR REPLACE TEMP TABLE cps AS
SELECT s.sat, s.t0, k.m, s.t0 + to_minutes(k.m) AS t
FROM starts s CROSS JOIN (VALUES (0),(5),(10),(20),(40)) k(m);

CREATE OR REPLACE TEMP TABLE sets AS
SELECT s.sat, v.id AS video_id, v.channel_id,
       (v.channel_id IN (SELECT id FROM room)) AS in_room,
       (v.published_at >= s.t0 - INTERVAL 48 HOUR) AS age48h
FROM starts s JOIN videos v ON v.published_at < s.t0 AND v.published_at >= s.t0 - INTERVAL 7 DAY
JOIN vis ON vis.id = v.channel_id;

CREATE OR REPLACE TEMP TABLE latest AS
SELECT c.sat, c.m, st.video_id, st.in_room, st.age48h,
       (SELECT arg_max(x.views, x.observed_at) FROM video_stats x
         WHERE x.video_id = st.video_id AND x.observed_at <= c.t AND x.observed_at > c.t0 - INTERVAL 7 DAY) AS views
FROM cps c JOIN sets st ON st.sat = c.sat;

-- 1. delta of the summed latest views after 5/10/20/40 minutes, per set
WITH agg AS (
  SELECT sat, m,
         sum(views) FILTER (WHERE in_room AND age48h) AS room48,
         sum(views) FILTER (WHERE in_room)            AS room7d,
         sum(views) FILTER (WHERE age48h)             AS all48,
         sum(views)                                   AS all7d,
         count(*) FILTER (WHERE in_room AND age48h)   AS n_room48,
         count(*) FILTER (WHERE in_room)              AS n_room7d,
         count(*)                                     AS n_all7d
  FROM latest GROUP BY sat, m)
SELECT a.sat, a.m AS minutes, a.n_room48, a.n_room7d, a.n_all7d,
       a.room48 - b.room48 AS d_room48, a.room7d - b.room7d AS d_room7d,
       a.all48 - b.all48 AS d_all48, a.all7d - b.all7d AS d_all7d
FROM agg a JOIN agg b ON b.sat = a.sat AND b.m = 0
WHERE a.m > 0
ORDER BY a.sat, a.m;

-- 2. summary over the seven Saturdays: median and range of the 40-minute delta
WITH agg AS (
  SELECT sat, m, sum(views) FILTER (WHERE in_room) AS room7d, sum(views) AS all7d,
         sum(views) FILTER (WHERE in_room AND age48h) AS room48
  FROM latest GROUP BY sat, m),
d AS (SELECT a.sat, a.m, a.room7d - b.room7d AS d_room7d, a.all7d - b.all7d AS d_all7d,
             a.room48 - b.room48 AS d_room48
      FROM agg a JOIN agg b ON b.sat=a.sat AND b.m=0 WHERE a.m > 0)
SELECT right(sat, 4) AS slot, m AS minutes,
       median(d_room7d) med_room7d, min(d_room7d) min_room7d, max(d_room7d) max_room7d,
       median(d_all7d) med_all7d, min(d_all7d) min_all7d, max(d_all7d) max_all7d,
       median(d_room48) med_room48
FROM d GROUP BY slot, m ORDER BY slot, m;

-- 3. how many new poll rows arrive for the room's 7-day videos in the 40 minutes
--    (= how often the summed number can visibly change)
SELECT s.sat, count(*) AS new_rows, count(DISTINCT x.video_id) AS videos_with_new_row,
       count(DISTINCT date_trunc('minute', x.observed_at)) AS distinct_minutes_with_change
FROM starts s JOIN sets st ON st.sat = s.sat AND st.in_room
JOIN video_stats x ON x.video_id = st.video_id AND x.observed_at > s.t0 AND x.observed_at <= s.t0 + INTERVAL 40 MINUTE
GROUP BY s.sat ORDER BY s.sat;
