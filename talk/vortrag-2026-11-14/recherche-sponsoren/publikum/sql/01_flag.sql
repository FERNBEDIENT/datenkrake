-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/publikum/sql/01_flag.sql --limit 60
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

-- how many videos carry which flag (all 39 channels, all years)
SELECT count(*) AS videos, count(*) FILTER (WHERE has_transcript) AS with_transcript,
       count(*) FILTER (WHERE ad) AS ad, count(*) FILTER (WHERE code) AS code, count(*) FILTER (WHERE ad OR code) AS ad_or_code,
       count(*) FILTER (WHERE sponsorblock) AS sponsorblock, count(*) FILTER (WHERE sponsorblock AND NOT has_transcript) AS sb_without_transcript,
       count(*) FILTER (WHERE said_unsponsored) AS said_unsponsored,
       count(DISTINCT key) FILTER (WHERE ad) AS channels_with_ad
FROM flag;

-- cross-check against SponsorBlock where both exist
SELECT sponsorblock, (SELECT count(*) FROM sp_hit WHERE video_id = f.video_id AND pos_ad AND NOT neg) > 0 AS spoken_ad, count(*) AS n
FROM flag f WHERE has_transcript AND video_id IN (SELECT video_id FROM video_ad_segments) GROUP BY ALL ORDER BY ALL;

-- cross-check against the LLM (videoStats.hasSponsor), for videos with a transcript and an LLM row
SELECT l.model, f.ad, (l.data->'videoStats'->>'hasSponsor')::BOOLEAN AS llm_has_sponsor, count(*) AS n
FROM flag f JOIN analysis_llm_video l ON l.video_id = f.video_id
WHERE f.has_transcript GROUP BY ALL ORDER BY ALL;

-- the comment-analysed subset (analysis_comments_video), which is what the audience comparison uses
SELECT count(*) AS videos, count(*) FILTER (WHERE f.has_transcript) AS with_transcript,
       count(*) FILTER (WHERE f.ad) AS ad, count(*) FILTER (WHERE f.code) AS code, count(*) FILTER (WHERE f.ad OR f.code) AS ad_or_code,
       count(*) FILTER (WHERE f.said_unsponsored) AS said_unsponsored,
       min(v.pub_local) AS first_pub, max(v.pub_local) AS last_pub
FROM analysis_comments_video c JOIN flag f ON f.video_id = c.video_id JOIN v ON v.id = c.video_id;

-- per channel: comment-analysed long videos with transcript, ad vs not
SELECT ch.title, count(*) AS n, count(*) FILTER (WHERE f.ad) AS ad, count(*) FILTER (WHERE f.code AND NOT f.ad) AS code_only,
       count(*) FILTER (WHERE NOT f.ad AND NOT f.code) AS neither
FROM analysis_comments_video c JOIN flag f ON f.video_id = c.video_id JOIN v ON v.id = c.video_id JOIN ch ON ch.key = v.key
WHERE f.has_transcript AND NOT v.short
GROUP BY ALL ORDER BY ad DESC, n DESC;
