-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/werbung-im-video/sql/07_trend_within_channel.sql --limit 80
-- Is the rise of spoken discount codes / sponsor openers and the fall of the like/subscribe ask
-- a change within channels, or just new channels joining? Same channel, 2021-2023 vs 2025-2026,
-- channels with >= 10 long transcribed videos in both periods. Plus a stricter
-- "selbst gekauft / nicht gesponsert" pattern with its positions. Transcript scan, no LLM data.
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
CREATE TEMP TABLE per AS
SELECT lv.key, CASE WHEN year(lv.pub_local) BETWEEN 2021 AND 2023 THEN 'a' WHEN year(lv.pub_local) >= 2025 THEN 'b' END AS p,
  count(*) AS n,
  avg((s.video_id IS NOT NULL)::INT) AS sponsor_share,
  avg((c.video_id IS NOT NULL)::INT) AS code_share,
  avg((a.video_id IS NOT NULL)::INT) AS abo_share
FROM lv
LEFT JOIN hk s ON s.video_id = lv.id AND s.kind = 'sponsor'
LEFT JOIN hk c ON c.video_id = lv.id AND c.kind = 'code'
LEFT JOIN hk a ON a.video_id = lv.id AND a.kind = 'abo'
WHERE year(lv.pub_local) BETWEEN 2021 AND 2023 OR year(lv.pub_local) >= 2025 GROUP BY 1, 2;
SELECT x.key, x.n AS n_2123, y.n AS n_2526,
  round(x.code_share, 3) AS code_2123, round(y.code_share, 3) AS code_2526,
  round(x.sponsor_share, 3) AS sp_2123, round(y.sponsor_share, 3) AS sp_2526,
  round(x.abo_share, 3) AS abo_2123, round(y.abo_share, 3) AS abo_2526
FROM per x JOIN per y ON x.key = y.key AND x.p = 'a' AND y.p = 'b' WHERE x.n >= 10 AND y.n >= 10 ORDER BY 1;
SELECT count(*) AS channels,
  count(*) FILTER (WHERE y.code_share > x.code_share) AS code_up, count(*) FILTER (WHERE y.code_share < x.code_share) AS code_down,
  count(*) FILTER (WHERE y.sponsor_share > x.sponsor_share) AS sp_up, count(*) FILTER (WHERE y.sponsor_share < x.sponsor_share) AS sp_down,
  count(*) FILTER (WHERE y.abo_share > x.abo_share) AS abo_up, count(*) FILTER (WHERE y.abo_share < x.abo_share) AS abo_down,
  round(median(x.abo_share), 3) AS abo_med_2123, round(median(y.abo_share), 3) AS abo_med_2526,
  round(median(x.code_share), 3) AS code_med_2123, round(median(y.code_share), 3) AS code_med_2526,
  round(sum(x.code_share * x.n) / sum(x.n), 3) AS code_pooled_2123, round(sum(y.code_share * y.n) / sum(y.n), 3) AS code_pooled_2526,
  round(sum(x.abo_share * x.n) / sum(x.n), 3) AS abo_pooled_2123, round(sum(y.abo_share * y.n) / sum(y.n), 3) AS abo_pooled_2526
FROM per x JOIN per y ON x.key = y.key AND x.p = 'a' AND y.p = 'b' WHERE x.n >= 10 AND y.n >= 10;
-- stricter "selbst gekauft / nicht gesponsert": no ad-blocker talk, no "nicht selbst gekauft", no hypotheticals
CREATE TEMP TABLE sg AS
SELECT h.video_id, h.start_s, h.w, lv.key, lv.duration_s FROM hits h JOIN lv ON lv.id = h.video_id
WHERE regexp_matches(h.w, 'nicht gesponsert|nicht gesponsort|kein(en)? sponsor(ing)?\b|(selbst|selber) (gekauft|bezahlt)')
  AND NOT regexp_matches(h.w, 'nicht (selbst|selber) (gekauft|bezahlt)|gekauft hätte|gekauft hatte|bezahlt hätte');
SELECT count(DISTINCT video_id) AS videos, count(DISTINCT key) AS channels,
  round(count(DISTINCT video_id) / (SELECT count(*) FROM lv), 4) AS share_of_long,
  max(c) AS top_channel_videos
FROM sg, (SELECT max(c) AS c FROM (SELECT key, count(DISTINCT video_id) AS c FROM sg GROUP BY 1));
SELECT round(avg((f / d < 0.1)::INT), 3) AS first_10pct, round(avg((f / d < 0.25)::INT), 3) AS first_quarter, round(median(f), 1) AS med_s, count(*) AS videos
FROM (SELECT video_id, min(start_s) AS f, any_value(duration_s) AS d FROM sg GROUP BY 1);
SELECT key, video_id, round(start_s) AS s, strip_accents(w) AS w FROM sg ORDER BY hash(video_id, start_s) LIMIT 25;
