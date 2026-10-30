-- method: Aktuelle Videotitel der 39 Kanäle (videos.title), Groß- und Kleinschreibung ignoriert. Je Wort: in wie vielen Titeln es steht und welcher Kanal die meisten davon hat (Besitzanteil). Gezeigt: die Wörter von Jans v2-Folie, neu gezählt (ganze Wörter). Weitere Kandidaten je Kanal: Wörter ab 4 Zeichen in mindestens 6 Titeln mit mindestens 75 % Besitzanteil, ohne Wörter aus dem eigenen Kanalnamen, sortiert nach Anzahl × Anteil. Dazu der erste Titel mit „Shelly“ unter den 39 Kanälen (heute öffentliche Videos, heutiger Titel).
CREATE TEMP TABLE _tw AS
SELECT DISTINCT v.key, v.id, w
FROM v, unnest(regexp_extract_all(lower(nfc_normalize(v.title)), '#?[a-zäöüß0-9]+(?:-[a-zäöüß0-9]+)*')) AS t(w)
WHERE length(w) >= 4 AND NOT regexp_matches(w, '^[0-9#-]+$');
CREATE TEMP TABLE _own AS
SELECT w, key, count(*) AS n, sum(count(*)) OVER (PARTITION BY w) AS total
FROM _tw GROUP BY 1, 2;
CREATE TEMP TABLE _names AS
SELECT ch.key, lower(ch.title || ' ' || coalesce(c.handle, '') || ' ' || c.title) AS nm
FROM ch JOIN channels c ON c.id = ch.channel_id;
-- @rows
-- the words from Jan's v2 slide, recounted (whole words; node-red also as nodered)
WITH j(word, ch, re) AS (VALUES
  ('sowie', 'smartrev', '(^|[^a-zäöüß])sowie([^a-zäöüß]|$)'),
  ('FHEM-Tutorial', 'haus_automation', 'fhem-tutorial'),
  ('#holidayswithyoutube', 'alex_kly', '#holidayswithyoutube'),
  ('HmIP', 'verdrahtet', '(^|[^a-z])hmip([^a-z]|$)'),
  ('Griechenland', 'flotomation', 'griechenland'),
  ('Eigenheim', 'jan_poertner', 'eigenheim'),
  ('Ladestopps', 'smartzeug', 'ladestopps'),
  ('Eure übertriebenen Smarthomes', 'spiel_und_zeug', 'eure übertriebenen smarthomes'),
  ('KiCad', 'smarthome_yourself', 'kicad'),
  ('Node-RED', 'tristan', 'node-?red'))
SELECT j.word, j.ch, count(*) FILTER (WHERE v.key = j.ch) AS count, count(*) AS total,
       count(*) FILTER (WHERE v.key = j.ch) / count(*) AS share
FROM j JOIN v ON regexp_matches(lower(nfc_normalize(v.title)), j.re) GROUP BY 1, 2 ORDER BY share DESC, count DESC, j.word;
-- @rows candidates
SELECT * FROM (
  SELECT o.key AS ch, o.w AS word, o.n AS count, o.total, o.n / o.total AS share,
         row_number() OVER (PARTITION BY o.key ORDER BY o.n * o.n / o.total DESC, o.w) AS rank
  FROM _own o JOIN _names nm USING (key)
  WHERE o.total >= 6 AND o.n / o.total >= 0.75 AND strpos(replace(nm.nm, ' ', ''), replace(o.w, '-', '')) = 0
) WHERE rank <= 3 ORDER BY ch, rank;
-- @rows title_traits
SELECT key AS ch, count(*) AS videos,
       avg((strpos(lower(nfc_normalize(title)), 'home assistant') > 0)::INT) AS home_assistant_share,
       avg((strpos(title, '!') > 0)::INT) AS exclamation_share
FROM v GROUP BY 1 ORDER BY home_assistant_share DESC, ch;
-- @values
SELECT count(*) AS n,
       median(ha) AS median_home_assistant_share, median(ex) AS median_exclamation_share
FROM (SELECT key, avg((strpos(lower(nfc_normalize(title)), 'home assistant') > 0)::INT) AS ha, avg((strpos(title, '!') > 0)::INT) AS ex FROM v GROUP BY 1),
     (SELECT count(*) FROM v) AS c(cnt);
-- @rows shelly_first
WITH f AS (SELECT key, min(published_at) AS t, first(title ORDER BY published_at, id) AS title FROM v
           WHERE regexp_matches(lower(title), '(^|[^a-z])shelly') GROUP BY 1)
SELECT key AS ch, berlin(t) AS published_local, title,
       epoch(t - (SELECT min(t) FROM f)) / 3600.0 AS hours_after_first
FROM f ORDER BY t, key LIMIT 3;
