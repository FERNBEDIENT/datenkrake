-- method: „Gastspiel“ in einer Titelversion, einer Beschreibung oder im Transkript (automatische Untertitel) der 39 Kanäle, ein Video zählt einmal; ein Treffer von 2021 ohne Bezug zum Event („halte das Gastspiel an“) ist ausgenommen. Kommentare zählen nicht (die Begriffs-Trends im Kiosk zählen sie mit). „Traktor“ im Transkript mit Handbewertung jedes Treffers (echt, verhörter „Aktor“, „Extraktor“, unklar); neue, unbewertete Treffer stehen in traktor_unlabelled. Hühner = „Hühner…“ (auch Hühnerstall, Hühnerklappe) in Titel, Beschreibung oder Transkript.
CREATE TEMP TABLE _hits AS
SELECT DISTINCT video_id, 'title' AS src FROM (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos)
  WHERE lower(title) LIKE '%gastspiel%'
UNION
SELECT DISTINCT video_id, 'description' FROM video_descriptions WHERE lower(description) LIKE '%gastspiel%'
UNION
SELECT DISTINCT video_id, 'transcript' FROM transcript_segments WHERE lower(text) LIKE '%gastspiel%';
CREATE TEMP TABLE _g AS
SELECT h.video_id, h.src, v.key, v.pub_local, v.title
FROM _hits h JOIN v ON v.id = h.video_id
WHERE NOT (v.key = 'smart_live' AND year(v.pub_local) = 2021);
-- @rows
SELECT key AS ch, count(DISTINCT video_id) AS videos,
       count(DISTINCT video_id) FILTER (WHERE src = 'title') AS in_title,
       count(DISTINCT video_id) FILTER (WHERE src = 'description') AS in_description,
       count(DISTINCT video_id) FILTER (WHERE src = 'transcript') AS spoken,
       min(pub_local)::DATE AS first_day, max(pub_local)::DATE AS last_day
FROM _g GROUP BY 1 ORDER BY videos DESC, ch;
-- @rows talks
-- Spiel und Zeug's uploads titled "Gastspiel 2025" and their distance to the event day (25.10.2025)
SELECT id AS video_id, title, pub_local AS published_local, date_diff('day', DATE '2025-10-25', pub_local::DATE) AS days_after_event
FROM v WHERE key = 'spiel_und_zeug' AND title ILIKE '%gastspiel 2025%' ORDER BY published_at, id;
-- @values quote
-- the podcast line about the Gastspiel (transcript text, a public video)
WITH hit AS (SELECT s.video_id, s.idx FROM transcript_segments s JOIN v ON v.id = s.video_id
             WHERE lower(s.text) LIKE '%neben der ifa so das größte%' ORDER BY v.published_at, s.video_id, s.idx LIMIT 1)
SELECT h.video_id, v.key AS ch, v.pub_local::DATE AS day, string_agg(s.text, ' ' ORDER BY s.idx) AS text
FROM hit h JOIN transcript_segments s ON s.video_id = h.video_id AND s.idx BETWEEN h.idx AND h.idx + 1
JOIN v ON v.id = h.video_id GROUP BY 1, 2, 3;
CREATE TEMP TABLE _tr AS
SELECT s.video_id, s.idx, v.key FROM transcript_segments s JOIN v ON v.id = s.video_id WHERE lower(s.text) LIKE '%traktor%';
CREATE TEMP TABLE _lab(video_id VARCHAR, idx BIGINT, label VARCHAR);
INSERT INTO _lab VALUES
 ('ro0-W9Nl6sk', 238, 'unklar'), ('hKTDudR4NYM', 214, 'unklar'), ('Q4_7KN8F1h4', 1060, 'aktor'),
 ('-rPKLQoFxlE', 2168, 'aktor'), ('8zwBDPyBuVI', 1142, 'unklar'), ('UzBLyjkmsVc', 602, 'aktor'),
 ('UzBLyjkmsVc', 952, 'aktor'), ('UzBLyjkmsVc', 536, 'aktor'), ('UzBLyjkmsVc', 807, 'unklar'),
 ('e8dIJCyGhg0', 184, 'unklar'), ('_dD0Bj2k2gU', 2614, 'unklar'), ('5cv3asuV45w', 904, 'unklar'),
 ('Ll3MkfVR3Nc', 222, 'echt'), ('eDVgbNCPrzY', 457, 'echt'), ('LZQ1J3loPe8', 92, 'echt'),
 ('BT4iI4SztO0', 3696, 'extraktor'), ('NhyxYENNfxQ', 274, 'aktor');
-- @rows traktor
SELECT coalesce(l.label, 'unbewertet') AS label, count(*) AS segments, count(DISTINCT t.video_id) AS videos
FROM _tr t LEFT JOIN _lab l USING (video_id, idx) GROUP BY 1 ORDER BY segments DESC, label;
CREATE TEMP TABLE _h AS
SELECT DISTINCT video_id FROM (
  SELECT video_id FROM (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos) WHERE regexp_matches(lower(title), 'hühner')
  UNION SELECT video_id FROM video_descriptions WHERE regexp_matches(lower(description), 'hühner')
  UNION SELECT video_id FROM transcript_segments WHERE regexp_matches(lower(text), 'hühner'))
WHERE video_id IN (SELECT id FROM v);
-- @values
SELECT (SELECT count(DISTINCT video_id) FROM _g) AS gastspiel_videos,
       (SELECT count(DISTINCT key) FROM _g) AS gastspiel_channels,
       (SELECT min(pub_local)::DATE FROM _g) AS gastspiel_first_mention,
       (SELECT count(DISTINCT video_id) FROM _g WHERE key = 'spiel_und_zeug') AS gastspiel_videos_spiel_und_zeug,
       (SELECT count(*) FROM _tr) AS traktor_segments,
       (SELECT count(*) FROM _tr t JOIN _lab l USING (video_id, idx) WHERE l.label = 'echt') AS traktor_real,
       (SELECT count(*) FROM _tr t LEFT JOIN _lab l USING (video_id, idx) WHERE l.label IS NULL) AS traktor_unlabelled,
       (SELECT count(*) FROM _h) AS huehner_videos,
       (SELECT v.key FROM _h JOIN v ON v.id = _h.video_id GROUP BY 1 ORDER BY count(*) DESC, v.key LIMIT 1) AS huehner_top_ch,
       (SELECT count(DISTINCT video_id) FROM (
          SELECT video_id FROM (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos) WHERE lower(title) LIKE '%hühnerklappe%'
          UNION SELECT video_id FROM video_descriptions WHERE lower(description) LIKE '%hühnerklappe%'
          UNION SELECT video_id FROM transcript_segments WHERE lower(text) LIKE '%hühnerklappe%') WHERE video_id IN (SELECT id FROM v)) AS huehnerklappe_videos,
       (SELECT title FROM v WHERE key = 'flotomation' AND duration_s IS NOT NULL ORDER BY duration_s DESC, id LIMIT 1) AS flotomation_longest_title,
       (SELECT duration_s FROM v WHERE key = 'flotomation' AND duration_s IS NOT NULL ORDER BY duration_s DESC, id LIMIT 1) AS flotomation_longest_s,
       (SELECT (SELECT count(*) FROM v v2 WHERE v2.key = 'flotomation' AND v2.duration_s > v1.duration_s) + 1
          FROM v v1 WHERE v1.key = 'flotomation' AND v1.title ILIKE '%Spiel&Zeug Event%' ORDER BY v1.published_at, v1.id LIMIT 1) AS flotomation_event_stream_rank,
       (SELECT count(DISTINCT video_id) FROM _g) AS n;
