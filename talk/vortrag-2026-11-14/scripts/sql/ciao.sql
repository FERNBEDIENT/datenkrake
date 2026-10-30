-- method: Abschied: die letzten rund 30 Wörter der Transkript-Auswertung (analysis_video.closer), Stichwortsuche ohne Groß- und Kleinschreibung; lange Videos der 39 Kanäle, Premieren mitgezählt, Livestreams über einer Stunde nicht; je Kanal ab 20 Videos. Aufmerksamkeit: YouTubes „Meistgesehen“-Kurve (video_heatmap, 100 Abschnitte je Video, 0 bis 1 relativ zum Maximum des Videos) für alle langen Videos mit dieser Kurve gemittelt (Premieren mit, Livestreams über einer Stunde ohne); „das Ciao hören“ = Mittel des letzten Abschnitts geteilt durch den höchsten Abschnitts-Mittelwert; Höhepunkt je Video = höchster Abschnitt ab dem dritten.
CREATE TEMP TABLE _c AS
SELECT v.key, v.id, lower(a.data->>'closer') AS cl
FROM analysis_video a JOIN v ON v.id = a.video_id
WHERE NOT v.short AND NOT (v.live AND coalesce(v.duration_s, 0) >= 3600)
  AND coalesce(a.data->>'closer', '') <> '';
CREATE TEMP TABLE _p AS
SELECT * FROM (VALUES
  ('ciao', 'Ciao / Tschüss', 'ciao|tschüss|tschüs|tschau'),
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
SELECT c.key AS ch, count(*) AS videos,
       avg(regexp_matches(cl, 'ciao|tschüss|tschüs|tschau')::INT) AS ciao_share,
       avg(regexp_matches(cl, 'glocke')::INT) AS glocke_share,
       avg(regexp_matches(cl, 'dank')::INT) AS danke_share,
       avg(regexp_matches(cl, 'mach.?s gut|macht.?s gut|machts gut|machen sie.?s gut')::INT) AS machs_gut_share
FROM _c c GROUP BY 1 HAVING count(*) >= 20 ORDER BY ciao_share DESC, ch;
CREATE TEMP TABLE _h AS
SELECT m.video_id, m.idx, m.score
FROM heatmap_markers m JOIN v ON v.id = m.video_id
WHERE NOT v.short AND NOT (v.live AND coalesce(v.duration_s, 0) >= 3600);
-- @series
SELECT idx AS segment, avg(score) AS mean_score FROM _h GROUP BY 1 ORDER BY 1;
-- @values
WITH curve AS (SELECT idx, avg(score) AS s FROM _h GROUP BY 1),
-- tie: two equally high sections -> the earlier one
peak AS (SELECT video_id, first(idx ORDER BY score DESC, idx) AS pk FROM _h WHERE idx >= 2 GROUP BY 1)
SELECT (SELECT count(*) FROM _c) AS n,
       (SELECT count(DISTINCT video_id) FROM _h) AS heatmap_videos,
       (SELECT s FROM curve WHERE idx = 99) / (SELECT max(s) FROM curve) AS end_vs_max,
       (SELECT s FROM curve WHERE idx = 1) / (SELECT s FROM curve WHERE idx = 0) AS second_vs_first_segment,
       (SELECT median(pk) / 100.0 FROM peak) AS median_peak_position,
       (SELECT avg((pk >= 90)::INT) FROM peak) AS share_peak_last_tenth;
