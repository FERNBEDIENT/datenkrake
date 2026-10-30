-- method: Entschiedene Titel-A/B-Tests der 39 Kanäle: Videos mit mindestens zwei verschiedenen Titeln in den gezeigten Titel-Thumbnail-Paaren (video_variants), veröffentlicht mindestens 16 Tage vor dem Snapshot (YouTube testet höchstens 14 Tage), deren heutiger Titel einer der getesteten ist. Jedes Paar aus heutigem und unterlegenem Titel, bei dem nur einer das Merkmal hat, zählt einmal. Gewählt hat das Publikum über Klicks und Wiedergabezeit; YouTube verteilt nur, wie oft jede Version gezeigt wird.
CREATE TEMP TABLE _vv AS
SELECT vv.video_id, v.key, v.published_at, trim(nfc_normalize(vt.title)) AS nt, trim(nfc_normalize(v.title)) AS ncur
FROM video_variants vv JOIN video_titles vt ON vt.id = vv.title_id JOIN v ON v.id = vv.video_id
GROUP BY ALL;
CREATE TEMP TABLE _t AS
SELECT * FROM (SELECT *, nt = ncur AS win, regexp_replace(lower(nt), '[\s@_\-]', '', 'g') AS mk FROM _vv)
QUALIFY row_number() OVER (PARTITION BY video_id, mk ORDER BY win DESC, nt) = 1;
CREATE TEMP TABLE _ab AS
SELECT * FROM _t
WHERE video_id IN (SELECT video_id FROM _t GROUP BY 1 HAVING count(*) >= 2 AND bool_or(win))
  AND published_at < (SELECT ts FROM snap) - INTERVAL 16 DAY;
CREATE TEMP TABLE _pairs AS
SELECT w.video_id, w.key,
       strpos(w.nt, '?') > 0 AS wq, strpos(l.nt, '?') > 0 AS lq,
       regexp_matches(w.nt, '[0-9]') AS wd, regexp_matches(l.nt, '[0-9]') AS ld,
       strpos(w.nt, '!') > 0 AS we, strpos(l.nt, '!') > 0 AS le
FROM _ab w JOIN _ab l ON l.video_id = w.video_id AND w.win AND NOT l.win;
-- @rows
SELECT 'Fragezeichen' AS merkmal, count(*) FILTER (WHERE wq AND NOT lq) AS mit_gewann, count(*) FILTER (WHERE lq AND NOT wq) AS ohne_gewann FROM _pairs
UNION ALL
SELECT 'Zahl', count(*) FILTER (WHERE wd AND NOT ld), count(*) FILTER (WHERE ld AND NOT wd) FROM _pairs
UNION ALL
SELECT 'Ausrufezeichen', count(*) FILTER (WHERE we AND NOT le), count(*) FILTER (WHERE le AND NOT we) FROM _pairs;
-- @values
SELECT count(*) FILTER (WHERE wq AND NOT lq) AS question_won, count(*) FILTER (WHERE lq AND NOT wq) AS no_question_won,
       count(*) FILTER (WHERE wq <> lq) AS question_duels,
       (SELECT count(DISTINCT video_id) FROM _ab) AS tests, count(*) AS n,
       (SELECT count(DISTINCT key) FROM _ab) AS channels,
       (SELECT berlin(min(published_at))::DATE FROM _ab) AS window_from,
       (SELECT berlin(max(published_at))::DATE FROM _ab) AS window_to
FROM _pairs;
