-- Checks farbe: n of the thumbnail map, red share, "20 von 34 Kanälen", room "7 von 14", and what "rot" contains (skin/orange, dark browns).

-- quiet: map nodes of the thumbnails network, 39 visible channels only, colour as hue/saturation/value
CREATE OR REPLACE TEMP TABLE m AS
WITH nodes AS (
  SELECT unnest(from_json(json_extract(data, '$.nodes'),
         '[{"x":"INTEGER","y":"INTEGER","id":"VARCHAR","meta":{"color":"VARCHAR","faces":"INTEGER","channelId":"VARCHAR","brightness":"DOUBLE"}}]')) AS n
  FROM analysis_network WHERE scope = 'thumbnails'
), flat AS (
  SELECT n.id AS video_id, n.x, n.y, lower(n.meta.color) AS hex, n.meta.faces AS faces,
         n.meta.channelId AS channel_id, n.meta.brightness AS brightness
  FROM nodes
), rgb AS (
  SELECT f.*, c.key,
    ((instr('0123456789abcdef', substr(hex,2,1))-1)*16 + instr('0123456789abcdef', substr(hex,3,1))-1)/255.0 AS r,
    ((instr('0123456789abcdef', substr(hex,4,1))-1)*16 + instr('0123456789abcdef', substr(hex,5,1))-1)/255.0 AS g,
    ((instr('0123456789abcdef', substr(hex,6,1))-1)*16 + instr('0123456789abcdef', substr(hex,7,1))-1)/255.0 AS b
  FROM flat f JOIN vch c ON c.channel_id = f.channel_id
  WHERE hex IS NOT NULL AND length(hex) = 7
), hsv AS (
  SELECT *, greatest(r,g,b) AS mx, least(r,g,b) AS mn FROM rgb
)
SELECT *, mx AS v,
  CASE WHEN mx = 0 THEN 0 ELSE (mx-mn)/mx END AS s_hsv,
  CASE WHEN mx = mn THEN NULL
       WHEN mx = r THEN ((60 * (g-b)/(mx-mn)) + 360) % 360
       WHEN mx = g THEN 60 * (b-r)/(mx-mn) + 120
       ELSE 60 * (r-g)/(mx-mn) + 240 END AS hue
FROM hsv;

-- 1. n on the map (39 channels) and total nodes in the stored map (47 channels)
SELECT count(*) AS n_map_39, count(DISTINCT video_id) AS videos,
       (SELECT json_array_length(json_extract(data, '$.nodes')) FROM analysis_network WHERE scope = 'thumbnails') AS nodes_all47
FROM m;
-- nodes without a colour
SELECT count(*) AS nodes_39_total FROM (
  SELECT unnest(from_json(json_extract(data, '$.nodes'), '[{"id":"VARCHAR","meta":{"color":"VARCHAR","channelId":"VARCHAR"}}]')) AS n
  FROM analysis_network WHERE scope = 'thumbnails') q JOIN vch c ON c.channel_id = q.n.meta.channelId;

-- quiet: buckets as the slide's method describes them (HSV saturation < 25 % = grau, red = 330..30 deg)
CREATE OR REPLACE TEMP TABLE mb AS
SELECT *, CASE WHEN s_hsv < 0.25 OR hue IS NULL THEN 'grau'
               WHEN hue >= 330 OR hue < 30 THEN 'rot'
               WHEN hue < 90 THEN 'gelb' WHEN hue < 150 THEN 'grün' WHEN hue < 210 THEN 'türkis'
               WHEN hue < 270 THEN 'blau' ELSE 'violett' END AS bucket
FROM m;

-- 2. bucket shares over all map thumbnails
SELECT bucket, count(*) AS n, round(count(*) / sum(count(*)) OVER (), 4) AS share FROM mb GROUP BY 1 ORDER BY 2 DESC;

-- 3a. per channel: thumbnails, top bucket, runner-up (ties and near-ties)
WITH per AS (SELECT key, bucket, count(*) AS n, sum(count(*)) OVER (PARTITION BY key) AS thumbs FROM mb WHERE bucket <> 'grau' GROUP BY 1, 2),
r AS (SELECT *, row_number() OVER (PARTITION BY key ORDER BY n DESC) AS rk FROM per)
SELECT a.key, (SELECT count(*) FROM mb WHERE mb.key = a.key) AS thumbs_all, a.bucket AS top, a.n, b.bucket AS second, b.n AS n2
FROM r a LEFT JOIN r b ON b.key = a.key AND b.rk = 2 WHERE a.rk = 1 ORDER BY a.n - coalesce(b.n,0) LIMIT 12;

-- 3. channels with >= 30 thumbnails and their most common non-grey bucket
WITH per AS (
  SELECT key, bucket, count(*) AS n, sum(count(*)) OVER (PARTITION BY key) AS thumbs
  FROM mb GROUP BY 1, 2
), nongrey AS (
  SELECT key, thumbs, arg_max(bucket, n) AS top_bucket, max(n) AS top_n
  FROM per WHERE bucket <> 'grau' GROUP BY 1, 2
)
SELECT count(*) FILTER (WHERE thumbs >= 30) AS channels_min30,
       count(*) FILTER (WHERE thumbs >= 30 AND top_bucket = 'rot') AS red_top,
       count(*) FILTER (WHERE thumbs >= 30 AND key <> 'fernbedient') AS channels_min30_no_fb
FROM nongrey;

-- 4. the room: 15 default creators (anwesend.json), FERNBEDIENT not counted, >= 30 thumbnails
WITH per AS (
  SELECT key, bucket, count(*) AS n, sum(count(*)) OVER (PARTITION BY key) AS thumbs FROM mb GROUP BY 1, 2
), top AS (
  SELECT key, thumbs, arg_max(bucket, n) AS top_bucket FROM per WHERE bucket <> 'grau' GROUP BY 1, 2
)
SELECT count(*) AS room_min30, count(*) FILTER (WHERE top_bucket = 'rot') AS room_red,
       string_agg(key || ':' || top_bucket, ', ' ORDER BY key) AS detail
FROM top
WHERE thumbs >= 30 AND key IN ('alex_kly','flotomation','haus_automation','jan_poertner','richard_polzer','simon42',
  'smart_home_more','smarterkram','smarthome_yourself','smartrev','smartzeug','spiel_und_zeug','t_flow','tristan','verdrahtet');

-- 5. what "rot" contains: true red (345..15 deg) vs orange/skin (15..30) vs pink (330..345), and dark (value < 0.35)
SELECT CASE WHEN hue >= 345 OR hue < 15 THEN 'rot 345-15'
            WHEN hue >= 15 AND hue < 30 THEN 'orange/haut 15-30'
            ELSE 'pink 330-345' END AS part,
       count(*) AS n,
       round(count(*) / sum(count(*)) OVER (), 3) AS share_of_rot,
       count(*) FILTER (WHERE v < 0.35) AS dark_v_lt_035,
       count(*) FILTER (WHERE faces > 0) AS with_face
FROM mb WHERE bucket = 'rot' GROUP BY 1 ORDER BY 2 DESC;

-- 6. strict red (345..15 deg, HSV saturation >= 0.4, value >= 0.35): share and channels where it is the top colour
WITH b2 AS (
  SELECT *, CASE WHEN s_hsv < 0.25 OR hue IS NULL THEN 'grau'
                 WHEN hue >= 345 OR hue < 15 THEN (CASE WHEN s_hsv >= 0.4 AND v >= 0.35 THEN 'rot' ELSE 'braun/dunkel' END)
                 WHEN hue < 45 THEN 'orange'
                 WHEN hue < 90 THEN 'gelb' WHEN hue < 150 THEN 'grün' WHEN hue < 210 THEN 'türkis'
                 WHEN hue < 270 THEN 'blau' WHEN hue < 330 THEN 'violett' ELSE 'pink' END AS bk
  FROM m
), per AS (SELECT key, bk, count(*) AS n, sum(count(*)) OVER (PARTITION BY key) AS thumbs FROM b2 GROUP BY 1, 2),
top AS (SELECT key, thumbs, arg_max(bk, n) AS top_b FROM per WHERE bk NOT IN ('grau','braun/dunkel') GROUP BY 1, 2)
SELECT (SELECT round(avg((bk = 'rot')::int), 4) FROM b2) AS strict_red_share,
       (SELECT round(avg((bk = 'orange')::int), 4) FROM b2) AS orange_share,
       count(*) FILTER (WHERE thumbs >= 30) AS ch_min30,
       count(*) FILTER (WHERE thumbs >= 30 AND top_b = 'rot') AS ch_strict_red_top,
       count(*) FILTER (WHERE thumbs >= 30 AND top_b = 'orange') AS ch_orange_top
FROM top;

-- 7. red share with and without a face on the thumbnail (skin tone check)
SELECT faces > 0 AS has_face, count(*) AS n, round(avg((bucket = 'rot')::int), 4) AS red_share,
       round(avg(((hue >= 15 AND hue < 30) AND bucket = 'rot')::int), 4) AS orange_skin_share
FROM mb GROUP BY 1 ORDER BY 1;

-- 8. "helle rechts": correlation of map x with brightness and with HSV value
SELECT round(corr(x, brightness), 2) AS corr_x_brightness, round(corr(y, brightness), 2) AS corr_y_brightness,
       round(corr(x, v), 2) AS corr_x_value FROM m;

-- 9. sensitivity: twelve 30-degree hue names (rot = 345..15, orange = 15..45, …), same grey rule; channels >= 30 thumbnails
WITH b12 AS (
  SELECT key, CASE WHEN s_hsv < 0.25 OR hue IS NULL THEN 'grau'
                   ELSE ['rot','orange','gelb','gelbgrün','grün','grün2','türkis','himmelblau','blau','violett','magenta','pink'][
                        (floor(((hue + 15) % 360) / 30))::int + 1] END AS bk
  FROM m
), per AS (SELECT key, bk, count(*) AS n, sum(count(*)) OVER (PARTITION BY key) AS thumbs FROM b12 GROUP BY 1, 2),
top AS (SELECT key, thumbs, arg_max(bk, n) AS top_b FROM per WHERE bk <> 'grau' GROUP BY 1, 2)
SELECT top_b, count(*) FILTER (WHERE thumbs >= 30) AS channels_min30 FROM top GROUP BY 1 ORDER BY 2 DESC;
SELECT bk, count(*) AS n, round(count(*) / sum(count(*)) OVER (), 4) AS share
FROM (SELECT CASE WHEN s_hsv < 0.25 OR hue IS NULL THEN 'grau'
                  ELSE ['rot','orange','gelb','gelbgrün','grün','grün2','türkis','himmelblau','blau','violett','magenta','pink'][
                       (floor(((hue + 15) % 360) / 30))::int + 1] END AS bk FROM m) GROUP BY 1 ORDER BY 2 DESC LIMIT 5;
-- 10. dark share inside "rot" (HSV value < 0.35: brown, maroon, near-black)
SELECT count(*) AS rot, count(*) FILTER (WHERE v < 0.35) AS dark, round(avg((v < 0.35)::int), 3) AS dark_share FROM mb WHERE bucket = 'rot';
