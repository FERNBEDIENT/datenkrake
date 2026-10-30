-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-1/sql/01_k01_positions.sql --limit 60
-- K01 (werbung-im-video #1): position of sponsor read vs. subscribe request vs. self-promotion.
-- Own phrase lists (stricter than the researcher's), window = segment + next segment.
CREATE TEMP TABLE lv AS
SELECT v.id, v.key, v.duration_s FROM v
WHERE NOT v.short AND v.duration_s > 60 AND NOT (v.live AND v.duration_s >= 3600)
  AND v.id IN (SELECT DISTINCT video_id FROM transcript_segments);
CREATE TEMP TABLE tw AS
SELECT t.video_id, t.idx, t.start_s,
       lower(t.text || ' ' || coalesce(lead(t.text) OVER (PARTITION BY t.video_id ORDER BY t.idx), '')) AS w
FROM transcript_segments t JOIN lv ON lv.id = t.video_id;
CREATE TEMP TABLE h AS
SELECT video_id, idx, start_s, w,
  regexp_matches(w, 'sponsor (des|dieses) (heutigen )?videos|heutige[nr]? sponsor|video wird (euch |dir )?(heute )?(von \S+ )?(präsentiert|gesponsert|unterstützt)|präsentiert von|gesponsert von|in kooperation mit|werbepartner|bezahlte partnerschaft|kommen wir (jetzt )?(kurz )?zu(m| unserem) sponsor')
    AND NOT regexp_matches(w, 'nicht gesponsert|kein(en)? sponsor|ohne sponsor|nicht präsentiert') AS sp,
  regexp_matches(w, 'abonnier|glocke|daumen (nach oben|hoch)|(ein|einen) like|like da|like und abo|abo und like|abo da') AS abo,
  regexp_matches(w, 'kanalmitglied|patreon|discord|\bsteady\b|\bmerch') AS selfp
FROM tw WHERE regexp_matches(w, 'sponsor|präsentiert|gesponsert|unterstützt|kooperation|werbepartner|partnerschaft|abonnier|glocke|daumen|like|abo|kanalmitglied|patreon|discord|steady|merch');
CREATE TEMP TABLE fk AS
SELECT h.video_id, kind, min(start_s) AS first_s, max(start_s) AS last_s FROM (
  SELECT video_id, start_s, 'sponsor' AS kind FROM h WHERE sp UNION ALL
  SELECT video_id, start_s, 'abo' FROM h WHERE abo UNION ALL
  SELECT video_id, start_s, 'selfpromo' FROM h WHERE selfp) h GROUP BY ALL;
SELECT count(*) AS long_with_transcript, count(DISTINCT key) AS channels FROM lv;
-- core: first hit position in quarters
SELECT kind, count(*) AS videos, count(DISTINCT key) AS channels,
  round(100*avg((first_s/duration_s < 0.25)::INT),1) AS first_q_pct,
  round(100*avg((first_s/duration_s >= 0.25 AND first_s/duration_s < 0.75)::INT),1) AS middle_pct,
  round(100*avg((first_s/duration_s >= 0.75)::INT),1) AS last_q_pct,
  round(100*median(first_s/duration_s),1) AS median_pos_pct,
  round(100*avg((last_s/duration_s >= 0.75)::INT),1) AS any_hit_last_q_pct
FROM fk JOIN lv ON lv.id = fk.video_id GROUP BY 1 ORDER BY 1;
-- per channel (>= 5 videos) for each kind: last-quarter share
SELECT kind, key, count(*) AS videos, round(100*avg((first_s/duration_s >= 0.75)::INT),1) AS last_q_pct
FROM fk JOIN lv ON lv.id = fk.video_id GROUP BY 1,2 HAVING count(*) >= 5 ORDER BY 1, 3 DESC;
-- without the biggest channel per kind
CREATE TEMP TABLE top1 AS SELECT kind, arg_max(key, c) AS top_key FROM (SELECT kind, key, count(*) c FROM fk JOIN lv ON lv.id=fk.video_id GROUP BY 1,2) GROUP BY 1;
SELECT fk.kind, any_value(top_key) AS left_out, count(*) AS videos, count(DISTINCT key) AS channels,
  round(100*avg((first_s/duration_s < 0.25)::INT),1) AS first_q_pct,
  round(100*avg((first_s/duration_s >= 0.75)::INT),1) AS last_q_pct
FROM fk JOIN lv ON lv.id = fk.video_id JOIN top1 USING (kind) WHERE key <> top_key GROUP BY 1 ORDER BY 1;
-- channel-balanced: mean over channels of each channel's last-quarter share (channels >= 3 videos)
SELECT kind, count(*) AS channels, round(100*avg(lq),1) AS mean_channel_last_q_pct, round(100*median(lq),1) AS median_channel_last_q_pct FROM (
  SELECT kind, key, avg((first_s/duration_s >= 0.75)::INT) AS lq FROM fk JOIN lv ON lv.id=fk.video_id GROUP BY 1,2 HAVING count(*) >= 3) GROUP BY 1 ORDER BY 1;
-- independent source: SponsorBlock ranges on long videos of the 39 (start position)
SELECT a.category, count(*) AS segments, count(DISTINCT a.video_id) AS videos, count(DISTINCT v.key) AS channels,
  round(100*avg((a.start_ms/1000.0/v.duration_s >= 0.75)::INT),1) AS last_q_pct,
  round(100*median(a.start_ms/1000.0/v.duration_s),1) AS median_pos_pct
FROM ad_segments a JOIN v ON v.id = a.video_id
WHERE a.source = 'sponsorblock' AND NOT v.short AND v.duration_s > 60 GROUP BY 1 ORDER BY 2 DESC;
-- sample for hand reading: 20 sponsor hits, 20 selfpromo hits (first hits), 10 abo first hits
SELECT 'sponsor' AS kind, lv.key, h.video_id, round(h.start_s) AS s, round(100*h.start_s/lv.duration_s) AS pos, strip_accents(h.w) AS w
FROM h JOIN lv ON lv.id=h.video_id JOIN fk ON fk.video_id=h.video_id AND fk.kind='sponsor' AND fk.first_s=h.start_s WHERE h.sp ORDER BY hash(h.video_id) LIMIT 20;
SELECT 'selfpromo' AS kind, lv.key, h.video_id, round(h.start_s) AS s, round(100*h.start_s/lv.duration_s) AS pos, strip_accents(h.w) AS w
FROM h JOIN lv ON lv.id=h.video_id JOIN fk ON fk.video_id=h.video_id AND fk.kind='selfpromo' AND fk.first_s=h.start_s WHERE h.selfp ORDER BY hash(h.video_id) LIMIT 20;
SELECT 'abo' AS kind, lv.key, h.video_id, round(h.start_s) AS s, round(100*h.start_s/lv.duration_s) AS pos, strip_accents(h.w) AS w
FROM h JOIN lv ON lv.id=h.video_id JOIN fk ON fk.video_id=h.video_id AND fk.kind='abo' AND fk.first_s=h.start_s WHERE h.abo ORDER BY hash(h.video_id) LIMIT 12;
-- the sponsor reads in the last quarter: read them all
SELECT lv.key, h.video_id, round(h.start_s) AS s, round(100*h.start_s/lv.duration_s) AS pos, strip_accents(h.w) AS w
FROM h JOIN lv ON lv.id=h.video_id JOIN fk ON fk.video_id=h.video_id AND fk.kind='sponsor' AND fk.first_s=h.start_s WHERE h.sp AND h.start_s/lv.duration_s >= 0.75 ORDER BY 1;
