-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/publikum/sql/03_absichten_werbung.sql --limit 80
-- Comment intents (keyword search in analysis_comments_video, hits per 100 collected comments, creator replies included)
-- on long videos with a spoken ad (or SponsorBlock sponsor segment) against the same channel and its other videos.
-- Indirect standardisation: expected hits = comments of each ad video x hit rate of the same channel videos without ad and code.
-- All comment-analysed videos were published before 24.08.2026 (long ones up to 22.07.2026).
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

CREATE TEMP TABLE cv AS
SELECT v.id, v.key, year(v.pub_local) AS y, f.ad, f.code,
       (c.data->>'commentCount')::BIGINT AS comments,
       (c.data->>'questionCount')::BIGINT AS questions,
       (c.data->>'creatorReplies')::BIGINT AS creator_replies,
       (c.data->>'heartedCount')::BIGINT AS hearted,
       (c.data->'sentiment'->>'positive')::BIGINT AS pos_words,
       (c.data->'sentiment'->>'negative')::BIGINT AS neg_words,
       c.data->'intents' AS intents
FROM analysis_comments_video c JOIN v ON v.id = c.video_id JOIN flag f ON f.video_id = v.id
WHERE NOT v.short AND f.has_transcript AND (c.data->>'commentCount')::BIGINT > 0;

CREATE TEMP TABLE cvl AS
SELECT id, key, y, ad, code, comments, u.k AS intent, (intents->>u.k)::BIGINT AS hits
FROM cv, unnest(['purchaseIntent','productInquiry','howToQuestion','gratitude','praise','disappointment','contentRequest','comparison','correction','affiliation']) AS u(k)
UNION ALL SELECT id, key, y, ad, code, comments, 'questionMark', questions FROM cv
UNION ALL SELECT id, key, y, ad, code, comments, 'creatorReply', creator_replies FROM cv
UNION ALL SELECT id, key, y, ad, code, comments, 'hearted', hearted FROM cv;

CREATE TEMP TABLE rate AS
SELECT key, intent, sum(hits)::DOUBLE / sum(comments) AS r, count(*) AS n_ref, sum(comments) AS c_ref
FROM cvl WHERE NOT ad AND NOT code GROUP BY 1, 2 HAVING count(*) >= 5;

-- overall observed / expected per intent, ad videos only, channels with >= 5 reference videos
SELECT x.intent, count(*) AS ad_videos, count(DISTINCT x.key) AS channels, sum(x.comments) AS ad_comments,
       sum(x.hits) AS observed, sum(x.comments * r.r) AS expected, sum(x.hits) / sum(x.comments * r.r) AS obs_exp,
       sum(x.hits) * 100.0 / sum(x.comments) AS ad_per_100
FROM cvl x JOIN rate r USING (key, intent) WHERE x.ad GROUP BY 1 ORDER BY obs_exp DESC;

-- per channel for the intents that matter, cells with >= 10 ad videos
SELECT ch.title, x.intent, count(*) AS ad_videos, max(r.n_ref) AS ref_videos,
       sum(x.hits) * 100.0 / sum(x.comments) AS ad_per_100, max(r.r) * 100 AS ref_per_100,
       sum(x.hits) / sum(x.comments * r.r) AS obs_exp
FROM cvl x JOIN rate r USING (key, intent) JOIN ch USING (key)
WHERE x.ad AND x.intent IN ('purchaseIntent','productInquiry','howToQuestion','gratitude','praise','disappointment','questionMark','creatorReply')
GROUP BY 1, 2 HAVING count(*) >= 10 ORDER BY 2, 1;

-- the same without the channel with most ad videos
SELECT x.intent, count(*) AS ad_videos, sum(x.hits) / sum(x.comments * r.r) AS obs_exp
FROM cvl x JOIN rate r USING (key, intent)
WHERE x.ad AND x.key <> (SELECT key FROM cv WHERE ad GROUP BY key ORDER BY count(*) DESC LIMIT 1)
GROUP BY 1 ORDER BY obs_exp DESC;

-- spoken code (no ad phrase) videos, same comparison
SELECT x.intent, count(*) AS code_videos, count(DISTINCT x.key) AS channels, sum(x.hits) / sum(x.comments * r.r) AS obs_exp
FROM cvl x JOIN rate r USING (key, intent) WHERE x.code AND NOT x.ad GROUP BY 1 ORDER BY obs_exp DESC;
