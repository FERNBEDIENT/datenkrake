-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/publikum/sql/07_sponsor_in_kommentaren.sql --limit 80
-- Do the comments talk about the sponsor? Videos with a spoken ad (deterministic flag below) and a keyword comment analysis.
-- The sponsor name comes from the LLM (analysis_llm_video.adSegments[].sponsor, for sorting only) and must also be spoken in
-- the transcript (deterministic check). Then: is that name among the most frequent comment words
-- (analysis_comments_video topUnigrams 25, topEntities 25, topBigrams 20)? Split: sponsor named in the video title (the
-- sponsored product is the topic) or not (a separate ad read). Long videos, all before 24.08.2026.
-- Deterministic "Werbung im Video" flag for the 39 channels, from the spoken transcript plus SponsorBlock.
--   ad   = a spoken sponsor phrase (heutiger Sponsor, Sponsor des Videos, gesponsert von, danke X fürs Sponsoring,
--          bezahlte Partnerschaft, Video in Kooperation mit ...) in a segment whose context
--          (previous + this + next segment) has no negation (nicht gesponsert, kein Sponsor, unbezahlt ...),
--          or a SponsorBlock "sponsor" segment.
--   code = a spoken discount code (Rabattcode, Gutscheincode, mit dem/meinem Code, Code ... Prozent).
--   neg  = the creator says the video is not sponsored (and there is no positive ad phrase).
-- The same block is pasted at the top of every file that needs the flag (the runner has no includes).
CREATE TEMP TABLE sp_tr AS
SELECT ts.video_id, ts.idx, ts.text
FROM transcript_segments ts JOIN v ON v.id = ts.video_id
WHERE regexp_matches(lower(ts.text), '(gespons|sponsor|werbepartner|kooperation|zusammenarbeit|partner|rabatt|gutschein|code|bezahlt|unterstützt|präsentiert)');
CREATE TEMP TABLE sp_hit AS
SELECT s.video_id, s.idx, s.text, t,
 regexp_matches(t, '(sponsor (des|dieses|von diesem|vom|unseres|meines|des heutigen|heutigen) (videos?|clips?)|heutigen? sponsor|unser(em|en|)? sponsor|(gesponsert|gesponsort|gesponsored) (von|wird|wurde|durch|bekommen)|(wird|wurde|ist) von .{1,40} (gesponsert|gesponsort)|gesponsertes video|gesponsortes video|(video|folge|beitrag).{0,40}in (zusammenarbeit|kooperation) mit|partner (dieses|des|von diesem) videos|partner dieser folge|bezahlte (partnerschaft|werbung|kooperation)|dieses video wird .{0,40}(unterstützt|präsentiert|gesponsert)|f(ü|u)rs? (das )?sponsoring|(dieses|das|heutige) video (sponsort|sponsert|sponsern|sponsorn)|sponsor(n|t|en) (heute )?(dieses|das) video|video hat .{0,15}sponsor|mich sponsort|heutigen? partner|heutiger partner|(video|folge|zusammenfassung) wird .{0,40}(unterstützt|präsentiert))') AS pos_ad,
 regexp_matches(t, '(rabatt-?code|gutschein-?code|mit (dem|meinem|unserem) (code|rabattcode|gutscheincode)|code .{1,25} (prozent|%))') AS pos_code,
 regexp_matches(t, '(nicht (gesponsert|gesponsort|gesponsored)|kein(en|e)? sponsor|ohne sponsor|nicht von .{1,40} (gesponsert|gesponsort|bezahlt)|keine bezahlte|unbezahlt|nicht bezahlt|in zukunft gesponsort|(kein|keine|nix|nichts) (gesponsert|gesponsort)|kein gesponsert|kein gesponsort)') AS neg
FROM (
  SELECT s.*, lower(coalesce(p.text, '') || ' ' || s.text || ' ' || coalesce(n.text, '')) AS t
  FROM sp_tr s
  LEFT JOIN transcript_segments p ON p.video_id = s.video_id AND p.idx = s.idx - 1
  LEFT JOIN transcript_segments n ON n.video_id = s.video_id AND n.idx = s.idx + 1
) s;
CREATE TEMP TABLE has_tr AS SELECT DISTINCT ts.video_id FROM transcript_segments ts JOIN v ON v.id = ts.video_id;
CREATE TEMP TABLE sb AS SELECT DISTINCT a.video_id FROM ad_segments a JOIN v ON v.id = a.video_id WHERE a.source = 'sponsorblock' AND a.category = 'sponsor';
CREATE TEMP TABLE flag AS
SELECT v.id AS video_id, v.key,
       (h.video_id IS NOT NULL) AS has_transcript,
       coalesce(bool_or(x.pos_ad AND NOT x.neg), false) OR (sb.video_id IS NOT NULL) AS ad,
       coalesce(bool_or(x.pos_code AND NOT x.neg), false) AS code,
       coalesce(bool_or(x.neg), false) AND NOT coalesce(bool_or(x.pos_ad AND NOT x.neg), false) AND sb.video_id IS NULL AS said_unsponsored,
       (sb.video_id IS NOT NULL) AS sponsorblock
FROM v LEFT JOIN has_tr h ON h.video_id = v.id
LEFT JOIN sp_hit x ON x.video_id = v.id
LEFT JOIN sb ON sb.video_id = v.id
GROUP BY v.id, v.key, h.video_id, sb.video_id;
-- end of flag block

CREATE TEMP TABLE adv AS
SELECT v.id, v.key, v.title, lower(v.title) AS t, l.model, l.data->'adSegments' AS ads, c.data AS cd
FROM v JOIN flag f ON f.video_id = v.id
JOIN analysis_comments_video c ON c.video_id = v.id
JOIN analysis_llm_video l ON l.video_id = v.id
WHERE f.ad AND NOT v.short AND (c.data->>'commentCount')::BIGINT >= 10;

-- one row per video and sponsor name; token = first word of the sponsor name, lowercased, letters and digits only
CREATE TEMP TABLE sp AS
SELECT DISTINCT a.id, a.key, a.title, a.t, a.model, a.cd, u.s->>'sponsor' AS sponsor,
       regexp_replace(lower(split_part(trim(u.s->>'sponsor'), ' ', 1)), '[^a-z0-9äöüß]', '', 'g') AS tok
FROM adv a, unnest(from_json(a.ads, '["JSON"]')) AS u(s)
WHERE coalesce((u.s->>'isOwnProduct'), 'false') <> 'true' AND (u.s->>'sponsor') IS NOT NULL;
DELETE FROM sp WHERE length(tok) < 3;

-- deterministic check: the token is spoken somewhere in the transcript
CREATE TEMP TABLE sp_ok AS
SELECT sp.* FROM sp
WHERE EXISTS (SELECT 1 FROM transcript_segments ts WHERE ts.video_id = sp.id AND contains(lower(ts.text), sp.tok));

CREATE TEMP TABLE res AS
SELECT s.*, contains(s.t, s.tok) AS in_title,
       EXISTS (SELECT 1 FROM unnest(from_json(s.cd->'topUnigrams', '["JSON"]')) AS u(x) WHERE contains(lower(u.x->>'phrase'), s.tok))
       OR EXISTS (SELECT 1 FROM unnest(from_json(s.cd->'topEntities', '["JSON"]')) AS u(x) WHERE contains(lower(u.x->>'word'), s.tok))
       OR EXISTS (SELECT 1 FROM unnest(from_json(s.cd->'topBigrams', '["JSON"]')) AS u(x) WHERE contains(lower(u.x->>'phrase'), s.tok)) AS in_comment_top
FROM sp_ok s;

SELECT (SELECT count(*) FROM adv) AS ad_videos_with_comments, (SELECT count(*) FROM sp) AS sponsor_rows, (SELECT count(*) FROM sp_ok) AS spoken_confirmed,
       (SELECT count(DISTINCT id) FROM sp_ok) AS videos, (SELECT count(DISTINCT key) FROM sp_ok) AS channels;

SELECT in_title, count(*) AS sponsor_rows, count(DISTINCT id) AS videos, count(DISTINCT key) AS channels,
       count(*) FILTER (WHERE in_comment_top) AS sponsor_in_comment_top, avg(in_comment_top::INT) AS share
FROM res GROUP BY 1 ORDER BY 1;

-- per channel, to see one channel does not carry it
SELECT ch.title, in_title, count(*) AS n, count(*) FILTER (WHERE in_comment_top) AS in_top
FROM res JOIN ch USING (key) GROUP BY ALL ORDER BY n DESC;

-- the rows themselves, separate ad reads (sponsor not in title)
SELECT ch.title AS channel, r.title, r.sponsor, r.in_comment_top, (r.cd->>'commentCount')::INT AS comments
FROM res r JOIN ch USING (key) WHERE NOT r.in_title ORDER BY comments DESC;

-- baseline: does the measure see a brand at all? Comment-analysed long videos (>= 10 comments) whose TITLE names one of
-- these brands: share where the brand is among the top comment words
CREATE TEMP TABLE bl(tok VARCHAR);
INSERT INTO bl VALUES ('aqara'), ('shelly'), ('switchbot'), ('sonoff'), ('roborock'), ('dreame'), ('ecovacs'), ('reolink'), ('eufy'),
  ('ecoflow'), ('zendure'), ('anker'), ('homematic'), ('tado'), ('nuki'), ('ikea'), ('govee'), ('ugreen'), ('withings'), ('netatmo'), ('meross'), ('tuya');
CREATE TEMP TABLE base_t AS
SELECT v.id, v.key, bl.tok, c.data AS cd
FROM analysis_comments_video c JOIN v ON v.id = c.video_id JOIN bl ON contains(lower(v.title), bl.tok)
WHERE NOT v.short AND (c.data->>'commentCount')::BIGINT >= 10;
SELECT count(*) AS title_brand_videos, count(DISTINCT key) AS channels,
       avg((EXISTS (SELECT 1 FROM unnest(from_json(b.cd->'topUnigrams', '["JSON"]')) AS u(x) WHERE contains(lower(u.x->>'phrase'), b.tok))
        OR EXISTS (SELECT 1 FROM unnest(from_json(b.cd->'topEntities', '["JSON"]')) AS u(x) WHERE contains(lower(u.x->>'word'), b.tok))
        OR EXISTS (SELECT 1 FROM unnest(from_json(b.cd->'topBigrams', '["JSON"]')) AS u(x) WHERE contains(lower(u.x->>'phrase'), b.tok)))::INT) AS share_brand_in_comment_top
FROM base_t b;

-- LLM cross-check (comment themes are the model paraphrase of the comments): on all LLM-analysed long videos with the
-- deterministic ad flag, how often do the comment themes, praise, criticism or questions mention the ad itself?
SELECT l.model, count(*) AS ad_videos,
       count(*) FILTER (WHERE regexp_matches(lower(coalesce((l.data->'comments'->'themes')::VARCHAR, '') || (l.data->'comments'->'criticism')::VARCHAR || (l.data->'comments'->'praise')::VARCHAR || (l.data->'comments'->'commonQuestions')::VARCHAR),
                                           '(werbung|werbe|sponsor|gesponsert|rabattcode|gutschein|affiliate|kooperation|bezahlt)')) AS themes_mention_ad,
       count(*) FILTER (WHERE json_array_length(l.data->'comments'->'themes') > 0) AS with_themes
FROM analysis_llm_video l JOIN v ON v.id = l.video_id JOIN flag f ON f.video_id = v.id
WHERE f.ad AND NOT v.short GROUP BY 1 ORDER BY 2 DESC;

-- dead end check: per sponsor name, how many confirmed ad videos with a comment analysis (for "which sponsor makes the comments want to buy")
SELECT r.tok, count(DISTINCT r.id) AS videos, count(DISTINCT r.key) AS channels,
       sum((r.cd->'intents'->>'purchaseIntent')::INT) AS buy_hits, sum((r.cd->>'commentCount')::INT) AS comments
FROM res r GROUP BY 1 ORDER BY videos DESC LIMIT 12;
