-- Dead ends: November as the busiest month (channel-balanced), and farm vocabulary.
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

CREATE OR REPLACE TEMP VIEW vb AS
SELECT v.*, vis.title AS ch, timezone('Europe/Berlin', v.published_at::timestamptz)::timestamp AS pb
FROM videos v JOIN vis ON vis.id = v.channel_id;

-- 1. raw monthly long-form uploads 2024-2026 (November 2025 = 172 looks like a record)
SELECT year(pb) AS y, month(pb) AS m, count(*) FILTER (WHERE NOT is_short) AS longform
FROM vb WHERE year(pb) BETWEEN 2024 AND 2026 GROUP BY 1, 2 ORDER BY longform DESC LIMIT 6;

-- 2. channel-balanced: share of a channel-year's long-form uploads per month, averaged over
--    channel-years with at least 24 uploads (2019-2025); per_day_index 1 = average day
WITH cy AS (SELECT channel_id, year(pb) y, month(pb) m, count(*) n FROM vb
            WHERE NOT is_short AND year(pb) BETWEEN 2019 AND 2025 GROUP BY ALL),
tot AS (SELECT channel_id, y, sum(n) t FROM cy GROUP BY ALL HAVING sum(n) >= 24),
grid AS (SELECT t.channel_id, t.y, t.t, mm.m FROM tot t CROSS JOIN range(1, 13) mm(m))
SELECT g.m, count(*) AS channel_years,
       round(avg(coalesce(cy.n, 0) / g.t) * 100, 2) AS avg_share_pct,
       round(avg(coalesce(cy.n, 0) / g.t) * 365 / day(last_day(make_date(2025, g.m, 1))), 3) AS per_day_index
FROM grid g LEFT JOIN cy ON cy.channel_id = g.channel_id AND cy.y = g.y AND cy.m = g.m
GROUP BY g.m ORDER BY per_day_index DESC;

-- 3. farm words in all transcripts of the 39 channels (substring match, lower case)
WITH w(word, pat) AS (VALUES ('bauernhof', '%bauernhof%'), ('scheune', '%scheune%'), ('gülle', '%gülle%'),
                             ('hühnerklappe', '%hühnerklappe%'), ('mist (any)', '% mist%'), ('traktor', '%traktor%'),
                             ('braunschweig', '%braunschweig%'), ('düsseldorf', '%düsseldorf%'))
SELECT w.word, count(*) AS segments, count(DISTINCT s.video_id) AS videos
FROM w JOIN transcript_segments s ON lower(s.text) LIKE w.pat
JOIN videos v ON v.id = s.video_id JOIN vis ON vis.id = v.channel_id
GROUP BY 1 ORDER BY 2 DESC;
