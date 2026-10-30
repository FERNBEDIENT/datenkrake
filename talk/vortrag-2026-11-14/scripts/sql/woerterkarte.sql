-- method: Die Karte selbst ist ein fertiges Bild. Die Zahlen dazu kommen nur aus den 39 Kanälen (das gespeicherte Wortnetz enthält auch ausgeblendete Kanäle): Videos, in deren Transkript „volle Kontrolle“ bzw. „Kontrolle“ zusammen mit „verloren/verlieren“ im selben Untertitel-Abschnitt fällt (meist automatische Untertitel).
CREATE TEMP TABLE _k AS
SELECT v.key, s.video_id, lower(s.text) AS t
FROM transcript_segments s JOIN v ON v.id = s.video_id
WHERE lower(s.text) LIKE '%kontrolle%';
-- @values
SELECT count(*) AS segments_with_kontrolle,
       count(DISTINCT video_id) AS videos_with_kontrolle,
       count(DISTINCT video_id) FILTER (WHERE regexp_matches(t, 'volle[nr]? kontrolle')) AS videos_volle_kontrolle,
       count(*) FILTER (WHERE regexp_matches(t, 'volle[nr]? kontrolle')) AS mentions_volle_kontrolle,
       count(DISTINCT video_id) FILTER (WHERE regexp_matches(t, 'verlor|verlier')) AS videos_kontrolle_verloren,
       count(*) FILTER (WHERE regexp_matches(t, 'verlor|verlier')) AS mentions_kontrolle_verloren,
       count(DISTINCT key) FILTER (WHERE regexp_matches(t, 'volle[nr]? kontrolle')) AS channels_volle_kontrolle,
       (SELECT count(*) FROM analysis_video a JOIN v ON v.id = a.video_id) AS n
FROM _k;
-- @values
-- the day the word map was built, from the name of its input file (follows a re-render)
SELECT max(regexp_extract(file, 'keyword-graph-(\d{4}-\d{2}-\d{2})\.json', 1))::DATE AS map_date
FROM glob('{REPO}/analysis/woerter-karte/data/keyword-graph-*.json');
