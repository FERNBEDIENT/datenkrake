-- method: Gesprochene Stichworte in den Transkripten langer Videos (ohne Shorts, ohne Livestreams und Premieren ab einer Stunde), je Video die erste Fundstelle als Anteil der Laufzeit. Sponsor-Ansage = „dieses Video wird unterstützt von“, „Sponsor des heutigen Videos“, „heutiger Partner“, „gesponsert von“, „kommen wir zum Sponsor“ und Ähnliches, ohne „nicht gesponsert“; Abo-Bitte = „abonnieren“, „Glocke“, „Daumen nach oben“, „ein Like“ und Ähnliches. Fenster: eine Untertitelzeile und die nächste. Die Sponsor-Liste findet nur angesagte Werbung und nicht jeden Werbeblock; die Zahlen sagen also, wo die Ansage kommt, nicht wie oft es Werbung gibt.
CREATE TEMP TABLE _lv AS
SELECT v.id, v.key, v.duration_s FROM v
WHERE NOT v.short AND v.duration_s > 60 AND NOT (v.live AND v.duration_s >= 3600)
  AND v.id IN (SELECT DISTINCT video_id FROM transcript_segments);
CREATE TEMP TABLE _tw AS
SELECT t.video_id, t.start_s,
       lower(t.text || ' ' || coalesce(lead(t.text) OVER (PARTITION BY t.video_id ORDER BY t.idx), '')) AS w
FROM transcript_segments t JOIN _lv ON _lv.id = t.video_id;
CREATE TEMP TABLE _hit AS
SELECT video_id, start_s,
  regexp_matches(w, '(video|folge|zusammenfassung) wird (dir |euch |ihnen )?(heute )?(von [a-z0-9äöü\-]+ )?(präsentiert|unterstützt|gesponsert|gesponsort)|sponsor (dieses|des heutigen|des|vom heutigen|von diesem|heutigen) (video|folge|stream)|heutige[nr]? (video)?(sponsor|partner)\b|partner (des|dieses|von diesem) (heutigen )?videos|gesponsert von|gesponsort von|werbepartner|bezahlte partnerschaft|(für|fürs) (das )?sponsoring|kommen wir (jetzt )?(noch )?(kurz )?zu(m| unserem)? (sponsor|partner)|werbeblock\b|werbeslot|kurze[rn]? werbung|kleine[rn]? werbung|werbepause')
    AND NOT regexp_matches(w, 'kein(en)? (sponsor|werbung)|nicht gesponsert|nicht gesponsort|ohne sponsor') AS sponsor,
  regexp_matches(w, 'abonnier|glocke|daumen (nach oben|hoch)|like da|(ein|einen) like|like und abo|abo und like|abo da') AS abo
FROM _tw
WHERE regexp_matches(w, 'sponsor|präsentiert|unterstützt|gesponsert|gesponsort|werbe|werbung|partner|abonnier|glocke|daumen|like|abo da');
CREATE TEMP TABLE _first AS
SELECT h.video_id, h.kind, min(h.start_s) / any_value(_lv.duration_s) AS pos, min(h.start_s) AS start_s, any_value(_lv.key) AS key
FROM (SELECT video_id, start_s, 'sponsor' AS kind FROM _hit WHERE sponsor
      UNION ALL SELECT video_id, start_s, 'abo' FROM _hit WHERE abo) h
JOIN _lv ON _lv.id = h.video_id
GROUP BY h.video_id, h.kind;
-- @series
-- first hit per video in tenths of the running time (0 = first 10 %), share of that kind's videos
WITH bins AS (SELECT k.kind, b.range AS bin FROM (VALUES ('sponsor'), ('abo')) k(kind), range(0, 10) b),
f AS (SELECT kind, least(floor(pos * 10), 9)::INTEGER AS bin, count(*) AS videos FROM _first GROUP BY 1, 2),
t AS (SELECT kind, count(*) AS total FROM _first GROUP BY 1)
SELECT bins.kind, bins.bin * 10 AS from_pct, coalesce(f.videos, 0) AS videos, coalesce(f.videos, 0) / t.total AS share
FROM bins LEFT JOIN f ON f.kind = bins.kind AND f.bin = bins.bin JOIN t ON t.kind = bins.kind
ORDER BY bins.kind DESC, bins.bin;
-- @rows
SELECT kind, count(*) AS videos, count(DISTINCT key) AS channels,
       avg((pos < 0.25)::INTEGER) AS first_quarter, avg((pos >= 0.25 AND pos < 0.75)::INTEGER) AS middle,
       avg((pos >= 0.75)::INTEGER) AS last_quarter, avg((pos < 0.5)::INTEGER) AS first_half,
       median(pos) AS median_pos, median(start_s) AS median_start_s
FROM _first GROUP BY 1 ORDER BY kind DESC;
-- @values
SELECT (SELECT count(*) FROM _lv) AS n, (SELECT count(DISTINCT key) FROM _lv) AS channels_with_transcript,
       (SELECT avg((pos >= 0.75)::INTEGER) FROM _first WHERE kind = 'sponsor') AS sponsor_last_quarter,
       (SELECT avg((pos >= 0.75)::INTEGER) FROM _first WHERE kind = 'abo') AS abo_last_quarter,
       (SELECT avg((pos < 0.5)::INTEGER) FROM _first WHERE kind = 'sponsor') AS sponsor_first_half,
       (SELECT count(*) FROM _first WHERE kind = 'sponsor') AS sponsor_videos,
       (SELECT count(*) FROM _first WHERE kind = 'abo') AS abo_videos,
       (SELECT count(*) FROM _first WHERE kind = 'abo') / (SELECT count(*) FROM _lv) AS abo_share_of_videos,
       -- the biggest channel left out, as a check for the notes
       (SELECT avg((f.pos >= 0.75)::INTEGER) FROM _first f WHERE f.kind = 'sponsor'
          AND f.key <> (SELECT key FROM _first WHERE kind = 'sponsor' GROUP BY key ORDER BY count(*) DESC, key LIMIT 1)) AS sponsor_last_quarter_without_top,
       (SELECT title FROM ch WHERE key = (SELECT key FROM _first WHERE kind = 'sponsor' GROUP BY key ORDER BY count(*) DESC, key LIMIT 1)) AS sponsor_top_channel,
       (SELECT min(published_at) FROM v JOIN _lv USING (id))::DATE AS window_from,
       berlin((SELECT ts FROM snap))::DATE AS window_to;
