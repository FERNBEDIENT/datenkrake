-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/werbung-im-video/sql/02_phrase_positions.sql --limit 80
-- Where in a long video do sponsor reads, discount codes, like/subscribe reminders and
-- self-promotion start? Deterministic transcript phrase scan (no LLM data).
-- Long videos only (duration_s known), no livestreams/premieres over 1 h.
-- One hit per video and kind = the first hit. Position = start_s / duration_s.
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
-- base: long videos with transcript
SELECT count(*) AS long_with_transcript, count(DISTINCT key) AS channels FROM lv;
-- per kind: videos, channels, biggest channel share, median start s, median position
SELECT kind, count(*) AS videos, count(DISTINCT lv.key) AS channels,
  max(c) / count(*) AS top_channel_share,
  median(first_s) AS med_start_s, round(median(first_s / duration_s), 3) AS med_pos,
  round(quantile_cont(first_s / duration_s, 0.25), 3) AS q25, round(quantile_cont(first_s / duration_s, 0.75), 3) AS q75,
  round(avg((first_s / duration_s < 0.1)::INT), 3) AS share_first_10pct,
  round(avg((first_s / duration_s >= 0.9)::INT), 3) AS share_last_10pct
FROM hk JOIN lv ON lv.id = hk.video_id
JOIN (SELECT kind AS k2, lv.key AS k3, count(*) AS c FROM hk JOIN lv ON lv.id = hk.video_id GROUP BY 1, 2) cc ON cc.k2 = hk.kind AND cc.k3 = lv.key
GROUP BY kind ORDER BY videos DESC;
-- 10 % bins of the first hit, per kind (the strip picture)
SELECT kind, least(floor(first_s / duration_s * 10), 9)::INT * 10 AS bin_pct, count(*) AS videos
FROM hk JOIN lv ON lv.id = hk.video_id GROUP BY ALL ORDER BY kind, bin_pct;
-- self-promotion vs sponsor: first-hit position split into first quarter / middle / last quarter
SELECT kind, count(*) AS videos,
  round(avg((first_s / duration_s < 0.25)::INT), 3) AS first_quarter,
  round(avg((first_s / duration_s >= 0.25 AND first_s / duration_s < 0.75)::INT), 3) AS middle,
  round(avg((first_s / duration_s >= 0.75)::INT), 3) AS last_quarter
FROM hk JOIN lv ON lv.id = hk.video_id GROUP BY 1 ORDER BY 1;
-- robustness: sponsor opener position per channel (channels with >= 5 videos)
SELECT lv.key, count(*) AS videos, round(median(first_s / duration_s), 3) AS med_pos, median(first_s) AS med_s
FROM hk JOIN lv ON lv.id = hk.video_id WHERE kind = 'sponsor' GROUP BY 1 HAVING count(*) >= 5 ORDER BY 2 DESC;
-- robustness: every kind without its biggest channel
CREATE TEMP TABLE topch AS
SELECT kind, arg_max(key, c) AS top_key FROM (SELECT hk.kind, lv.key, count(*) AS c FROM hk JOIN lv ON lv.id = hk.video_id GROUP BY 1, 2) GROUP BY 1;
SELECT hk.kind, any_value(t.top_key) AS left_out, count(*) AS videos, count(DISTINCT lv.key) AS channels,
  round(median(first_s / duration_s), 3) AS med_pos,
  round(avg((first_s / duration_s < 0.25)::INT), 3) AS first_quarter,
  round(avg((first_s / duration_s >= 0.75)::INT), 3) AS last_quarter
FROM hk JOIN lv ON lv.id = hk.video_id JOIN topch t ON t.kind = hk.kind AND t.top_key <> lv.key
GROUP BY 1 ORDER BY 1;
-- sample of opener hits for a precision check (40 random ones; accents stripped for the console)
SELECT lv.key, hits.video_id, round(hits.start_s) AS s, strip_accents(hits.w) AS w FROM hits JOIN lv ON lv.id = hits.video_id WHERE sp_open ORDER BY hash(hits.video_id, hits.idx) LIMIT 40;
