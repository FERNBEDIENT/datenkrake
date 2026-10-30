-- method: Basis für den Live-Zähler: je Kanal die Videos der sieben Tage vor dem Snapshot mit ihrer letzten Aufrufzahl und deren Messzeit (genau das, was die offene API liefert); der Browser summiert die Anwesenden und zieht beim ersten Abruf nach Vortragsbeginn diese Werte ab. Dazu das neueste lange Video von Spiel und Zeug. Aufrufe seit dem 24.08.2026 zählen ab dem ersten Bild.
CREATE TEMP TABLE _last AS
SELECT s.video_id, arg_max(s.views, s.observed_at) AS views, arg_max(s.likes, s.observed_at) AS likes, max(s.observed_at) AS observed_at
FROM video_stats s JOIN v ON v.id = s.video_id
WHERE v.published_at > (SELECT ts FROM snap) - INTERVAL 7 DAY OR v.id IN (SELECT first(id ORDER BY published_at DESC, id) FROM v WHERE key = 'spiel_und_zeug' AND NOT short)
GROUP BY 1;
-- @rows
SELECT v.key AS ch, v.id AS video_id, v.short, v.published_at AS published_utc, l.views, l.likes, l.observed_at AS observed_utc
FROM v JOIN _last l ON l.video_id = v.id
WHERE v.published_at > (SELECT ts FROM snap) - INTERVAL 7 DAY
ORDER BY v.key, v.published_at, v.id;
-- @values spiel_und_zeug_newest_long
SELECT v.id AS video_id, v.title, v.published_at AS published_utc, l.views, l.likes, l.observed_at AS observed_utc
FROM v JOIN _last l ON l.video_id = v.id
WHERE v.key = 'spiel_und_zeug' AND NOT v.short ORDER BY v.published_at DESC, v.id LIMIT 1;
-- @values
SELECT count(*) AS n, sum(l.views) AS views_sum,
       (SELECT ts FROM snap) - INTERVAL 7 DAY AS window_from, (SELECT ts FROM snap) AS window_to
FROM v JOIN _last l ON l.video_id = v.id WHERE v.published_at > (SELECT ts FROM snap) - INTERVAL 7 DAY;
