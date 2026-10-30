-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/wie-gesagt/sql/02_marken_verhoerer.sql --limit 80
-- Brand names in YouTube's automatic captions (transcripts.is_generated, not translated) of the 39
-- channels. The sound-alikes were found with jaro_winkler_similarity >= 0.85 between transcript words
-- and brand names, in videos whose description names the brand (exploration, see dead_ends.md), then
-- checked by eye in context and written down by hand below. "right" = the brand as written by the
-- maker (or split into two words); "wrong" = a listed mishearing. Counted on the whole transcript text,
-- so mishearings that span two caption lines are found too. Generation: uploads up to 2024 vs. from 2025
-- (YouTube's newer caption model, see ENTSCHEIDUNGEN.md).
CREATE TEMP TABLE _d AS
SELECT s.video_id, v.key, year(v.pub_local) AS yr,
       ' ' || regexp_replace(string_agg(lower(s.text), ' ' ORDER BY s.idx), '[^a-zäöüß0-9]+', ' ', 'g') || ' ' AS doc
FROM transcript_segments s JOIN v ON v.id = s.video_id
JOIN transcripts t ON t.video_id = s.video_id AND t.is_generated AND NOT t.is_translated
GROUP BY ALL;
CREATE TEMP TABLE _b(brand VARCHAR, kind VARCHAR, spelling VARCHAR, re VARCHAR);
INSERT INTO _b VALUES
 ('Aqara','right','aqara',' aqara '), ('Aqara','wrong','akara',' akara '), ('Aqara','wrong','acara',' acara '), ('Aqara','wrong','aquara',' aquara '),
 ('SwitchBot','right','switchbot',' switch ?bots? '), ('SwitchBot','wrong','switchboard',' switch ?board'), ('SwitchBot','wrong','switchbard',' switchbard'),
 ('SwitchBot','wrong','switchpot',' switchpot'), ('SwitchBot','wrong','switchboot',' switchboot'), ('SwitchBot','wrong','switchbort',' switchbort'),
 ('Roborock','right','roborock',' robo ?rocks? '), ('Roborock','wrong','roborok',' roborok '), ('Roborock','wrong','rohbock',' rohbock'),
 ('Roborock','wrong','robocup',' robocup'), ('Roborock','wrong','roberock',' roberock'), ('Roborock','wrong','roborox',' roborox'),
 ('Roborock','wrong','roboter sex',' roboter sex '),
 ('Dreame','right','dreame',' dreame '), ('Dreame','wrong','dreamy',' dreamys? '), ('Dreame','wrong','dreami',' dreami '),
 ('Ecovacs','right','ecovacs',' ecovacs '), ('Ecovacs','wrong','ecovax',' ecovax '), ('Ecovacs','wrong','echowachs',' echo ?wachs '),
 ('Ecovacs','wrong','ecowachs',' eco ?wachs '), ('Ecovacs','wrong','ecovx',' ecovx '),
 ('Reolink','right','reolink',' reo ?links? '), ('Reolink','wrong','rolink',' rolinks? '), ('Reolink','wrong','riolink',' rio ?links? '),
 ('Reolink','wrong','reoling',' reoling '),
 ('Narwal','right','narwal',' narwal '), ('Narwal','wrong','naval',' naval '),
 ('Synology','right','synology',' synology '), ('Synology','wrong','syology',' syology '), ('Synology','wrong','signology',' signology '),
 ('Synology','wrong','synowology',' synowology '),
 ('EcoFlow','right','ecoflow',' eco ?flows? '), ('EcoFlow','wrong','echoflow',' echo ?flows? '), ('EcoFlow','wrong','eoflow',' eoflow '),
 ('Homematic','right','homematic',' home ?matic '), ('Homematic','wrong','homatic',' homatic '), ('Homematic','wrong','homatik',' homatik '),
 ('Homematic','wrong','hometic',' hometic '), ('Homematic','wrong','homematik',' home ?matik '),
 ('Tibber','right','tibber',' tibber '), ('Tibber','wrong','tippber',' tippber'),
 ('Shelly','right','shelly',' shellys? '), ('Shelly','wrong','shelley',' shelleys? '),
 ('Ugreen','right','ugreen',' u ?greens? '), ('Ugreen','wrong','hugreen',' hugreen '), ('Ugreen','wrong','you green',' you green ');
CREATE TEMP TABLE _c AS
SELECT b.brand, b.kind, b.spelling, d.key, d.video_id, d.yr >= 2025 AS gen_2025, len(regexp_extract_all(d.doc, b.re)) AS n
FROM _b b, _d d WHERE strpos(d.doc, ' ' || substr(regexp_replace(b.spelling, ' .*', ''), 1, 3)) > 0 AND regexp_matches(d.doc, b.re);
-- @rows brands
SELECT brand, sum(n) FILTER (WHERE kind = 'right') AS right_n, sum(n) FILTER (WHERE kind = 'wrong') AS wrong_n,
       sum(n) FILTER (WHERE kind = 'wrong') / sum(n) AS wrong_share,
       count(DISTINCT video_id) AS videos, count(DISTINCT key) AS channels,
       sum(n) FILTER (WHERE kind = 'wrong' AND NOT gen_2025) / sum(n) FILTER (WHERE NOT gen_2025) AS wrong_share_to_2024,
       sum(n) FILTER (WHERE kind = 'wrong' AND gen_2025) / sum(n) FILTER (WHERE gen_2025) AS wrong_share_from_2025,
       sum(n) FILTER (WHERE NOT gen_2025) AS n_to_2024, sum(n) FILTER (WHERE gen_2025) AS n_from_2025
FROM _c GROUP BY 1 ORDER BY wrong_share DESC;
-- @rows spellings
SELECT brand, kind, spelling, sum(n) AS mentions, count(DISTINCT video_id) AS videos, count(DISTINCT key) AS channels,
       sum(n) FILTER (WHERE NOT gen_2025) AS to_2024, sum(n) FILTER (WHERE gen_2025) AS from_2025
FROM _c GROUP BY 1, 2, 3 ORDER BY brand, kind, mentions DESC;
-- @values
SELECT (SELECT count(*) FROM _d) AS auto_caption_videos,
       (SELECT sum(n) FROM _c WHERE kind = 'wrong') AS wrong_total,
       (SELECT sum(n) FROM _c) AS all_total;
