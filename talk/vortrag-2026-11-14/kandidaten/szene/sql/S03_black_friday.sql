-- Black Friday in the titles of the scene, per year. 39 kiosk channels, all title
-- versions (video_titles + videos.title), Berlin dates.
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

CREATE OR REPLACE TEMP VIEW vb AS
SELECT v.*, vis.title AS ch, timezone('Europe/Berlin', v.published_at::timestamptz)::timestamp AS pb
FROM videos v JOIN vis ON vis.id = v.channel_id;

CREATE OR REPLACE TEMP VIEW bf AS
SELECT DISTINCT vb.id, vb.ch, vb.channel_id, vb.is_short, vb.pb
FROM vb JOIN (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos) x ON x.video_id = vb.id
WHERE regexp_matches(lower(x.title), 'black ?friday|black ?week|cyber ?monday');

-- 1. per year: Black Friday titles, channels, first and last date, and the November base
SELECT y, coalesce(b.videos, 0) AS bf_videos, coalesce(b.channels, 0) AS bf_channels, b.first_d, b.last_d,
       n.nov_uploads, n.nov_active_channels,
       round(100.0 * coalesce(b.videos, 0) / n.nov_uploads, 1) AS bf_pct_of_nov_uploads
FROM (SELECT year(pb) y, count(*) nov_uploads, count(DISTINCT channel_id) nov_active_channels
      FROM vb WHERE month(pb) = 11 AND year(pb) BETWEEN 2016 AND 2025 GROUP BY 1) n
LEFT JOIN (SELECT year(pb) y, count(*) videos, count(DISTINCT channel_id) channels,
                  min(pb)::date first_d, max(pb)::date last_d
           FROM bf GROUP BY 1) b USING (y)
ORDER BY y;

-- 2. who, per year
SELECT year(pb) AS y, ch, count(*) AS videos, count(*) FILTER (WHERE is_short) AS shorts,
       min(pb)::date AS first_d
FROM bf GROUP BY 1, 2 ORDER BY 1, 3 DESC;

-- 3. the busiest Black Friday day of one channel
SELECT ch, pb::date AS d, count(*) AS videos FROM bf GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 3;

-- 4. descriptions that mention Black Friday, per year (second angle)
SELECT year(vb.pb) AS y, count(DISTINCT vb.id) AS videos, count(DISTINCT vb.channel_id) AS channels
FROM vb JOIN video_descriptions d ON d.video_id = vb.id
WHERE regexp_matches(lower(d.description), 'black ?friday|black ?week')
GROUP BY 1 ORDER BY 1;
