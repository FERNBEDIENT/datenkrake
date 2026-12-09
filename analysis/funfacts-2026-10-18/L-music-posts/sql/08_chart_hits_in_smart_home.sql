-- Music credits: music_tracks rows with a non-empty artist. Rows with empty artist are YouTube
-- person/concept tags (e.g. 'Jan-Keno Janssen'), one row with artist '2015' is a game (Sage Solitaire).
-- Covered subset: videos polled at least once since the first video_music capture (2026-06-25 21:04),
-- because the credit is read from the /next payload on every stats poll and only written when present.
SELECT m.artist, m.title AS track, c.title AS channel, v.id AS video_id, v.title AS video_title, v.is_short, v.published_at
FROM music_tracks m JOIN videos v ON v.id = m.video_id JOIN channels c ON c.id = v.channel_id
WHERE m.artist IN ('Mariah Carey', 'Oimara', 'Daft Punk', 'Wolfgang Amadeus Mozart', 'Loreen', 'Sia', 'Fort Minor')
   OR m.artist LIKE 'John Carpenter%'
ORDER BY m.artist, v.published_at;
