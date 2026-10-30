-- live-raum: views of the room's videos published in the 7 days before the snapshot (snapshot fallback of the live slide), per channel, newest long Spiel und Zeug video
-- quiet: the 15 creators of anwesend.json (present = true, FERNBEDIENT excluded)
CREATE OR REPLACE TEMP VIEW room AS
SELECT unnest(['alex_kly', 'flotomation', 'haus_automation', 'jan_poertner', 'richard_polzer', 'simon42',
               'smart_home_more', 'smarterkram', 'smarthome_yourself', 'smartrev', 'smartzeug', 'spiel_und_zeug',
               't_flow', 'tristan', 'verdrahtet']) AS key;

-- quiet: videos of the window with their last non-zero poll
CREATE OR REPLACE TEMP VIEW win AS
SELECT v.key, v.id, v.title, v.is_short, v.was_livestream, v.published_at, v.poll_tier, v.last_polled_at,
       l.views, l.observed_at, l.views_max
FROM vv v LEFT JOIN vlast l ON l.video_id = v.id
WHERE v.published_at >= TIMESTAMP '2026-10-23 03:09:50' AND v.published_at < TIMESTAMP '2026-10-30 03:09:50';

-- 1. total for the room and for all 39, number of videos, newest poll time (Berlin)
SELECT count(*) FILTER (WHERE key IN (SELECT key FROM room)) AS room_videos,
       sum(views) FILTER (WHERE key IN (SELECT key FROM room)) AS room_views,
       sum(views_max) FILTER (WHERE key IN (SELECT key FROM room)) AS room_views_max,
       (max(observed_at) FILTER (WHERE key IN (SELECT key FROM room)))::timestamptz AT TIME ZONE 'Europe/Berlin' AS room_newest_poll_berlin,
       count(*) AS all_videos, sum(views) AS all_views,
       count(*) FILTER (WHERE views IS NULL) AS videos_without_views
FROM win;

-- 2. per room channel
SELECT key, count(*) AS videos, sum(views) AS views, min(observed_at) AS oldest_poll, max(observed_at) AS newest_poll
FROM win WHERE key IN (SELECT key FROM room) GROUP BY key ORDER BY views DESC;

-- 3. poll tiers of the window's videos (stale polls would understate the sum)
SELECT poll_tier, count(*) AS videos, min(last_polled_at) AS oldest_last_poll FROM win GROUP BY 1;

-- 4. newest long-form Spiel und Zeug video in the window, its views and age at the snapshot and at the talk
SELECT id, title, published_at, views, observed_at,
       date_diff('day', published_at, TIMESTAMP '2026-10-30 03:09:50') AS days_old_at_snapshot,
       date_diff('day', published_at, TIMESTAMP '2026-11-14 18:00:00') AS days_old_at_talk
FROM win WHERE key = 'spiel_und_zeug' AND NOT is_short ORDER BY published_at DESC LIMIT 1;
