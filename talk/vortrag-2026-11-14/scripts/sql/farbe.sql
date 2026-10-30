-- method: Thumbnail-Karte aus analysis_network (scope thumbnails): Lage x/y aus dem gespeicherten Layout (PCA der Bildmerkmale, 2000 × 2000), Farbe = auffälligste Farbe des Thumbnails (meta.color, die Farbfläche mit dem größten Produkt aus Anteil und Sättigung); nur Thumbnails der 39 Kanäle, Shorts eingeschlossen. Feine Farbnamen (bucket_fine): Helligkeit unter 25 % = dunkel, Sättigung unter 25 % = grau; sonst nach Farbton: rot 345° bis 15° (nur kräftig: Sättigung ab 50 %, Helligkeit ab 40 %, sonst braun), orange 15° bis 45° (nur kräftig: Sättigung und Helligkeit ab 60 %, sonst braun, das fängt Haut- und Holztöne), gelb bis 70°, grün bis 170°, türkis bis 200°, blau bis 260°, violett bis 300°, pink bis 345°. Warm (warm_*, die frühere „rot“-Zahl) = Farbton 330° bis 30° mit Sättigung ab 25 %, also Rot, Orange, Braun und Haut zusammen. „Häufigste Farbe“ eines Kanals = der häufigste Farbname ohne grau und dunkel, Kanäle ab 30 Thumbnails; bei Gleichstand zweier Farben zählt der Kanal für keine (top_tie, top_fine_tie). Für die Karte sind die Farben auf 4 Bit je Kanal gerundet; points = [x, y, Index in palette, Index in channel_keys, warm 0/1], warm aus der echten Farbe nach derselben Regel wie warm_share.
CREATE TEMP TABLE _tn AS
SELECT n.id AS video_id, n.x, n.y, n.meta.color AS color, n.meta.channelId AS channel_id
FROM (SELECT unnest(from_json(data->'nodes', '[{"id":"VARCHAR","x":"DOUBLE","y":"DOUBLE","meta":{"color":"VARCHAR","channelId":"VARCHAR"}}]')) AS n
      FROM analysis_network WHERE scope = 'thumbnails');
CREATE TEMP TABLE _rgb AS
SELECT t.video_id, ch.key, ch.idx, t.x, t.y, t.color,
       ('0x' || substr(t.color, 2, 2))::INTEGER AS r8, ('0x' || substr(t.color, 4, 2))::INTEGER AS g8, ('0x' || substr(t.color, 6, 2))::INTEGER AS b8
FROM _tn t JOIN ch ON ch.channel_id = t.channel_id
WHERE t.color SIMILAR TO '#[0-9a-fA-F]{6}';
CREATE TEMP MACRO _hue(r, g, b) AS
  CASE WHEN greatest(r, g, b) = least(r, g, b) THEN NULL
       WHEN greatest(r, g, b) = r THEN (60 * ((g - b) / (greatest(r, g, b) - least(r, g, b))) + 360) % 360
       WHEN greatest(r, g, b) = g THEN 60 * ((b - r) / (greatest(r, g, b) - least(r, g, b))) + 120
       ELSE 60 * ((r - g) / (greatest(r, g, b) - least(r, g, b))) + 240 END;
CREATE TEMP MACRO _sat(r, g, b) AS CASE WHEN greatest(r, g, b) = 0 THEN 0 ELSE (greatest(r, g, b) - least(r, g, b)) / greatest(r, g, b) END;
-- the six 60° ranges of the first version; "rot" there means warm (330° to 30°)
CREATE TEMP MACRO _bucket(r, g, b) AS
  CASE WHEN _sat(r, g, b) < 0.25 OR _hue(r, g, b) IS NULL THEN 'grau'
       ELSE ['rot', 'gelb', 'grün', 'türkis', 'blau', 'violett'][(floor(((_hue(r, g, b) + 30) % 360) / 60))::INTEGER + 1] END;
CREATE TEMP MACRO _fine(r, g, b) AS
  CASE WHEN greatest(r, g, b) < 0.25 THEN 'dunkel'
       WHEN _sat(r, g, b) < 0.25 OR _hue(r, g, b) IS NULL THEN 'grau'
       WHEN _hue(r, g, b) >= 345 OR _hue(r, g, b) < 15 THEN
            CASE WHEN _sat(r, g, b) >= 0.5 AND greatest(r, g, b) >= 0.4 THEN 'rot' ELSE 'braun' END
       WHEN _hue(r, g, b) < 45 THEN
            CASE WHEN _sat(r, g, b) >= 0.6 AND greatest(r, g, b) >= 0.6 THEN 'orange' ELSE 'braun' END
       WHEN _hue(r, g, b) < 70 THEN 'gelb'
       WHEN _hue(r, g, b) < 170 THEN 'grün'
       WHEN _hue(r, g, b) < 200 THEN 'türkis'
       WHEN _hue(r, g, b) < 260 THEN 'blau'
       WHEN _hue(r, g, b) < 300 THEN 'violett'
       ELSE 'pink' END;
CREATE TEMP TABLE _c AS
SELECT *, _bucket(r8 / 255.0, g8 / 255.0, b8 / 255.0) AS bucket, _fine(r8 / 255.0, g8 / 255.0, b8 / 255.0) AS fine,
       '#' || lpad(lower(hex(round(r8 / 17.0)::INTEGER * 17)), 2, '0')
           || lpad(lower(hex(round(g8 / 17.0)::INTEGER * 17)), 2, '0')
           || lpad(lower(hex(round(b8 / 17.0)::INTEGER * 17)), 2, '0') AS q
FROM _rgb;
CREATE TEMP TABLE _pal AS
SELECT q, (row_number() OVER (ORDER BY count(*) DESC, q) - 1)::INTEGER AS pi, count(*) AS n FROM _c GROUP BY q;
-- @list palette
SELECT q FROM _pal ORDER BY pi;
-- @list palette_bucket
SELECT _bucket(('0x' || substr(q, 2, 2))::INTEGER / 255.0, ('0x' || substr(q, 4, 2))::INTEGER / 255.0, ('0x' || substr(q, 6, 2))::INTEGER / 255.0)
FROM _pal ORDER BY pi;
-- @list palette_bucket_fine
SELECT _fine(('0x' || substr(q, 2, 2))::INTEGER / 255.0, ('0x' || substr(q, 4, 2))::INTEGER / 255.0, ('0x' || substr(q, 6, 2))::INTEGER / 255.0)
FROM _pal ORDER BY pi;
-- @list channel_keys
SELECT key FROM ch ORDER BY idx;
-- @matrix points
-- [x, y, palette index, channel index, warm 0/1]; warm is computed from the real colour (meta.color, not the
-- 4-bit palette) with the same rule as warm_share, so the warm points are exactly warm_share of all points
SELECT round(c.x)::INTEGER, round(c.y)::INTEGER, p.pi, c.idx, (c.bucket = 'rot')::INTEGER
FROM _c c JOIN _pal p USING (q) ORDER BY c.video_id;
-- @rows buckets
-- the six 60° ranges (first version, "rot" = warm)
SELECT bucket, count(*) AS thumbnails, count(*) / (SELECT count(*) FROM _c) AS share FROM _c GROUP BY 1 ORDER BY 2 DESC, 1;
-- @rows buckets_fine
SELECT fine AS bucket, count(*) AS thumbnails, count(*) / (SELECT count(*) FROM _c) AS share FROM _c GROUP BY 1 ORDER BY 2 DESC, 1;
-- @rows
-- red_share = kräftiges Rot (fine), warm_share = 330° to 30° (the earlier red_share);
-- top_colour/top_tie = six ranges as before, top_colour_fine/top_fine_tie = fine names without grau and dunkel
WITH b AS (SELECT key, bucket, count(*) AS n FROM _c WHERE bucket <> 'grau' GROUP BY 1, 2),
f AS (SELECT key, fine, count(*) AS n FROM _c WHERE fine NOT IN ('grau', 'dunkel') GROUP BY 1, 2),
t AS (SELECT key, count(*) AS thumbnails, avg((fine = 'rot')::INT) AS red_share, avg((bucket = 'rot')::INT) AS warm_share FROM _c GROUP BY 1)
SELECT t.key AS ch, t.thumbnails, t.red_share, t.warm_share,
       -- tie between two colours: alphabetical; the tie flag says the channel counts for no colour
       (SELECT first(bucket ORDER BY n DESC, bucket) FROM b WHERE b.key = t.key) AS top_colour,
       (SELECT count(*) FROM b WHERE b.key = t.key AND n = (SELECT max(n) FROM b b2 WHERE b2.key = t.key)) > 1 AS top_tie,
       (SELECT first(fine ORDER BY n DESC, fine) FROM f WHERE f.key = t.key) AS top_colour_fine,
       (SELECT count(*) FROM f WHERE f.key = t.key AND n = (SELECT max(n) FROM f f2 WHERE f2.key = t.key)) > 1 AS top_fine_tie
FROM t ORDER BY t.warm_share DESC, ch;
-- @rows channels_top_fine
-- per fine colour: channels (from 30 thumbnails) where it is clearly the most frequent, and where it is tied for first
WITH f AS (SELECT key, fine, count(*) AS n FROM _c WHERE fine NOT IN ('grau', 'dunkel') GROUP BY 1, 2),
t AS (SELECT key, count(*) AS thumbnails FROM _c GROUP BY 1),
m AS (SELECT key, max(n) AS mx, count(*) FILTER (WHERE n = max_n) AS k FROM (SELECT *, max(n) OVER (PARTITION BY key) AS max_n FROM f) GROUP BY 1)
SELECT f.fine AS bucket,
       count(*) FILTER (WHERE m.k = 1) AS channels_clear,
       count(*) FILTER (WHERE m.k > 1) AS channels_tied
FROM f JOIN m ON m.key = f.key AND f.n = m.mx JOIN t ON t.key = f.key
WHERE t.thumbnails >= 30 GROUP BY 1 ORDER BY channels_clear DESC, channels_tied DESC, bucket;
-- @values
WITH b AS (SELECT key, bucket, count(*) AS n FROM _c WHERE bucket <> 'grau' GROUP BY 1, 2),
-- a colour counts as a channel's most frequent only if it is strictly ahead of every other colour (no tie)
wt AS (SELECT key, max(n) FILTER (WHERE bucket = 'rot') AS w_n, max(n) FILTER (WHERE bucket <> 'rot') AS other_n FROM b GROUP BY 1),
f AS (SELECT key, fine, count(*) AS n FROM _c WHERE fine NOT IN ('grau', 'dunkel') GROUP BY 1, 2),
rt AS (SELECT key, max(n) FILTER (WHERE fine = 'rot') AS r_n, max(n) FILTER (WHERE fine <> 'rot') AS other_n FROM f GROUP BY 1),
t AS (SELECT key, count(*) AS thumbnails FROM _c GROUP BY 1)
SELECT (SELECT avg((fine = 'rot')::INT) FROM _c) AS red_share,
       (SELECT count(*) FROM rt JOIN t USING (key) WHERE t.thumbnails >= 30 AND rt.r_n > coalesce(rt.other_n, 0)) AS channels_red_top,
       (SELECT avg((bucket = 'rot')::INT) FROM _c) AS warm_share,
       (SELECT count(*) FROM wt JOIN t USING (key) WHERE t.thumbnails >= 30 AND wt.w_n > coalesce(wt.other_n, 0)) AS warm_channels_top,
       (SELECT count(*) FROM wt JOIN t USING (key) WHERE t.thumbnails >= 30 AND wt.w_n = wt.other_n) AS warm_channels_tied,
       (SELECT first(fine ORDER BY n DESC, fine) FROM (SELECT fine, count(*) AS n FROM _c GROUP BY 1)) AS scene_top_fine,
       (SELECT first(fine ORDER BY n DESC, fine) FROM (SELECT fine, count(*) AS n FROM _c WHERE fine NOT IN ('grau', 'dunkel') GROUP BY 1)) AS scene_top_fine_colour,
       (SELECT avg((fine = 'dunkel')::INT) FROM _c) AS dark_share,
       (SELECT avg((fine = 'braun')::INT) FROM _c) AS brown_share,
       (SELECT avg((fine = 'blau')::INT) FROM _c) AS blue_share,
       (SELECT avg((fine = 'orange')::INT) FROM _c) AS orange_share,
       (SELECT count(*) FROM t WHERE thumbnails >= 30) AS channels_min30,
       (SELECT count(*) FROM _c) AS n,
       2000 AS layout_size,
       (SELECT berlin(generated_at)::DATE FROM analysis_network WHERE scope = 'thumbnails') AS generated;
-- @values
-- the thresholds of this file as numbers, so slides do not read them out of the method sentence
SELECT 30 AS min_thumbnails, 330 AS warm_hue_from, 30 AS warm_hue_to, 0.25 AS warm_min_saturation,
       345 AS red_hue_from, 15 AS red_hue_to, 0.5 AS red_min_saturation, 0.4 AS red_min_brightness,
       0.25 AS dark_max_brightness, 0.25 AS grey_max_saturation,
       (SELECT avg((bucket = 'rot')::INT) FROM _c) AS warm_share_points_check;
