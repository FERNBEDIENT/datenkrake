-- Review basis, written for the number review (not copied from scripts/sql/_prelude.sql).
-- Session time zone UTC: the snapshot stores naive UTC timestamps; Berlin time is
-- ts::timestamptz AT TIME ZONE 'Europe/Berlin'.
SET TimeZone = 'UTC';
SET memory_limit = '6GB';
SET threads = 4;

-- channel keys from the deck contract, visibility from the kiosk config copied into the snapshot
CREATE OR REPLACE TEMP VIEW k_ch AS
SELECT k.key, k.title AS deck_title, c.channel_id, c.visible
FROM read_csv('talk/vortrag-2026-11-14/scripts/channel_keys.csv', header = true) k
RIGHT JOIN kiosk_channel_config c ON c.channel_id = k.channel_id;

CREATE OR REPLACE TEMP VIEW vch AS
SELECT key, deck_title, channel_id FROM k_ch WHERE visible;

-- videos of the 39 visible channels
CREATE OR REPLACE TEMP VIEW vv AS
SELECT v.*, c.key,
       (v.published_at::timestamptz AT TIME ZONE 'Europe/Berlin') AS pub_berlin
FROM videos v JOIN vch c ON c.channel_id = v.channel_id;

-- last poll per video with a non-zero view count (views ?? "0" trap), plus the max
CREATE OR REPLACE TEMP VIEW vlast AS
SELECT video_id,
       arg_max(views, observed_at) FILTER (WHERE views > 0) AS views,
       arg_max(likes, observed_at) FILTER (WHERE views > 0) AS likes,
       max(observed_at) FILTER (WHERE views > 0) AS observed_at,
       max(views) AS views_max,
       count(*) AS n_obs
FROM video_stats GROUP BY video_id;

-- latest subscriber count per channel
CREATE OR REPLACE TEMP VIEW chlast AS
SELECT channel_id,
       arg_max(subscribers, observed_at) AS subs,
       max(observed_at) AS observed_at
FROM channel_stats GROUP BY channel_id;
