-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/publikum/sql/02_reaktion_pro_aufruf.sql --limit 60
-- Comments and likes per 1,000 views: videos with a spoken ad (or SponsorBlock sponsor segment) against the same channel
-- other videos from the same calendar year. Long videos only (no Shorts, no streams/premieres), published before 24.08.2026
-- (YouTube view-count change), with a transcript (the flag needs one). Comments = comment_counts.total_fetched
-- (all collected comments incl. replies), views = highest view count seen (vmax), likes = latest like count.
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

CREATE TEMP TABLE base AS
SELECT v.id, v.key, year(v.pub_local) AS y, f.ad, f.code,
       m.views, m.likes, cc.total_fetched AS comments,
       cc.total_fetched * 1000.0 / m.views AS c_per_k,
       CASE WHEN m.likes > 0 THEN m.likes * 1000.0 / m.views END AS l_per_k
FROM v JOIN flag f ON f.video_id = v.id
JOIN vmax m ON m.video_id = v.id
JOIN comment_counts cc ON cc.video_id = v.id
WHERE NOT v.short AND NOT v.live AND f.has_transcript
  AND v.pub_local < TIMESTAMP '2026-08-24' AND m.views >= 500
  AND NOT coalesce(cc.comments_disabled, false) AND cc.total_fetched IS NOT NULL;

-- reference = median of the same channel videos without ad and without spoken code in the same year (cells with >= 5 such videos)
CREATE TEMP TABLE ref AS
SELECT key, y, count(*) AS n_ref, median(c_per_k) AS c_ref, median(l_per_k) AS l_ref
FROM base WHERE NOT ad AND NOT code GROUP BY 1, 2 HAVING count(*) >= 5;

CREATE TEMP TABLE cmp AS
SELECT b.*, r.n_ref, r.c_ref, r.l_ref, b.c_per_k / nullif(r.c_ref, 0) AS c_ratio, b.l_per_k / nullif(r.l_ref, 0) AS l_ratio
FROM base b JOIN ref r USING (key, y) WHERE b.ad;

-- overall: ad videos against their channel-year reference
SELECT count(*) AS ad_videos, count(DISTINCT key) AS channels, min(y) AS from_year, max(y) AS to_year,
       median(c_ratio) AS median_comment_ratio, avg((c_ratio > 1)::INT) AS share_more_comments,
       count(l_ratio) AS with_likes, median(l_ratio) AS median_like_ratio, avg((l_ratio > 1)::INT) FILTER (WHERE l_ratio IS NOT NULL) AS share_more_likes
FROM cmp;

-- the same per channel (cell sizes!)
SELECT ch.title, count(*) AS ad_videos, sum(n_ref) / count(*) AS avg_ref_n,
       median(c_ratio) AS med_comment_ratio, avg((c_ratio > 1)::INT) AS share_more_comments,
       median(l_ratio) AS med_like_ratio, avg((l_ratio > 1)::INT) FILTER (WHERE l_ratio IS NOT NULL) AS share_more_likes
FROM cmp JOIN ch USING (key) GROUP BY 1 ORDER BY ad_videos DESC;

-- without the biggest ad channel, to see whether one channel carries the result
SELECT count(*) AS ad_videos, median(c_ratio) AS median_comment_ratio, avg((c_ratio > 1)::INT) AS share_more_comments,
       median(l_ratio) AS median_like_ratio, avg((l_ratio > 1)::INT) FILTER (WHERE l_ratio IS NOT NULL) AS share_more_likes
FROM cmp WHERE key <> (SELECT key FROM cmp GROUP BY key ORDER BY count(*) DESC LIMIT 1);

-- spoken code without ad phrase, same comparison
SELECT count(*) AS code_videos, median(b.c_per_k / r.c_ref) AS median_comment_ratio, avg((b.c_per_k > r.c_ref)::INT) AS share_more_comments,
       median(b.l_per_k / r.l_ref) AS median_like_ratio
FROM base b JOIN ref r USING (key, y) WHERE b.code AND NOT b.ad;

-- cap check: videos at or above 500 collected comments
SELECT ad, count(*) AS n, count(*) FILTER (WHERE comments >= 500) AS ge500 FROM base GROUP BY 1;

-- robustness: drop videos at the collection cap (500+ collected comments) on both sides
CREATE TEMP TABLE ref2 AS
SELECT key, y, median(c_per_k) AS c_ref, median(l_per_k) AS l_ref
FROM base WHERE NOT ad AND NOT code AND comments < 500 GROUP BY 1, 2 HAVING count(*) >= 5;
SELECT count(*) AS ad_videos, median(b.c_per_k / r.c_ref) AS median_comment_ratio, median(b.l_per_k / r.l_ref) AS median_like_ratio,
       avg((b.l_per_k > r.l_ref)::INT) AS share_more_likes
FROM base b JOIN ref2 r USING (key, y) WHERE b.ad AND b.comments < 500;

-- videos where the creator says the video is NOT sponsored, same comparison
SELECT count(*) AS said_unsponsored_videos, count(DISTINCT b.key) AS channels,
       median(b.c_per_k / r.c_ref) AS median_comment_ratio, median(b.l_per_k / r.l_ref) AS median_like_ratio,
       avg((b.l_per_k > r.l_ref)::INT) AS share_more_likes
FROM base b JOIN ref r USING (key, y) JOIN flag f ON f.video_id = b.id WHERE f.said_unsponsored;
