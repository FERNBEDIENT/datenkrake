-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k14_captions.sql --limit 200
-- K14, own counts on automatic captions (generated, not translated) of the 39: right vs. misheard,
-- the biggest channel's share, the result without it, and whether the video names the brand anywhere else.
CREATE TEMP TABLE doc AS
SELECT s.video_id, v.key, year(v.pub_local) yr, v.title,
       ' ' || regexp_replace(string_agg(lower(s.text), ' ' ORDER BY s.idx), '[^a-zäöüß0-9]+', ' ', 'g') || ' ' AS t
FROM transcript_segments s JOIN v ON v.id = s.video_id
JOIN transcripts tr ON tr.video_id = s.video_id AND tr.is_generated AND NOT tr.is_translated
GROUP BY ALL;
CREATE TEMP TABLE sp(brand VARCHAR, kind VARCHAR, word VARCHAR, re VARCHAR, ctx VARCHAR);
INSERT INTO sp VALUES
 ('Aqara','right','aqara',' aqaras? ','aqara'), ('Aqara','wrong','akara',' akaras? ','aqara'),
 ('Dreame','right','dreame',' dreames? ','dreame'), ('Dreame','wrong','dreamy',' dreamys? ','dreame'),
 ('Narwal','right','narwal',' narwals? ','narwal'), ('Narwal','wrong','naval',' navals? ','narwal'),
 ('SwitchBot','right','switchbot',' switch ?bots? ','switch ?bot'), ('SwitchBot','wrong','switchboard',' switch ?boards? ','switch ?bot'),
 ('Roborock','right','roborock',' robo ?rocks? ','robo ?rock'), ('Roborock','wrong','rohbock',' rohbocks? ','robo ?rock'), ('Roborock','wrong','robocup',' robo ?cups? ','robo ?rock');
CREATE TEMP TABLE c AS
SELECT sp.brand, sp.kind, sp.word, doc.key, doc.video_id, doc.yr, len(regexp_extract_all(doc.t, sp.re)) n,
       regexp_matches(lower(doc.title), sp.ctx) OR EXISTS (SELECT 1 FROM video_descriptions d WHERE d.video_id = doc.video_id AND regexp_matches(lower(d.description), sp.ctx)) AS brand_elsewhere
FROM sp, doc WHERE regexp_matches(doc.t, sp.re);
SELECT brand, word, kind, sum(n) mentions, count(DISTINCT video_id) videos, count(DISTINCT key) chans,
       sum(n) FILTER (WHERE brand_elsewhere) AS in_videos_naming_brand,
       arg_max(key, n_key) top_channel, max(n_key) top_channel_n, round(max(n_key) / sum(n), 3) top_share,
       min(yr) first_yr, max(yr) last_yr
FROM (SELECT *, sum(n) OVER (PARTITION BY brand, word, key) n_key FROM c) GROUP BY ALL ORDER BY brand, kind DESC, mentions DESC;
-- wrong share per brand, all channels vs. without the channel with most mentions of that brand
WITH b AS (SELECT brand, key, sum(n) FILTER (WHERE kind='right') r, sum(n) FILTER (WHERE kind='wrong') w FROM c GROUP BY 1,2),
     top AS (SELECT brand, arg_max(key, coalesce(r,0)+coalesce(w,0)) k FROM b GROUP BY 1)
SELECT b.brand, sum(coalesce(w,0)) / sum(coalesce(r,0)+coalesce(w,0)) AS wrong_share, any_value(top.k) AS top_channel,
       sum(coalesce(w,0)) FILTER (WHERE b.key <> top.k) / sum(coalesce(r,0)+coalesce(w,0)) FILTER (WHERE b.key <> top.k) AS wrong_share_without_top,
       sum(coalesce(r,0)+coalesce(w,0)) FILTER (WHERE b.key <> top.k) AS n_without_top
FROM b JOIN top USING (brand) GROUP BY 1 ORDER BY 2 DESC;
-- 'akara' share among all Aqara mentions (right + every listed mishearing from the researcher's list)
SELECT sum(len(regexp_extract_all(t, ' akaras? '))) akara, sum(len(regexp_extract_all(t, ' aqaras? | akaras? | acaras? | aquaras? '))) all_aqara FROM doc;
-- sample of contexts, 4 random per misheard word, with the flag whether the video names the brand elsewhere
SELECT word, video_id, brand_elsewhere, regexp_extract(doc_t, '((\S+ ){0,5}' || trim(re) || '( \S+){0,5})', 1) ctx FROM (
  SELECT c.word, c.video_id, c.brand_elsewhere, doc.t AS doc_t, sp.re, row_number() OVER (PARTITION BY c.word ORDER BY hash(c.video_id)) rn
  FROM c JOIN doc USING (video_id) JOIN sp ON sp.word = c.word WHERE c.kind = 'wrong') WHERE rn <= 4 ORDER BY word;
-- the misheard hits in videos that do NOT name the brand in title or description: contexts
SELECT word, count(*) videos, sum(n) mentions FROM c WHERE kind='wrong' AND NOT brand_elsewhere GROUP BY 1 ORDER BY 1;
SELECT c.word, c.video_id, regexp_extract(doc.t, '((\S+ ){0,5}' || trim(sp.re) || '( \S+){0,5})', 1) ctx
FROM c JOIN doc USING (video_id) JOIN sp ON sp.word = c.word WHERE c.kind='wrong' AND NOT c.brand_elsewhere AND c.word IN ('dreamy','naval','switchboard','robocup','rohbock')
ORDER BY 1 LIMIT 40;
