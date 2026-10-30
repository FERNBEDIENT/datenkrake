-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/werbung-im-video/sql/04_shorts_vs_long.sql --limit 80
-- Shorts vs long videos: share with a spoken sponsor opener, discount code, like/subscribe
-- reminder, self-promotion, "not sponsored" (transcript phrase scan, no LLM), and the LLM
-- adSegments share as a cross-check within claude-haiku-5-5 only.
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
-- all videos with a transcript; Shorts length from the transcript end
CREATE TEMP TABLE av AS
SELECT v.id, v.key, v.short, coalesce(v.duration_s, t.tlen) AS len
FROM v JOIN (SELECT video_id, max(start_s + duration_s) AS tlen, count(*) AS nseg FROM transcript_segments GROUP BY 1) t ON t.video_id = v.id
WHERE NOT (v.live AND coalesce(v.duration_s, 0) >= 3600);
SELECT short, count(*) AS videos, count(DISTINCT key) AS channels, median(len) AS med_len_s FROM av GROUP BY 1;
SELECT av.short, k.kind, count(*) AS videos, count(DISTINCT av.key) AS channels,
  round(count(*) / any_value(n.n), 4) AS share
FROM hk k JOIN av ON av.id = k.video_id JOIN (SELECT short, count(*) AS n FROM av GROUP BY 1) n ON n.short = av.short
GROUP BY ALL ORDER BY kind, short;
-- Shorts with a sponsor opener or a code: who and what
SELECT av.key, av.id, round(h.start_s) AS s, round(av.len) AS len, strip_accents(h.w) AS w FROM hits h JOIN av ON av.id = h.video_id
WHERE av.short AND (h.sp_open OR h.code) ORDER BY 1, 2, 3;
-- LLM cross-check (sorting only): share of analysed videos with >= 1 adSegment whose sponsor is not
-- Amazon/own product, claude-haiku-5-5 only, all videos of the 39 (with or without transcript)
CREATE TEMP TABLE la AS
SELECT v.id, v.short, a.model,
  (SELECT count(*) FROM (SELECT unnest(from_json(a.data->'adSegments', '["json"]')) AS s) x
    WHERE coalesce(s->>'isOwnProduct', 'false') <> 'true' AND lower(coalesce(s->>'sponsor', '')) NOT IN ('', 'amazon')) AS n_ads
FROM analysis_llm_video a JOIN v ON v.id = a.video_id
WHERE NOT (v.live AND coalesce(v.duration_s, 0) >= 3600);
SELECT model, short, count(*) AS analysed, count(*) FILTER (WHERE n_ads > 0) AS with_ad, round(avg((n_ads > 0)::INT), 4) AS share
FROM la GROUP BY ALL ORDER BY 1, 2;
