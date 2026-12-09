-- Music credits: music_tracks rows with a non-empty artist. Rows with empty artist are YouTube
-- person/concept tags (e.g. 'Jan-Keno Janssen'), one row with artist '2015' is a game (Sage Solitaire).
-- Covered subset: videos polled at least once since the first video_music capture (2026-06-25 21:04),
-- because the credit is read from the /next payload on every stats poll and only written when present.
WITH mus AS (
  SELECT DISTINCT video_id FROM music_tracks
  WHERE coalesce(artist,'') <> '' AND NOT regexp_matches(artist, '^[0-9]{4}$')
), cov AS (SELECT * FROM videos WHERE last_polled_at >= TIMESTAMP '2026-06-25 21:04')
SELECT c.title, count(*) AS covered, count(*) FILTER (WHERE cov.is_short) AS covered_shorts,
       count(m.video_id) AS with_music, round(100.0 * count(m.video_id) / count(*), 2) AS pct
FROM cov JOIN channels c ON c.id = cov.channel_id LEFT JOIN mus m ON m.video_id = cov.id
GROUP BY 1 ORDER BY with_music DESC, covered DESC;
