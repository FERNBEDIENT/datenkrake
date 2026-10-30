-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/wie-gesagt/sql/05_werbung_gesagt.sql --limit 50
-- "Werbung" said out loud, as language: which sense, how the sentence goes on, and when in the video.
-- Every transcript of the 39 channels. A hit = the word "Werbung" (also Eigen-/Schleichwerbung; not
-- Bewerbung, Werbungskosten) with 8 words either side, taken from the per-video text. Senses are regex
-- rules on that window, checked in this order (first match wins):
--   eigene    : in eigener Sache, Eigenwerbung, own shop/merch/podcast/Discord/channel
--   nicht     : "keine/kein/nicht ... Werbung", "soll ... keine Werbung sein", Schleichwerbung
--   blocken   : ad blocking (AdGuard, Pi-hole, Blocker, Tracker, filtern)
--   kennzeichnung: the label (einblenden, kennzeichnen, oben steht, markiert, deklariert, Hinweis)
--   sponsor   : Sponsor, Partner, Rabatt, Code, Link, unterstützt, Kooperation, bezahlt
--   sonst     : everything else (ads on YouTube, TV, in apps, talk about ads)
CREATE TEMP TABLE _d AS
SELECT s.video_id, v.key, v.short, year(v.pub_local) AS yr, string_agg(lower(s.text), ' ' ORDER BY s.idx) AS doc
FROM transcript_segments s JOIN v ON v.id = s.video_id GROUP BY ALL;
CREATE TEMP TABLE _m AS
SELECT video_id, key, short, yr,
       unnest(regexp_extract_all(doc, '(\S+ ){0,8}(eigen|schleich)?werbung[^a-zäöüß ]*( \S+){0,8}')) AS m
FROM _d;
CREATE TEMP TABLE _m2 AS
SELECT *, CASE
  WHEN regexp_matches(m, 'in eigener sache|eigen ?werbung|in eigen der sache|meinen shop|merch|t-shirt|podcast|discord|meinen kanal|mein buch|patreon|kanalmitglied') THEN 'eigene'
  WHEN regexp_matches(m, '(keine|kein|nicht) (\S+ ){0,2}(schleich)?werbung|schleichwerbung|werbung sein soll|soll (\S+ ){0,3}keine werbung') THEN 'nicht'
  WHEN regexp_matches(m, 'adguard|ad guard|pi-?hole|pi hole|blocker|blocken|blockier|tracker|filter') THEN 'blocken'
  WHEN regexp_matches(m, 'kennzeichn|einblend|eingeblendet|blende|oben steht|steht (\S+ ){0,2}oben|markier|deklarier|hinweis|transparenz|als werbung') THEN 'kennzeichnung'
  WHEN regexp_matches(m, 'sponsor|sponser|partner|rabatt|code|link|unterstützt|kooperation|bezahlt|gesponsert') THEN 'sponsor'
  ELSE 'sonst' END AS sense
FROM _m;
-- @rows senses
SELECT sense, count(*) AS hits, count(DISTINCT video_id) AS videos, count(DISTINCT key) AS channels,
       count(*) / sum(count(*)) OVER () AS share
FROM _m2 GROUP BY 1 ORDER BY hits DESC;
-- @rows next_words: how the sentence goes on (the two words after "werbung")
SELECT regexp_extract(m, 'werbung[^a-zäöüß ]* (\S+ \S+)', 1) AS next2, count(*) AS n
FROM _m2 WHERE regexp_matches(m, 'werbung[^a-zäöüß ]* \S+ \S+') GROUP BY 1 ORDER BY n DESC LIMIT 15;
-- @rows prev_words: the two words in front
SELECT regexp_extract(m, '(\S+ \S+) (eigen|schleich)?werbung', 1) AS prev2, count(*) AS n
FROM _m2 WHERE regexp_matches(m, '\S+ \S+ (eigen|schleich)?werbung') GROUP BY 1 ORDER BY n DESC LIMIT 15;
-- @rows samples per sense (fixed seed, for reading)
SELECT sense, m FROM (SELECT *, row_number() OVER (PARTITION BY sense ORDER BY hash(video_id || m)) AS rn FROM _m2) WHERE rn <= 6 ORDER BY sense, rn;
-- When: the first caption line with "werbung" in each long video (segment level), seconds from the start
-- and share of the video's length (videos.duration_s; Shorts have none and are left out).
CREATE TEMP TABLE _seg AS
SELECT s.video_id, min(s.start_s) AS first_s
FROM transcript_segments s JOIN v ON v.id = s.video_id
WHERE NOT v.short AND regexp_matches(lower(s.text), '(^|[^a-zäöüß])(eigen|schleich)?werbung')
GROUP BY 1;
-- @values when
SELECT count(*) AS long_videos_saying_werbung,
       median(first_s) AS median_first_s,
       avg((first_s <= 60)::INT) AS share_in_first_minute,
       median(first_s / v.duration_s) AS median_position_share,
       avg((first_s / v.duration_s >= 0.9)::INT) AS share_in_last_tenth
FROM _seg JOIN v ON v.id = _seg.video_id WHERE v.duration_s > 0;
-- @values eigene_vs_nicht
SELECT count(*) FILTER (WHERE sense = 'nicht') AS nicht, count(*) FILTER (WHERE sense = 'eigene') AS eigene,
       count(*) FILTER (WHERE sense = 'sponsor') AS sponsor, count(*) FILTER (WHERE sense = 'kennzeichnung') AS kennzeichnung,
       count(*) AS all_hits FROM _m2;
