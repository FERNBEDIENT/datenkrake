-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/werbung-im-video/sql/05_timing_and_length.sql --limit 60
-- When does the sponsor read start in minutes, depending on video length, and how long is it?
-- Transcript phrase scan (no LLM) + SponsorBlock ranges on the 39. LLM approxSeconds only as a
-- cross-check within claude-haiku-5-5 (last statement).
-- ---- phrase scan (same block in every file that needs it) ----
-- window = transcript segment + next segment, lowercased; 39 kiosk channels only
CREATE TEMP TABLE tw AS
SELECT t.video_id, t.idx, t.start_s, lower(t.text || ' ' || coalesce(lead(t.text) OVER (PARTITION BY t.video_id ORDER BY t.idx), '')) AS w
FROM transcript_segments t JOIN v ON v.id = t.video_id;
CREATE TEMP TABLE hits AS
SELECT video_id, idx, start_s, w,
  -- a sponsor read starts
  regexp_matches(w, '(video|folge|zusammenfassung) wird (dir |euch |ihnen )?(heute )?(von [a-z0-9äöü\-]+ )?(präsentiert|unterstützt|gesponsert|gesponsort)|sponsor (dieses|des heutigen|des|vom heutigen|von diesem|heutigen) (video|folge|stream)|heutige[nr]? (video)?(sponsor|partner)\b|partner (des|dieses|von diesem) (heutigen )?videos|gesponsert von|gesponsort von|werbepartner|bezahlte partnerschaft|(für|fürs) (das )?sponsoring|kommen wir (jetzt )?(noch )?(kurz )?zu(m| unserem)? (sponsor|partner)|werbeblock\b|werbeslot|kurze[rn]? werbung|kleine[rn]? werbung|werbepause')
    AND NOT regexp_matches(w, 'kein(en)? (sponsor|werbung)|nicht gesponsert|nicht gesponsort|ohne sponsor') AS sp_open,
  -- "this is not sponsored"
  regexp_matches(w, 'kein(en|e)? (sponsor|sponsoring|werbung|kooperation)|nicht gesponsert|nicht gesponsort|ohne sponsor|unbezahlt|nicht bezahlt|selbst gekauft|selbst bezahlt|selber gekauft|selber bezahlt') AS no_sp,
  -- discount code
  regexp_matches(w, 'rabattcode|rabatt code|gutscheincode|gutschein code|mit (dem|meinem|unserem) code|code [a-z0-9]+ (bekommt|bekommst|erhaltet|erhältst|spart|sparst|gibt)') AS code,
  -- like / subscribe / bell
  regexp_matches(w, 'abonnier|glocke|daumen (nach oben|hoch)|like da|(ein|einen) like|like und abo|abo und like|abo da') AS abo,
  -- self-promotion: membership, Patreon, Steady, merch, Discord
  regexp_matches(w, 'kanalmitglied|mitglied (werden|wirst|im kanal)|patreon|steady|buy me a coffee|kaffee (spendier|ausgeben)|merch|discord') AS selfp,
  -- back to the video after a read
  regexp_matches(w, 'zurück zum (video|thema)|zurück zu (unserem|meinem) (video|thema)|weiter (geht.?s )?mit dem video|jetzt aber zurück|und jetzt zurück') AS back
FROM tw WHERE regexp_matches(w, 'sponsor|präsentiert|unterstützt|gesponsert|gesponsort|werbe|werbung|partner|bezahlt|gekauft|code|abonnier|glocke|daumen|like|abo da|mitglied|patreon|steady|coffee|kaffee|merch|discord|zurück|weiter');
-- one row per video and kind: first hit, number of hit windows
CREATE TEMP TABLE hk AS
SELECT video_id, kind, min(start_s) AS first_s, count(*) AS n_hits FROM (
  SELECT video_id, start_s, 'sponsor' AS kind FROM hits WHERE sp_open UNION ALL
  SELECT video_id, start_s, 'nicht_gesponsert' FROM hits WHERE no_sp UNION ALL
  SELECT video_id, start_s, 'code' FROM hits WHERE code UNION ALL
  SELECT video_id, start_s, 'abo' FROM hits WHERE abo UNION ALL
  SELECT video_id, start_s, 'selfpromo' FROM hits WHERE selfp UNION ALL
  SELECT video_id, start_s, 'back' FROM hits WHERE back) GROUP BY ALL;
-- long videos with a transcript (premieres/livestreams over 1 h left out)
CREATE TEMP TABLE lv AS
SELECT v.id, v.key, v.duration_s, v.pub_local FROM v
WHERE NOT v.short AND v.duration_s > 60 AND NOT (v.live AND v.duration_s >= 3600)
  AND v.id IN (SELECT DISTINCT video_id FROM transcript_segments);
-- ---- end of phrase scan ----
-- start of the first sponsor opener by video length
SELECT CASE WHEN duration_s < 600 THEN 'a <10 min' WHEN duration_s < 1200 THEN 'b 10-20 min' WHEN duration_s < 1800 THEN 'c 20-30 min' ELSE 'd >=30 min' END AS len,
  count(*) AS videos, count(DISTINCT lv.key) AS channels, median(first_s) AS med_start_s, round(median(first_s / duration_s), 3) AS med_pos,
  round(avg((first_s < 180)::INT), 3) AS share_first_3min
FROM hk JOIN lv ON lv.id = hk.video_id WHERE kind = 'sponsor' GROUP BY 1 ORDER BY 1;
SELECT count(*) AS videos, median(first_s) AS med_start_s, round(avg((first_s < 60)::INT), 3) AS share_first_min,
  round(avg((first_s < 120)::INT), 3) AS share_first_2min, round(avg((first_s < 300)::INT), 3) AS share_first_5min,
  round(corr(first_s, duration_s), 3) AS corr_start_len
FROM hk JOIN lv ON lv.id = hk.video_id WHERE kind = 'sponsor';
-- SponsorBlock ranges on the 39, long videos: length per category
SELECT a.category, count(*) AS segs, count(DISTINCT a.video_id) AS videos, count(DISTINCT v.key) AS channels,
  count(*) FILTER (WHERE v.key = 'spiel_und_zeug') AS suz_segs,
  round(median((a.end_ms - a.start_ms) / 1000.0), 1) AS med_len_s,
  round(quantile_cont((a.end_ms - a.start_ms) / 1000.0, 0.25), 1) AS q25, round(quantile_cont((a.end_ms - a.start_ms) / 1000.0, 0.75), 1) AS q75,
  round(median(a.start_ms / 1000.0 / v.duration_s), 3) AS med_pos
FROM ad_segments a JOIN v ON v.id = a.video_id WHERE a.source = 'sponsorblock' AND NOT v.short
GROUP BY 1 ORDER BY 2 DESC;
SELECT v.key, count(*) AS segs, round(median((a.end_ms - a.start_ms) / 1000.0), 1) AS med_len_s, round(median(a.start_ms / 1000.0), 0) AS med_start_s
FROM ad_segments a JOIN v ON v.id = a.video_id WHERE a.source = 'sponsorblock' AND a.category = 'sponsor' AND NOT v.short GROUP BY 1 ORDER BY 2 DESC;
-- share of runtime: sponsor time per sponsored video (SponsorBlock)
SELECT count(*) AS videos, round(median(sp_s), 1) AS med_sponsor_s, round(median(sp_s / duration_s), 4) AS med_share_runtime
FROM (SELECT a.video_id, sum((a.end_ms - a.start_ms) / 1000.0) AS sp_s, any_value(v.duration_s) AS duration_s
      FROM ad_segments a JOIN v ON v.id = a.video_id WHERE a.source = 'sponsorblock' AND a.category = 'sponsor' AND NOT v.short GROUP BY 1);
-- opener -> "zurück zum Video" in the same video, within 4 minutes after the opener
SELECT count(*) AS pairs, count(DISTINCT key) AS channels, median(gap) AS med_gap_s, quantile_cont(gap, 0.25) AS q25, quantile_cont(gap, 0.75) AS q75
FROM (SELECT o.video_id, lv.key, min(b.start_s) - o.first_s AS gap
      FROM hk o JOIN lv ON lv.id = o.video_id JOIN hits b ON b.video_id = o.video_id AND b.back AND b.start_s > o.first_s AND b.start_s < o.first_s + 240
      WHERE o.kind = 'sponsor' GROUP BY 1, 2, o.first_s);
-- LLM cross-check (sorting only): approxSeconds of adSegments with a time, claude-haiku-5-5, long videos
SELECT a.model, count(*) AS segs, count(DISTINCT a.video_id) AS videos, median((s->>'approxSeconds')::DOUBLE) AS med_approx_s,
  round(avg((s->>'placement' = 'pre-roll')::INT), 3) AS pre, round(avg((s->>'placement' = 'mid-roll')::INT), 3) AS mid,
  round(avg((s->>'placement' = 'post-roll')::INT), 3) AS post, round(avg((s->>'placement' = 'integrated')::INT), 3) AS integrated
FROM analysis_llm_video a JOIN lv ON lv.id = a.video_id, unnest(from_json(a.data->'adSegments', '["json"]')) AS u(s)
WHERE coalesce(s->>'isOwnProduct', 'false') <> 'true' AND lower(coalesce(s->>'sponsor', '')) NOT IN ('', 'amazon')
  AND (s->>'approxSeconds')::DOUBLE > 0
GROUP BY 1 ORDER BY 2 DESC;
