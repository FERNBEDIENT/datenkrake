-- method: Alle Titel und Thumbnails, die die Datenkrake je Video gesehen hat (video_titles, thumbnails, A/B-Varianten eingeschlossen), seit Beginn der Erfassung, 39 Kanäle. Titel werden vor dem Zählen vereinheitlicht (Unicode NFC, sonst zählt ein „ü“ aus zwei Zeichen als eigener Titel). Nicht gezählt werden YouTubes automatische Übersetzungen: ein Titel, der genau einmal gesehen wurde, kein deutsches Merkmal hat (Umlaut, ß oder eines von gut 50 häufigen deutschen Wörtern) und zu einem Video gehört, das einen Titel mit deutschem Merkmal hat. observation_n = in wie vielen unserer Abfragen der Titel auftauchte (keine Aufrufe). Welcher Titel bleibt, entscheidet das Publikum über Klicks und Wiedergabezeit; YouTube verteilt nur, wie oft jede Version gezeigt wird.
CREATE TEMP MACRO _german(s) AS regexp_matches(lower(s),
  '[äöüß]|(^|[^a-z])(der|die|das|und|ist|mit|für|ein|eine|einen|nicht|ich|wie|was|im|zu|auf|von|mein|meine|dein|deine|endlich|oder|auch|wir|du|bei|vom|zum|zur|neue|neuer|neues|kann|geht|warum|wenn|aber|noch|nur|alle|dieser|diese|richtig|teil|einfach|jetzt|unser|unsere|euer|eure|sich|dich|dir|uns|euch|lohnt|vorstellung|anleitung|tipps|günstig|smarte|smarter)([^a-z]|$)');
-- every title row with its NFC text and the translation flag
CREATE TEMP TABLE _raw AS
SELECT vt.video_id, vt.title, trim(nfc_normalize(vt.title)) AS nt, vt.is_canonical, vt.first_seen_at, vt.last_seen_at, vt.observation_n,
       _german(trim(nfc_normalize(vt.title))) AS de
FROM video_titles vt JOIN v ON v.id = vt.video_id;
CREATE TEMP TABLE _flag AS
SELECT *, observation_n = 1 AND NOT de AND bool_or(de) OVER (PARTITION BY video_id) AS translation FROM _raw;
-- distinct titles per video after NFC, translations left out
CREATE TEMP TABLE _tt AS
SELECT f.video_id, f.nt AS title, min(f.first_seen_at) AS first_seen_at, max(f.last_seen_at) AS last_seen_at,
       sum(f.observation_n) AS observation_n, bool_or(f.is_canonical) AS is_canonical,
       f.nt = trim(nfc_normalize(any_value(v.title))) AS is_current, count(*) AS rows_merged
FROM _flag f JOIN v ON v.id = f.video_id
WHERE NOT f.translation GROUP BY f.video_id, f.nt;
CREATE TEMP TABLE _nt AS SELECT video_id, count(*) AS titles FROM _tt GROUP BY 1;
CREATE TEMP TABLE _nth AS SELECT th.video_id, count(*) AS thumbs FROM thumbnails th JOIN v ON v.id = th.video_id GROUP BY 1;
-- the record: most distinct titles; tie -> the more recent video, then the id
CREATE TEMP TABLE _top AS
SELECT _nt.video_id FROM _nt JOIN v ON v.id = _nt.video_id ORDER BY titles DESC, v.published_at DESC, v.id LIMIT 1;
-- Jan's example from v2: simon42's baby video
CREATE TEMP TABLE _baby AS SELECT 'nzUDV-gLJQo' AS video_id;
-- @rows
-- the record video's titles (this path used to hold the baby video; it now follows the record)
SELECT t.title, berlin(t.first_seen_at)::DATE AS first_seen, berlin(t.last_seen_at)::DATE AS last_seen,
       t.observation_n, t.is_current, t.is_canonical
FROM _tt t WHERE t.video_id = (SELECT video_id FROM _top)
ORDER BY t.first_seen_at, t.title;
-- @values video
SELECT v.key AS ch, v.id AS video_id, v.title AS current_title, v.pub_local::DATE AS published, _nt.titles
FROM v JOIN _nt ON _nt.video_id = v.id WHERE v.id = (SELECT video_id FROM _top);
-- @object record
SELECT v.key AS ch, v.id AS video_id, v.title AS current_title, v.pub_local::DATE AS published, _nt.titles AS n_titles,
       m.views, berlin(m.last_obs)::DATE AS views_measured
FROM v JOIN _nt ON _nt.video_id = v.id LEFT JOIN vmax m ON m.video_id = v.id WHERE v.id = (SELECT video_id FROM _top);
-- @rows record.titles
SELECT t.title, berlin(t.first_seen_at)::DATE AS first_seen, berlin(t.last_seen_at)::DATE AS last_seen,
       t.observation_n, t.is_current, t.is_canonical
FROM _tt t WHERE t.video_id = (SELECT video_id FROM _top)
ORDER BY t.first_seen_at, t.title;
-- @object simon42_video
SELECT v.key AS ch, v.id AS video_id, v.title AS current_title, v.pub_local::DATE AS published, _nt.titles AS n_titles,
       (SELECT count(*) FROM _flag WHERE video_id = v.id) AS title_rows_raw,
       (SELECT count(*) FROM _flag WHERE video_id = v.id AND translation) AS translations_left_out,
       m.views, berlin(m.last_obs)::DATE AS views_measured
FROM v JOIN _nt ON _nt.video_id = v.id LEFT JOIN vmax m ON m.video_id = v.id WHERE v.id = (SELECT video_id FROM _baby);
-- @rows simon42_video.titles
SELECT t.title, berlin(t.first_seen_at)::DATE AS first_seen, berlin(t.last_seen_at)::DATE AS last_seen,
       t.observation_n, t.is_current, t.is_canonical, t.rows_merged
FROM _tt t WHERE t.video_id = (SELECT video_id FROM _baby)
ORDER BY t.first_seen_at, t.title;
-- @rows simon42_video.left_out
SELECT title, berlin(first_seen_at)::DATE AS first_seen, observation_n FROM _flag
WHERE video_id = (SELECT video_id FROM _baby) AND translation ORDER BY first_seen_at, title;
-- @rows by_channel
SELECT v.key AS ch, count(*) AS videos,
       count(*) FILTER (WHERE coalesce(nt.titles, 0) > 1) AS videos_multi_title,
       count(*) FILTER (WHERE coalesce(nt.titles, 0) > 1) / count(*) AS multi_title_share,
       count(*) FILTER (WHERE coalesce(th.thumbs, 0) > 1) AS videos_multi_thumb,
       count(*) FILTER (WHERE coalesce(th.thumbs, 0) > 1) / count(*) AS multi_thumb_share
FROM v LEFT JOIN _nt nt ON nt.video_id = v.id LEFT JOIN _nth th ON th.video_id = v.id
GROUP BY 1 ORDER BY multi_title_share DESC, ch;
-- @values
SELECT (SELECT sum(titles) FROM _nt) AS titles_total,
       (SELECT count(*) FROM _raw) AS title_rows_raw,
       (SELECT count(*) - count(DISTINCT (video_id, nt)) FROM _raw) AS nfc_duplicate_rows,
       (SELECT count(*) FROM _flag WHERE translation) AS translations_left_out,
       (SELECT count(*) FROM _nt) AS videos_with_titles,
       (SELECT count(*) FROM _nt WHERE titles > 1) AS videos_multi_title,
       (SELECT count(*) FROM _nth WHERE thumbs > 1) AS videos_multi_thumb,
       (SELECT sum(thumbs) FROM _nth) AS thumbnails_total,
       (SELECT count(*) FROM _nth) AS videos_with_thumbnails,
       (SELECT count(*) FROM v) AS n,
       (SELECT berlin(min(first_seen_at))::DATE FROM video_titles) AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to;
