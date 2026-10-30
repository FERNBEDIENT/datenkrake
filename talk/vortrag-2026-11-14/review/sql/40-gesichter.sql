-- Checks gesichter: share of long-video thumbnails with a detected face per channel (T-Flow 98 %, Jan Pörtner 13 %), the 63 % line, n = 8.375.

-- quiet: one feature row per video, long videos of the 39 channels
CREATE OR REPLACE TEMP TABLE f AS
SELECT vv.id, vv.key, vv.is_short, tf.source_phash,
       try_cast(json_extract(tf.data, '$.faces') AS INTEGER) AS faces,
       try_cast(json_extract(tf.data, '$.biggestFaceFrac') AS DOUBLE) AS face_frac,
       tf.generated_at
FROM vv JOIN thumbnail_features tf ON tf.video_id = vv.id;

-- 1. coverage: long videos of the 39 channels with and without feature rows
SELECT count(*) FILTER (WHERE NOT vv.is_short) AS long_videos,
       count(f.id) FILTER (WHERE NOT vv.is_short) AS long_with_features,
       count(f.id) FILTER (WHERE NOT vv.is_short AND f.faces IS NULL) AS long_faces_null,
       count(*) FILTER (WHERE vv.is_short) AS shorts, count(f.id) FILTER (WHERE vv.is_short) AS shorts_with_features
FROM vv LEFT JOIN f ON f.id = vv.id;

-- 2. does the feature row describe the current thumbnail? (phash of the most recently seen thumbnail)
WITH cur AS (SELECT video_id, arg_max(phash, last_seen_at) AS phash FROM thumbnails GROUP BY 1)
SELECT count(*) AS long_with_features, count(*) FILTER (WHERE cur.phash = f.source_phash) AS matches_current,
       min(f.generated_at) AS oldest_features, max(f.generated_at) AS newest_features
FROM f LEFT JOIN cur ON cur.video_id = f.id WHERE NOT f.is_short;

-- 3. per channel, long videos, faces > 0; channels with >= 30 thumbnails; FERNBEDIENT shown separately
SELECT key, count(*) AS thumbnails, round(avg((faces > 0)::int), 4) AS face_share
FROM f WHERE NOT is_short AND faces IS NOT NULL GROUP BY 1 HAVING count(*) >= 30 ORDER BY 3 DESC;

-- 4. n (sum over channels >= 30, without FERNBEDIENT) and the reference line over all long videos
WITH per AS (SELECT key, count(*) AS t FROM f WHERE NOT is_short AND faces IS NOT NULL GROUP BY 1)
SELECT (SELECT sum(t) FROM per WHERE t >= 30 AND key <> 'fernbedient') AS n_min30,
       (SELECT round(avg((faces > 0)::int), 4) FROM f WHERE NOT is_short AND faces IS NOT NULL) AS share_all_long,
       (SELECT round(avg((faces > 0)::int), 4) FROM f WHERE NOT is_short AND faces IS NOT NULL
          AND key IN (SELECT key FROM per WHERE t >= 30 AND key <> 'fernbedient')) AS share_long_min30,
       (SELECT round(avg((faces > 0)::int), 4) FROM f WHERE faces IS NOT NULL) AS share_all_incl_shorts;

-- 5. the room: highest and lowest of the 15 default creators
SELECT key, count(*) AS thumbnails, round(avg((faces > 0)::int), 4) AS face_share
FROM f WHERE NOT is_short AND faces IS NOT NULL
  AND key IN ('alex_kly','flotomation','haus_automation','jan_poertner','richard_polzer','simon42','smart_home_more',
              'smarterkram','smarthome_yourself','smartrev','smartzeug','spiel_und_zeug','t_flow','tristan','verdrahtet')
GROUP BY 1 ORDER BY 3 DESC;

-- 6. are tiny faces counted? share of face thumbnails where the biggest face covers < 2 % of the image
SELECT count(*) FILTER (WHERE faces > 0) AS with_face,
       count(*) FILTER (WHERE faces > 0 AND face_frac < 0.02) AS tiny_face
FROM f WHERE NOT is_short;
