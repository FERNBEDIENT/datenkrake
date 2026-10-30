-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/wie-gesagt/sql/04_beschreibung.sql --limit 40
-- "Link in der Beschreibung", spoken. Every transcript of the 39 channels, one lower-cased text per video.
-- Pointer = "(unten/hier/direkt) in/aus/unter der/die/den/dem/meiner (Video-/Info-)Beschreibung", or
-- "Videobeschreibung", or "Infobox". Speaking time: each hit's word count divided by the speaking rate of
-- its video (transcript words / seconds from first caption start to last caption end).
CREATE TEMP TABLE _d AS
SELECT s.video_id, v.key, v.short, year(v.pub_local) AS yr,
       string_agg(lower(s.text), ' ' ORDER BY s.idx) AS doc,
       max(s.start_s + s.duration_s) - min(s.start_s) AS span_s
FROM transcript_segments s JOIN v ON v.id = s.video_id GROUP BY ALL;
CREATE TEMP TABLE _r AS
SELECT video_id, key, short, yr, span_s,
       len(string_split_regex(trim(regexp_replace(doc, '\[[^\]]{0,30}\]', ' ', 'g')), '\s+')) / nullif(span_s, 0) AS words_per_s
FROM _d;
CREATE TEMP TABLE _h AS
SELECT video_id, unnest(regexp_extract_all(doc, '(unten |hier |direkt )?(in|aus|unter) (der|die|den|dem|meiner|meine|unserer) (video ?|info ?)?beschreibung|video ?beschreibung|info ?box')) AS hit
FROM _d;
CREATE TEMP TABLE _l AS
SELECT video_id, unnest(regexp_extract_all(doc, '\blinks?\b')) AS hit FROM _d;
-- @values
SELECT (SELECT count(*) FROM _h) AS pointer_mentions,
       (SELECT count(DISTINCT video_id) FROM _h) AS pointer_videos,
       (SELECT count(DISTINCT r.key) FROM _h JOIN _r r USING (video_id)) AS pointer_channels,
       (SELECT count(*) FROM _d) AS transcribed_videos,
       (SELECT count(DISTINCT video_id) FROM _h) / (SELECT count(*) FROM _d) AS share_of_videos,
       (SELECT count(*) FROM _d WHERE NOT short) AS transcribed_long,
       (SELECT count(DISTINCT h.video_id) FROM _h h JOIN _r r USING (video_id) WHERE NOT r.short) AS pointer_videos_long,
       (SELECT count(DISTINCT h.video_id) FROM _h h JOIN _r r USING (video_id) WHERE NOT r.short) / (SELECT count(*) FROM _d WHERE NOT short) AS share_long,
       (SELECT sum(len(string_split(trim(h.hit), ' ')) / r.words_per_s) / 60 FROM _h h JOIN _r r USING (video_id) WHERE r.words_per_s > 0) AS pointer_minutes,
       (SELECT median(r.words_per_s) FROM _r r WHERE r.words_per_s > 0) AS median_words_per_s,
       (SELECT count(*) FROM _l) AS link_mentions,
       (SELECT count(DISTINCT video_id) FROM _l) AS link_videos,
       (SELECT sum(r.span_s) / 3600 FROM _r r) AS transcribed_hours,
       (SELECT min(yr) FROM _h JOIN _r USING (video_id)) AS first_year;
-- @rows forms: the pointer itself
SELECT trim(hit) AS form, count(*) AS mentions FROM _h GROUP BY 1 ORDER BY 2 DESC LIMIT 12;
-- @rows sentences: the three words in front of the pointer
WITH x AS (SELECT unnest(regexp_extract_all(doc, '(\S+ \S+ \S+) (unten |hier |direkt )?(in|aus|unter) (der|die|den|dem) (video ?)?beschreibung', 1)) AS lead3 FROM _d)
SELECT lead3, count(*) AS n FROM x GROUP BY 1 ORDER BY 2 DESC LIMIT 15;
-- @rows by_year: share of transcribed long videos with a pointer, per upload year
SELECT r.yr, count(*) AS long_videos, count(*) FILTER (WHERE r.video_id IN (SELECT video_id FROM _h)) AS with_pointer,
       count(*) FILTER (WHERE r.video_id IN (SELECT video_id FROM _h)) / count(*) AS share
FROM _r r WHERE NOT r.short AND r.yr >= 2016 GROUP BY 1 ORDER BY 1;
-- @rows shorts: what Shorts point to instead
SELECT r.short, count(*) AS videos,
       count(*) FILTER (WHERE r.video_id IN (SELECT video_id FROM _h)) AS beschreibung,
       count(*) FILTER (WHERE regexp_matches(d.doc, 'kommentar')) AS any_kommentar,
       count(*) FILTER (WHERE regexp_matches(d.doc, 'link (\S+ ){0,3}(in den|im|in die|unter dem) (\S+ )?kommentar')) AS link_im_kommentar,
       count(*) FILTER (WHERE regexp_matches(d.doc, '\bbio\b|profil')) AS bio_or_profil
FROM _r r JOIN _d d USING (video_id) GROUP BY 1;
-- @rows by_channel: mentions per 100 transcribed long videos (no ranking intended; for the notes)
SELECT r.key, count(*) FILTER (WHERE NOT r.short) AS long_videos,
       (SELECT count(*) FROM _h h JOIN _r r2 USING (video_id) WHERE r2.key = r.key) AS mentions
FROM _r r GROUP BY 1 ORDER BY mentions DESC LIMIT 10;
