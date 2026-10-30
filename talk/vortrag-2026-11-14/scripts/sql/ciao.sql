-- method: Abschied: die letzten rund 30 Wörter der Transkript-Auswertung (analysis_video.closer), Stichwortsuche ohne Groß- und Kleinschreibung; „Ciao“ allein (Zeile ciao_allein) und „Ciao oder Tschüss“ (Zeile ciao) getrennt gezählt; lange Videos der 39 Kanäle, Premieren mitgezählt, Livestreams über einer Stunde nicht; je Kanal ab 20 Videos. Kurve: YouTubes „Meistgesehen“-Werte (video_heatmap, 100 Abschnitte je Video), für jedes Video durch seinen höchsten Wert ab dem dritten Abschnitt geteilt und dann über alle langen Videos mit Kurve gemittelt; 100 % = der meistgesehene Moment eines Videos (die ersten zwei Abschnitte, der Videostart, können darüber liegen). Das ist kein Anteil der Zuschauer, sondern wie oft eine Stelle im Vergleich zur meistgesehenen Stelle desselben Videos angesehen wird. „Das Ciao hören“ = mittlerer Wert des letzten Abschnitts (end_vs_peak); end_vs_curve_peak bezieht stattdessen die gemittelte Kurve auf ihren höchsten Wert ab dem dritten Abschnitt. Ältere Werte: series und end_vs_max sind auf den Mittelwert des ersten Abschnitts bezogen.
CREATE TEMP TABLE _c AS
SELECT v.key, v.id, lower(a.data->>'closer') AS cl
FROM analysis_video a JOIN v ON v.id = a.video_id
WHERE NOT v.short AND NOT (v.live AND coalesce(v.duration_s, 0) >= 3600)
  AND coalesce(a.data->>'closer', '') <> '';
CREATE TEMP TABLE _p AS
SELECT * FROM (VALUES
  ('ciao', 'Ciao oder Tschüss', 'ciao|tschüss|tschüs|tschau'),
  ('ciao_allein', 'Ciao', 'ciao|tschau'),
  ('tschuess', 'Tschüss', 'tschüss|tschüs'),
  ('danke', 'Danke', 'dank'),
  ('bis_zum_naechsten', 'Bis zum nächsten …', 'bis zum nächsten|bis zur nächsten'),
  ('musik', '[Musik]', 'musik'),
  ('abonnieren', 'Abonnieren', 'abonnier'),
  ('machs_gut', 'Mach’s gut', 'mach.?s gut|macht.?s gut|machts gut|machen sie.?s gut'),
  ('kommentare', 'Kommentare', 'kommentar'),
  ('daumen', 'Daumen', 'daumen'),
  ('glocke', 'Glocke', 'glocke')
) AS t(id, label, re);
-- @rows
SELECT p.id, p.label, count(*) FILTER (WHERE regexp_matches(c.cl, p.re)) AS videos,
       count(*) FILTER (WHERE regexp_matches(c.cl, p.re)) / (SELECT count(*) FROM _c) AS share
FROM _p p, _c c GROUP BY 1, 2 ORDER BY videos DESC, p.id;
-- @rows by_channel
-- ciao_share = Ciao oder Tschüss (old name kept), ciao_only_share = Ciao allein
SELECT c.key AS ch, count(*) AS videos,
       avg(regexp_matches(cl, 'ciao|tschüss|tschüs|tschau')::INT) AS ciao_share,
       avg(regexp_matches(cl, 'ciao|tschau')::INT) AS ciao_only_share,
       avg(regexp_matches(cl, 'tschüss|tschüs')::INT) AS tschuess_share,
       avg(regexp_matches(cl, 'glocke')::INT) AS glocke_share,
       avg(regexp_matches(cl, 'dank')::INT) AS danke_share,
       avg(regexp_matches(cl, 'mach.?s gut|macht.?s gut|machts gut|machen sie.?s gut')::INT) AS machs_gut_share
FROM _c c GROUP BY 1 HAVING count(*) >= 20 ORDER BY ciao_share DESC, ch;
CREATE TEMP TABLE _h AS
SELECT m.video_id, m.idx, m.score
FROM heatmap_markers m JOIN v ON v.id = m.video_id
WHERE NOT v.short AND NOT (v.live AND coalesce(v.duration_s, 0) >= 3600);
-- each video relative to its own peak from the third section on (videos whose peak is 0 are left out)
CREATE TEMP TABLE _hp AS
SELECT h.video_id, h.idx, h.score / p.peak AS rel
FROM _h h JOIN (SELECT video_id, max(score) AS peak FROM _h WHERE idx >= 2 GROUP BY 1) p USING (video_id)
WHERE p.peak > 0;
-- @series
SELECT idx AS segment, avg(score) AS mean_score FROM _h GROUP BY 1 ORDER BY 1;
-- @series series_peak
SELECT idx AS segment, avg(rel) AS mean_rel_peak FROM _hp GROUP BY 1 ORDER BY 1;
-- @values
WITH curve AS (SELECT idx, avg(score) AS s FROM _h GROUP BY 1),
cp AS (SELECT idx, avg(rel) AS s FROM _hp GROUP BY 1),
-- tie: two equally high sections -> the earlier one
peak AS (SELECT video_id, first(idx ORDER BY score DESC, idx) AS pk FROM _h WHERE idx >= 2 GROUP BY 1)
SELECT (SELECT count(*) FROM _c) AS n,
       (SELECT count(*) FILTER (WHERE regexp_matches(cl, 'ciao|tschüss|tschüs|tschau')) / count(*) FROM _c) AS ciao_or_tschuess_share,
       (SELECT count(*) FILTER (WHERE regexp_matches(cl, 'ciao|tschau')) / count(*) FROM _c) AS ciao_only_share,
       (SELECT count(DISTINCT video_id) FROM _h) AS heatmap_videos,
       (SELECT count(DISTINCT video_id) FROM _hp) AS heatmap_videos_peak,
       (SELECT s FROM curve WHERE idx = 99) / (SELECT max(s) FROM curve) AS end_vs_max,
       (SELECT s FROM cp WHERE idx = 99) AS end_vs_peak,
       -- the same on the averaged curve instead of per video: last section / highest section from the third on
       (SELECT s FROM curve WHERE idx = 99) / (SELECT max(s) FROM curve WHERE idx >= 2) AS end_vs_curve_peak,
       (SELECT avg(s) FROM cp WHERE idx BETWEEN 45 AND 54) AS middle_vs_peak,
       (SELECT s FROM cp WHERE idx = 0) AS start_vs_peak,
       (SELECT s FROM curve WHERE idx = 1) / (SELECT s FROM curve WHERE idx = 0) AS second_vs_first_segment,
       (SELECT median(pk) / 100.0 FROM peak) AS median_peak_position,
       (SELECT avg((pk >= 90)::INT) FROM peak) AS share_peak_last_tenth;
-- @values
SELECT 20 AS min_videos_channel, 2 AS peak_from_segment_index, 3600 AS live_max_s;
