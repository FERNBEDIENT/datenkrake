-- R03 Who had Shelly in a title first: smartrev, 22 hours before haus:automation.
-- Titles = current titles (videos.title), all 39 visible channels.

-- 1) the first Shelly titles of the 39 visible channels
SELECT vis.name, timezone('Europe/Berlin', v.published_at::timestamptz) AS published_berlin, v.id, v.title
FROM videos v JOIN vis ON vis.channel_id = v.channel_id
WHERE regexp_matches(lower(v.title), '(^|[^a-z])shelly')
ORDER BY v.published_at LIMIT 6;

-- 2) gap between the first two
WITH f AS (
  SELECT vis.name, min(v.published_at) AS t FROM videos v JOIN vis ON vis.channel_id = v.channel_id
  WHERE regexp_matches(lower(v.title), '(^|[^a-z])shelly') GROUP BY 1)
SELECT a.name AS first_ch, b.name AS second_ch, round(epoch(b.t - a.t) / 3600, 1) AS hours_between
FROM f a, f b
WHERE a.t = (SELECT min(t) FROM f) AND b.t = (SELECT min(t) FROM f WHERE t > (SELECT min(t) FROM f));

-- 3) Shelly titles per channel and their share of the channel's videos
SELECT vis.name, vis.in_room, count(*) FILTER (WHERE regexp_matches(lower(v.title), '(^|[^a-z])shelly')) AS shelly_titles,
       count(*) AS videos,
       round(100.0 * count(*) FILTER (WHERE regexp_matches(lower(v.title), '(^|[^a-z])shelly')) / count(*), 1) AS pct
FROM videos v JOIN vis ON vis.channel_id = v.channel_id
GROUP BY 1, 2 HAVING shelly_titles > 0 ORDER BY shelly_titles DESC LIMIT 10;

SELECT count(*) AS shelly_titles_all_39 FROM videos v JOIN vis ON vis.channel_id = v.channel_id
WHERE regexp_matches(lower(v.title), '(^|[^a-z])shelly');

-- 4) spoken "shelly" per 100 000 transcript words, room channels
WITH vt AS (
  SELECT v.channel_id, lower(string_agg(s.text, ' ' ORDER BY s.video_id, s.idx)) AS txt
  FROM transcript_segments s JOIN videos v ON v.id = s.video_id JOIN room r ON r.channel_id = v.channel_id
  GROUP BY 1)
SELECT r.name, len(regexp_extract_all(txt, '[a-zäöüß]+')) AS words,
       len(regexp_extract_all(txt, '(^|[^a-zäöüß])shelly')) AS shelly,
       round(100000.0 * len(regexp_extract_all(txt, '(^|[^a-zäöüß])shelly')) / len(regexp_extract_all(txt, '[a-zäöüß]+')), 1) AS per_100k
FROM vt JOIN room r USING (channel_id) ORDER BY per_100k DESC;
