-- Music credits: music_tracks rows with a non-empty artist. Rows with empty artist are YouTube
-- person/concept tags (e.g. 'Jan-Keno Janssen'), one row with artist '2015' is a game (Sage Solitaire).
-- Covered subset: videos polled at least once since the first video_music capture (2026-06-25 21:04),
-- because the credit is read from the /next payload on every stats poll and only written when present.
WITH mus AS (
  SELECT DISTINCT video_id FROM music_tracks
  WHERE coalesce(artist,'') <> '' AND NOT regexp_matches(artist, '^[0-9]{4}$')
), cov AS (SELECT * FROM videos WHERE last_polled_at >= TIMESTAMP '2026-06-25 21:04')
SELECT is_short, count(*) AS covered, count(m.video_id) AS with_music,
       round(100.0 * count(m.video_id) / count(*), 2) AS pct
FROM cov LEFT JOIN mus m ON m.video_id = cov.id GROUP BY ROLLUP (is_short) ORDER BY is_short;
-- long-form without T-Flow Smart Home (its 'Charm' credit dominates)
WITH mus AS (
  SELECT DISTINCT video_id FROM music_tracks
  WHERE coalesce(artist,'') <> '' AND NOT regexp_matches(artist, '^[0-9]{4}$')
), cov AS (SELECT * FROM videos WHERE last_polled_at >= TIMESTAMP '2026-06-25 21:04')
SELECT count(*) AS covered_long_ex_tflow, count(m.video_id) AS with_music,
       round(100.0 * count(m.video_id) / count(*), 2) AS pct
FROM cov LEFT JOIN mus m ON m.video_id = cov.id
WHERE NOT cov.is_short AND cov.channel_id <> (SELECT id FROM channels WHERE title = 'T-Flow Smart Home');
-- sanity: every music video is in the covered subset
SELECT count(*) AS music_videos_outside_covered FROM (SELECT DISTINCT video_id FROM music_tracks) m
JOIN videos v ON v.id = m.video_id WHERE v.last_polled_at < TIMESTAMP '2026-06-25 21:04';
