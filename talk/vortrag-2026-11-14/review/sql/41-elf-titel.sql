-- Checks kapitel-thumbnails (title/thumbnail totals) and elf-titel (simon42's baby video, 11 titles), 39 visible channels.

-- 1. totals for the chapter slide: title rows, distinct title texts per video, thumbnails, videos, first sighting
SELECT count(*) AS title_rows,
       count(DISTINCT (t.video_id, t.title)) AS distinct_video_title,
       count(DISTINCT t.video_id) AS videos_with_titles,
       min(t.first_seen_at) AS first_seen_utc
FROM video_titles t JOIN vv ON vv.id = t.video_id;
SELECT count(*) AS thumb_rows, count(DISTINCT th.video_id) AS videos_with_thumbs,
       count(DISTINCT (th.video_id, th.phash)) AS distinct_video_phash,
       min(th.first_seen_at) AS first_seen_utc
FROM thumbnails th JOIN vv ON vv.id = th.video_id;
SELECT count(*) AS videos_visible FROM vv;
-- hidden channels would add these
SELECT count(*) AS title_rows_all47, (SELECT count(*) FROM thumbnails) AS thumb_rows_all47 FROM video_titles;

-- 2. the video: canonical title, publication time in Berlin, poll tier
SELECT id, key, title, published_at AS pub_utc, pub_berlin, poll_tier, last_polled_at, is_short, was_livestream
FROM vv WHERE id = 'nzUDV-gLJQo';

-- 3. every title row of the video, Berlin dates, exact bytes to spot look-alike duplicates
SELECT id, title, length(title) AS len, md5(title) AS md5, is_canonical,
       (first_seen_at::timestamptz AT TIME ZONE 'Europe/Berlin') AS first_berlin,
       (last_seen_at::timestamptz AT TIME ZONE 'Europe/Berlin') AS last_berlin,
       observation_n
FROM video_titles WHERE video_id = 'nzUDV-gLJQo' ORDER BY first_seen_at, id;
SELECT count(*) AS title_rows, count(DISTINCT title) AS distinct_texts,
       count(DISTINCT nfc_normalize(title)) AS distinct_nfc,
       count(DISTINCT nfc_normalize(title)) FILTER (WHERE title <> 'Our nursery might be too smart 😅') AS distinct_nfc_german
FROM video_titles WHERE video_id = 'nzUDV-gLJQo';

-- 4. the duplicate text: NFC vs NFD (decomposed umlaut) check
SELECT id, title, length(title) AS len, nfc_normalize(title) = title AS is_nfc, nfc_normalize(title) AS nfc_text
FROM video_titles WHERE video_id = 'nzUDV-gLJQo' AND title LIKE 'Was kann man%';

-- 5. variants (title x thumbnail pairs) of the video
SELECT vr.title_id, vr.thumbnail_id, vr.custom_slot,
       (vr.first_seen_at::timestamptz AT TIME ZONE 'Europe/Berlin') AS first_berlin,
       (vr.last_seen_at::timestamptz AT TIME ZONE 'Europe/Berlin') AS last_berlin, vr.observation_n
FROM video_variants vr WHERE vr.video_id = 'nzUDV-gLJQo' ORDER BY vr.first_seen_at;

-- 6. is 11 the most title rows of any video? top 8 by rows and by distinct text
SELECT vv.key, t.video_id, count(*) AS rows, count(DISTINCT t.title) AS distinct_texts
FROM video_titles t JOIN vv ON vv.id = t.video_id
GROUP BY ALL ORDER BY rows DESC, distinct_texts DESC LIMIT 8;

-- 7. English title seen once in the very first poll: one-off translation artefact? Rows first seen in the first
--    15 minutes of tracking (25.05. 20:09-20:25 UTC), seen once, by English-looking text
SELECT count(*) AS first_poll_rows,
       count(*) FILTER (WHERE t.observation_n = 1) AS first_poll_seen_once,
       count(*) FILTER (WHERE t.observation_n = 1
                         AND regexp_matches(t.title, '\b(the|my|our|your|might|with|how|why|what|is|too|and|for)\b', 'i')
                         AND NOT regexp_matches(t.title, '[äöüßÄÖÜ]')) AS first_poll_once_english_like
FROM video_titles t JOIN vv ON vv.id = t.video_id
WHERE t.first_seen_at < TIMESTAMP '2026-05-25 20:25:00';
SELECT vv.key, t.title, t.observation_n
FROM video_titles t JOIN vv ON vv.id = t.video_id
WHERE t.first_seen_at < TIMESTAMP '2026-05-25 20:25:00' AND t.observation_n = 1
ORDER BY vv.key LIMIT 15;

-- 8. how many title rows across the 39 channels are NFD duplicates of another row of the same video
SELECT count(*) AS rows_total,
       count(*) - count(DISTINCT (t.video_id, nfc_normalize(t.title))) AS nfd_duplicate_rows
FROM video_titles t JOIN vv ON vv.id = t.video_id;

-- 9. corrected count per video: NFC-merged, without the one-off English rows of the first poll; top 6
WITH t AS (
  SELECT t.video_id, vv.key, nfc_normalize(t.title) AS title_nfc
  FROM video_titles t JOIN vv ON vv.id = t.video_id
  WHERE NOT (t.first_seen_at < TIMESTAMP '2026-05-25 20:25:00' AND t.observation_n = 1
             AND regexp_matches(t.title, '\b(the|my|our|your|might|with|how|why|what|is|too|and|for)\b', 'i')
             AND NOT regexp_matches(t.title, '[äöüßÄÖÜ]'))
)
SELECT key, video_id, count(DISTINCT title_nfc) AS titles_corrected FROM t GROUP BY ALL ORDER BY 3 DESC LIMIT 6;

-- 10. chapter-slide total without NFD duplicates and without first-poll one-off English rows
SELECT count(DISTINCT (t.video_id, nfc_normalize(t.title))) FILTER (
         WHERE NOT (t.first_seen_at < TIMESTAMP '2026-05-25 20:25:00' AND t.observation_n = 1
                    AND regexp_matches(t.title, '\b(the|my|our|your|might|with|how|why|what|is|too|and|for)\b', 'i')
                    AND NOT regexp_matches(t.title, '[äöüßÄÖÜ]'))) AS titles_corrected
FROM video_titles t JOIN vv ON vv.id = t.video_id;

-- 11. "25.920-mal gesehen" is observation_n, not views: the video's last view count (cool tier, check last poll)
SELECT l.views, l.observed_at, vv.poll_tier, vv.last_polled_at FROM vv JOIN vlast l ON l.video_id = vv.id WHERE vv.id = 'nzUDV-gLJQo';
