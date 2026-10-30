-- method: Thumbnail-Karte aus analysis_network (scope thumbnails): Lage x/y aus dem gespeicherten Layout (PCA der Bildmerkmale, 2000 × 2000), Farbe = auffälligste Farbe des Thumbnails (meta.color, die Farbfläche mit dem größten Produkt aus Anteil und Sättigung); nur Thumbnails der 39 Kanäle, Shorts eingeschlossen. Farbnamen nach Farbton in sechs 60°-Bereichen: rot = 330° bis 30°, gelb, grün, türkis, blau, violett; Sättigung unter 25 % = grau. „Häufigste Farbe“ eines Kanals = der häufigste der sechs Farbbereiche (grau zählt nicht), Kanäle ab 30 Thumbnails; bei Gleichstand zweier Farben zählt der Kanal für keine (top_tie). Für die Karte sind die Farben auf 4 Bit je Kanal gerundet.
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
CREATE TEMP MACRO _bucket(r, g, b) AS
  CASE WHEN _sat(r, g, b) < 0.25 OR _hue(r, g, b) IS NULL THEN 'grau'
       ELSE ['rot', 'gelb', 'grün', 'türkis', 'blau', 'violett'][(floor(((_hue(r, g, b) + 30) % 360) / 60))::INTEGER + 1] END;
CREATE TEMP TABLE _c AS
SELECT *, _bucket(r8 / 255.0, g8 / 255.0, b8 / 255.0) AS bucket,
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
-- @list channel_keys
SELECT key FROM ch ORDER BY idx;
-- @matrix points
SELECT round(c.x)::INTEGER, round(c.y)::INTEGER, p.pi, c.idx
FROM _c c JOIN _pal p USING (q) ORDER BY c.video_id;
-- @rows buckets
SELECT bucket, count(*) AS thumbnails, count(*) / (SELECT count(*) FROM _c) AS share FROM _c GROUP BY 1 ORDER BY 2 DESC, 1;
-- @rows
WITH b AS (SELECT key, bucket, count(*) AS n FROM _c GROUP BY 1, 2),
t AS (SELECT key, count(*) AS thumbnails, avg((bucket = 'rot')::INT) AS red_share FROM _c GROUP BY 1)
SELECT t.key AS ch, t.thumbnails, t.red_share,
       -- tie between two colours: alphabetical (blau, gelb, grün, rot, türkis, violett)
       (SELECT first(bucket ORDER BY n DESC, bucket) FROM b WHERE b.key = t.key AND bucket <> 'grau') AS top_colour,
       -- true when another colour is exactly as frequent (then the channel does not count for any colour)
       (SELECT count(*) FROM b WHERE b.key = t.key AND bucket <> 'grau'
          AND n = (SELECT max(n) FROM b b2 WHERE b2.key = t.key AND b2.bucket <> 'grau')) > 1 AS top_tie
FROM t ORDER BY t.red_share DESC, ch;
-- @values
WITH b AS (SELECT key, bucket, count(*) AS n FROM _c WHERE bucket <> 'grau' GROUP BY 1, 2),
-- red counts as a channel's most frequent colour only if it is strictly ahead of every other colour (no tie)
top AS (SELECT key, max(n) FILTER (WHERE bucket = 'rot') AS red_n, max(n) FILTER (WHERE bucket <> 'rot') AS other_n FROM b GROUP BY 1),
t AS (SELECT key, count(*) AS thumbnails FROM _c GROUP BY 1)
SELECT (SELECT avg((bucket = 'rot')::INT) FROM _c) AS red_share,
       (SELECT count(*) FROM top JOIN t USING (key) WHERE t.thumbnails >= 30 AND top.red_n > coalesce(top.other_n, 0)) AS channels_red_top,
       (SELECT count(*) FROM t WHERE thumbnails >= 30) AS channels_min30,
       (SELECT count(*) FROM _c) AS n,
       2000 AS layout_size,
       (SELECT berlin(generated_at)::DATE FROM analysis_network WHERE scope = 'thumbnails') AS generated;
