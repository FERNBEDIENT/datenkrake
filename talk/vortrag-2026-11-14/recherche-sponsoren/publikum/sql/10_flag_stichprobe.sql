-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/publikum/sql/10_flag_stichprobe.sql --limit 40
-- Precision spot check of the spoken ad flag: 30 random flagged long videos (hash order), first matching context each, plus SponsorBlock.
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

SELECT ch.title AS channel, f.video_id, f.sponsorblock,
       (SELECT substr(t, 1, 160) FROM sp_hit h WHERE h.video_id = f.video_id AND h.pos_ad AND NOT h.neg ORDER BY h.idx LIMIT 1) AS first_context
FROM flag f JOIN v ON v.id = f.video_id JOIN ch ON ch.key = f.key
WHERE f.ad AND NOT v.short ORDER BY hash(f.video_id) LIMIT 30;
