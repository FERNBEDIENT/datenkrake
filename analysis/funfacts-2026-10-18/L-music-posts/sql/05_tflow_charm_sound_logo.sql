-- Music credits: music_tracks rows with a non-empty artist. Rows with empty artist are YouTube
-- person/concept tags (e.g. 'Jan-Keno Janssen'), one row with artist '2015' is a game (Sage Solitaire).
-- Covered subset: videos polled at least once since the first video_music capture (2026-06-25 21:04),
-- because the credit is read from the /next payload on every stats poll and only written when present.
-- Most credited track overall
SELECT m.title, m.artist, count(DISTINCT m.video_id) AS videos, count(DISTINCT v.channel_id) AS channels
FROM music_tracks m JOIN videos v ON v.id = m.video_id
WHERE coalesce(m.artist,'') <> '' GROUP BY 1, 2 ORDER BY videos DESC LIMIT 5;
-- share of all credited videos
SELECT count(DISTINCT video_id) FILTER (WHERE title = 'Charm' AND artist = 'Anno Domini Beats') AS charm_videos,
       count(DISTINCT video_id) AS all_music_videos
FROM music_tracks WHERE coalesce(artist,'') <> '' AND NOT regexp_matches(artist, '^[0-9]{4}$');
-- T-Flow Smart Home long-form videos in the covered subset: how many carry 'Charm'
SELECT count(*) AS covered_long, count(*) FILTER (WHERE EXISTS (
         SELECT 1 FROM music_tracks m WHERE m.video_id = v.id AND m.title = 'Charm')) AS with_charm,
       min(published_at) AS first_published, max(published_at) AS last_published,
       count(*) FILTER (WHERE is_short) AS shorts_should_be_0
FROM videos v
WHERE v.channel_id = (SELECT id FROM channels WHERE title = 'T-Flow Smart Home')
  AND NOT v.is_short AND v.last_polled_at >= TIMESTAMP '2026-06-25 21:04';
-- T-Flow shorts in the covered subset with Charm (second angle: it is the long-form intro, not a Shorts sound)
SELECT count(*) AS covered_shorts, count(*) FILTER (WHERE EXISTS (
         SELECT 1 FROM music_tracks m WHERE m.video_id = v.id AND m.title = 'Charm')) AS with_charm
FROM videos v
WHERE v.channel_id = (SELECT id FROM channels WHERE title = 'T-Flow Smart Home')
  AND v.is_short AND v.last_polled_at >= TIMESTAMP '2026-06-25 21:04';
