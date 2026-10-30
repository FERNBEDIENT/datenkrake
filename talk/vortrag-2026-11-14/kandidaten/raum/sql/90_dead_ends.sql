-- Queries behind dead_ends.md. Run with run.py like the others.

-- D1 Who names whom in the transcripts: channel-name patterns, other channels' videos only
CREATE OR REPLACE TEMP TABLE vt AS
SELECT s.video_id, v.channel_id, lower(string_agg(s.text, ' ' ORDER BY s.idx)) AS txt
FROM transcript_segments s JOIN videos v ON v.id = s.video_id JOIN vis ON vis.channel_id = v.channel_id
GROUP BY 1, 2;
CREATE OR REPLACE TEMP TABLE pat AS SELECT * FROM (VALUES
 ('UCM1jNA8DM90LE4ywxBe8RmA','spiel und zeug|spiel & zeug|spielundzeug'),
 ('UCiU--5PKQOMdfMTG7dTKc7g','simon ?42|simon zweiundvierzig'),
 ('UCRDCsZvUg75Bibp9qYbHivw','haus automation|haus-automation'),
 ('UCYh0OOdITnYFgkO_vjuvupA','verdrahtet ?(punkt )?info|kanal verdrahtet'),
 ('UC9GhECy9pXpEnzedm_w07wA','smartzeug|smart zeug'),
 ('UCkwdS6Kc2yibIyjM04A0bFQ','smart ?home (and|und|&|end) more'),
 ('UCd-TcFifNC20TrnEiESNumw','smart ?home yourself'),
 ('UCvgSyOl0NdnpBEYF7fX7Y_A','alex ?kly|alkly|alex klei|alex clay|alex klee'),
 ('UCmFmdM1ZMo0xJW-A4vMrcfw','pörtner|poertner|portner'),
 ('UCM7eEwh4LABV-lnG2yRdVFA','smarter ?kram'),
 ('UCNvXHh8fiVdYo4NkbHph-9w','smart ?rev'),
 ('UCe06G4hqXjUlYhB-rDmns4g','tristan'),
 ('UCVYMlBWR5WRXQBRwWeFLn0A','t-flow|t flow|tflow'),
 ('UCO7l1F-8kyiveCXyqlj96CA','flotomation|flow ?tomation|floto mation|flo tomation'),
 ('UCQFKC_zmRnhR3DcGL4JtWuQ','polzer')
) t(target, re);
SELECT r.name AS named,
  count(DISTINCT vt.video_id) FILTER (WHERE vt.channel_id <> p.target) AS other_videos,
  count(DISTINCT vt.channel_id) FILTER (WHERE vt.channel_id <> p.target) AS other_channels
FROM pat p JOIN room r ON r.channel_id = p.target JOIN vt ON regexp_matches(vt.txt, p.re)
GROUP BY 1 ORDER BY other_videos DESC;

-- D1b first names in other channels' videos (ambiguous: other Daniels, Stefans, Alexes)
SELECT nm, count(DISTINCT video_id) AS other_videos, count(DISTINCT channel_id) AS other_channels
FROM (VALUES ('UCM1jNA8DM90LE4ywxBe8RmA','andreas'),('UCiU--5PKQOMdfMTG7dTKc7g','simon'),('UCRDCsZvUg75Bibp9qYbHivw','matthias'),
             ('UCYh0OOdITnYFgkO_vjuvupA','stefan'),('UCd-TcFifNC20TrnEiESNumw','daniel'),('UCe06G4hqXjUlYhB-rDmns4g','tristan')) f(target, nm)
JOIN vt ON vt.channel_id <> f.target AND regexp_matches(vt.txt, '(^|[^a-zäöüß])' || nm || '([^a-zäöüß]|$)')
GROUP BY 1 ORDER BY 2 DESC;

-- D2 June back catalogue: share of a channel's videos with polls on both 2026-06-10 and 06-20
WITH dv AS (
  SELECT s.video_id, s.observed_at::date d, max(s.views) mv FROM video_stats s
  WHERE s.observed_at >= '2026-06-10' AND s.observed_at < '2026-06-21' AND s.views > 0 GROUP BY 1, 2),
g AS (SELECT a.video_id, b.mv - a.mv AS gain FROM dv a JOIN dv b ON a.video_id = b.video_id
      AND a.d = DATE '2026-06-10' AND b.d = DATE '2026-06-20')
SELECT r.name, count(*) FILTER (WHERE v.published_at < '2026-05-01') AS eligible, count(g.video_id) AS covered,
       max(g.gain) AS biggest_single_gain, sum(g.gain) AS total_gain
FROM videos v JOIN room r ON r.channel_id = v.channel_id LEFT JOIN g ON g.video_id = v.id
GROUP BY 1 ORDER BY covered * 1.0 / eligible;

-- D3 Shorts vs long videos, median views at day 7, published 2026-06-01..08-15 (before the 24 August change)
WITH d7 AS (
  SELECT v.id, v.channel_id, v.is_short,
         arg_min(s.views, abs(epoch(s.observed_at - (v.published_at + INTERVAL 7 DAY)))) AS views7
  FROM videos v JOIN video_stats s ON s.video_id = v.id AND s.views > 0
       AND s.observed_at BETWEEN v.published_at + INTERVAL 6 DAY AND v.published_at + INTERVAL 8 DAY
  WHERE v.published_at >= '2026-06-01' AND v.published_at + INTERVAL 8 DAY < '2026-08-24'
  GROUP BY 1, 2, 3)
SELECT r.name, count(*) FILTER (WHERE is_short) AS n_short, median(views7) FILTER (WHERE is_short) AS med_short,
       count(*) FILTER (WHERE NOT is_short) AS n_long, median(views7) FILTER (WHERE NOT is_short) AS med_long
FROM d7 JOIN room r ON r.channel_id = d7.channel_id GROUP BY 1 HAVING n_short >= 5 AND n_long >= 5 ORDER BY 1;

-- D4 spoken "yaml" and "dashboard" per 100 000 words, room
WITH tok AS (SELECT channel_id, unnest(regexp_extract_all(txt, '[a-zäöüß0-9]+')) AS w FROM vt WHERE channel_id IN (SELECT channel_id FROM room))
SELECT r.name, count(*) AS words,
       round(100000.0 * count(*) FILTER (WHERE w IN ('yaml', 'yml', 'jaml', 'jammel', 'yammel')) / count(*), 1) AS yaml_per_100k,
       round(100000.0 * count(*) FILTER (WHERE w LIKE 'dashboard%') / count(*), 1) AS dashboard_per_100k
FROM tok JOIN room r USING (channel_id) GROUP BY 1 ORDER BY yaml_per_100k DESC;

-- D5 the most viewed video of the room (already known from v2 and the superlatives)
SELECT r.name, v.title, v.is_short, l.views, l.observed_at::date FROM room r JOIN videos v ON v.channel_id = r.channel_id
JOIN video_stats_latest l ON l.video_id = v.id ORDER BY l.views DESC LIMIT 3;
