-- Music credits: music_tracks rows with a non-empty artist. Rows with empty artist are YouTube
-- person/concept tags (e.g. 'Jan-Keno Janssen'), one row with artist '2015' is a game (Sage Solitaire).
-- Covered subset: videos polled at least once since the first video_music capture (2026-06-25 21:04),
-- because the credit is read from the /next payload on every stats poll and only written when present.
SELECT m.title, m.artist, count(DISTINCT m.video_id) AS videos, count(DISTINCT v.channel_id) AS channels,
       string_agg(DISTINCT c.title, ' / ') AS channel_titles
FROM music_tracks m JOIN videos v ON v.id = m.video_id JOIN channels c ON c.id = v.channel_id
WHERE coalesce(m.artist,'') <> ''
GROUP BY 1, 2 HAVING count(DISTINCT v.channel_id) >= 2 ORDER BY channels DESC, videos DESC;
-- totals
SELECT count(DISTINCT lower(title) || '|' || lower(artist)) AS distinct_tracks, count(DISTINCT lower(artist)) AS distinct_artists,
       count(DISTINCT video_id) AS videos
FROM music_tracks WHERE coalesce(artist,'') <> '' AND NOT regexp_matches(artist, '^[0-9]{4}$');
-- videos per channel for 'Friendships'
SELECT c.title, count(*) AS videos, min(v.published_at) AS first, max(v.published_at) AS last, bool_and(v.is_short) AS all_shorts
FROM music_tracks m JOIN videos v ON v.id = m.video_id JOIN channels c ON c.id = v.channel_id
WHERE m.title = 'Friendships' AND m.artist = 'Pascal Letoublon' GROUP BY 1 ORDER BY 2 DESC;
