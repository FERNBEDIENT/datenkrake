-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/werbung-im-video/sql/06_by_year.sql --limit 80
-- Per publication year: share of long videos (with transcript) that contain each phrase kind,
-- and where the first sponsor opener sits. Plus a precision sample of "nicht gesponsert" hits.
-- Transcript phrase scan, no LLM data.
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
SELECT year(lv.pub_local) AS yr, count(*) AS long_videos, count(DISTINCT lv.key) AS channels,
  round(avg((s.video_id IS NOT NULL)::INT), 3) AS sponsor_share,
  round(avg((c.video_id IS NOT NULL)::INT), 3) AS code_share,
  round(avg((a.video_id IS NOT NULL)::INT), 3) AS abo_share,
  round(avg((n.video_id IS NOT NULL)::INT), 3) AS nicht_gesponsert_share,
  round(avg((p.video_id IS NOT NULL)::INT), 3) AS selfpromo_share
FROM lv
LEFT JOIN hk s ON s.video_id = lv.id AND s.kind = 'sponsor'
LEFT JOIN hk c ON c.video_id = lv.id AND c.kind = 'code'
LEFT JOIN hk a ON a.video_id = lv.id AND a.kind = 'abo'
LEFT JOIN hk n ON n.video_id = lv.id AND n.kind = 'nicht_gesponsert'
LEFT JOIN hk p ON p.video_id = lv.id AND p.kind = 'selfpromo'
GROUP BY 1 ORDER BY 1;
-- abo share by year within channels that have >= 10 long transcribed videos in both 2019-2021 and 2024-2026
CREATE TEMP TABLE ab AS
SELECT lv.key, CASE WHEN year(lv.pub_local) BETWEEN 2019 AND 2021 THEN 'a 2019-21' WHEN year(lv.pub_local) >= 2024 THEN 'b 2024-26' END AS per,
  count(*) AS n, avg((a.video_id IS NOT NULL)::INT) AS abo_share
FROM lv LEFT JOIN hk a ON a.video_id = lv.id AND a.kind = 'abo'
WHERE year(lv.pub_local) BETWEEN 2019 AND 2021 OR year(lv.pub_local) >= 2024 GROUP BY 1, 2;
SELECT x.key, x.n AS n_old, round(x.abo_share, 2) AS old, y.n AS n_new, round(y.abo_share, 2) AS new
FROM ab x JOIN ab y ON x.key = y.key AND x.per = 'a 2019-21' AND y.per = 'b 2024-26' WHERE x.n >= 10 AND y.n >= 10 ORDER BY x.key;
SELECT count(*) AS channels, count(*) FILTER (WHERE y.abo_share < x.abo_share) AS fewer_now, round(median(x.abo_share), 3) AS med_old, round(median(y.abo_share), 3) AS med_new
FROM ab x JOIN ab y ON x.key = y.key AND x.per = 'a 2019-21' AND y.per = 'b 2024-26' WHERE x.n >= 10 AND y.n >= 10;
-- precision sample "nicht gesponsert"
SELECT lv.key, hits.video_id, round(hits.start_s) AS s, strip_accents(hits.w) AS w FROM hits JOIN lv ON lv.id = hits.video_id WHERE no_sp ORDER BY hash(hits.video_id, hits.idx) LIMIT 40;
