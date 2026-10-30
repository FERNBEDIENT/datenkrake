-- fernbedient: uploads (long/Shorts, Berlin days), views per video and total, Shorts share, A/B versions of the first long video, subs, poll state
-- 1. every FERNBEDIENT video with its last and max views, tier and last poll
SELECT v.id, v.is_short, v.was_livestream, v.pub_berlin, v.duration_s, v.poll_tier, v.last_polled_at,
       l.views AS views_last, l.views_max, l.observed_at AS last_obs, l.n_obs
FROM vv v LEFT JOIN vlast l ON l.video_id = v.id
WHERE v.key = 'fernbedient' ORDER BY v.pub_berlin;

-- 2. counts and sums (max views per video, as the method says)
SELECT count(*) FILTER (WHERE NOT is_short) AS long_videos,
       count(*) FILTER (WHERE is_short) AS shorts,
       list(DISTINCT pub_berlin::date ORDER BY pub_berlin::date) AS upload_days,
       sum(l.views_max) AS views_sum_max,
       sum(l.views) AS views_sum_last,
       round(sum(l.views_max) FILTER (WHERE is_short) / sum(l.views_max), 4) AS shorts_share
FROM vv v LEFT JOIN vlast l ON l.video_id = v.id WHERE v.key = 'fernbedient';

-- 3. Shorts with tiny view counts: is there a later poll at all? (stats rows over time)
SELECT s.video_id, min(s.observed_at) AS first_obs, max(s.observed_at) AS last_obs, count(*) AS n, max(s.views) AS vmax,
       count(*) FILTER (WHERE s.views = 0) AS zero_rows
FROM video_stats s JOIN vv v ON v.id = s.video_id
WHERE v.key = 'fernbedient' GROUP BY 1 ORDER BY vmax;

-- 4. title and thumbnail versions per FERNBEDIENT video (first long video = earliest non-Short)
SELECT v.id, v.is_short, v.pub_berlin::date AS day,
       (SELECT count(DISTINCT t.title) FROM video_titles t WHERE t.video_id = v.id) AS titles,
       (SELECT count(*) FROM video_titles t WHERE t.video_id = v.id) AS title_rows,
       (SELECT count(DISTINCT th.phash) FROM thumbnails th WHERE th.video_id = v.id) AS thumbs_distinct_phash,
       (SELECT count(*) FROM thumbnails th WHERE th.video_id = v.id) AS thumb_rows,
       (SELECT count(*) FROM video_variants vr WHERE vr.video_id = v.id) AS variant_rows
FROM vv v WHERE v.key = 'fernbedient' ORDER BY v.pub_berlin;

-- 5. the four titles of the first long video with their first/last sighting
SELECT t.title, t.first_seen_at, t.last_seen_at, t.observation_n
FROM video_titles t JOIN vv v ON v.id = t.video_id
WHERE v.key = 'fernbedient' AND NOT v.is_short
  AND v.pub_berlin = (SELECT min(pub_berlin) FROM vv WHERE key = 'fernbedient' AND NOT is_short)
ORDER BY t.first_seen_at;

-- 6. subs now (last poll, daily max on the last day), days since last upload at snapshot and at the talk
SELECT c.subs AS subs_last_poll, c.observed_at,
       (SELECT max(subscribers) FROM channel_stats s WHERE s.channel_id = c.channel_id
          AND (s.observed_at::timestamptz AT TIME ZONE 'Europe/Berlin')::date = DATE '2026-10-30') AS subs_daymax_30_10,
       DATE '2026-10-30' - (SELECT max(pub_berlin)::date FROM vv WHERE key = 'fernbedient') AS days_since_last_at_snapshot,
       DATE '2026-11-14' - (SELECT max(pub_berlin)::date FROM vv WHERE key = 'fernbedient') AS days_since_last_at_talk
FROM chlast c JOIN vch k ON k.channel_id = c.channel_id WHERE k.key = 'fernbedient';

-- 7. the three Shorts without any poll after 25.07.2026: when were their title and thumbnail last seen?
--    (a video that vanished from the channel stops showing up everywhere at once)
SELECT v.id, v.poll_tier, v.last_polled_at,
       (SELECT max(t.last_seen_at) FROM video_titles t WHERE t.video_id = v.id) AS title_last_seen,
       (SELECT max(th.last_seen_at) FROM thumbnails th WHERE th.video_id = v.id) AS thumb_last_seen,
       (SELECT max(d.last_seen_at) FROM video_descriptions d WHERE d.video_id = v.id) AS descr_last_seen,
       (SELECT c.last_fetched_at FROM comment_counts c WHERE c.video_id = v.id) AS comments_last_fetched
FROM vv v WHERE v.key = 'fernbedient' ORDER BY v.last_polled_at;
