-- When does Christmas start in the titles of the scene, and when does it end?
-- All title versions we ever saw (video_titles, A/B variants included) plus videos.title,
-- 39 kiosk channels, Berlin calendar dates. "Season" = 1 August to 28 February.
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

CREATE OR REPLACE TEMP VIEW t AS
SELECT v.id, vis.title AS ch, v.is_short, timezone('Europe/Berlin', v.published_at::timestamptz)::timestamp AS pb, x.title
FROM videos v JOIN vis ON vis.id = v.channel_id
JOIN (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos) x ON x.video_id = v.id;

CREATE OR REPLACE TEMP VIEW xm AS
SELECT DISTINCT id, ch, is_short, pb, title,
       CASE WHEN month(pb) >= 8 THEN year(pb) ELSE year(pb) - 1 END AS season
FROM t
WHERE regexp_matches(lower(title), 'weihnacht|christmas|advent|nikolaus')
  AND (month(pb) >= 8 OR month(pb) <= 2);

-- 1. per season: Christmas titles, channels, first date, median day (as a date in that year)
SELECT season, count(DISTINCT id) AS videos, count(DISTINCT ch) AS channels,
       min(pb)::date AS first_title,
       strftime(make_date(season, 1, 1) + to_days(CAST(quantile_disc(CASE WHEN month(pb) >= 8 THEN dayofyear(pb) END, 0.5) - 1 AS INTEGER)), '%d.%m.') AS median_day
FROM xm GROUP BY 1 ORDER BY 1;

-- 2. the earliest-in-season Christmas titles across all seasons (by calendar day from 1 Aug)
SELECT pb::date AS d, ch, is_short, title
FROM xm WHERE month(pb) BETWEEN 8 AND 11
ORDER BY strftime(pb, '%m-%d') LIMIT 8;

-- 3. Christmas greetings ("Frohe/Fröhliche/Schöne Weihnachten", "Merry Christmas") by date
SELECT pb::date AS d, ch, is_short, title
FROM t WHERE regexp_matches(lower(title), '(frohe|fröhliche|schöne) weihnacht|merry christmas|frohes fest')
ORDER BY strftime(pb, '%m-%d') DESC;

-- 4. Christmas titles in January and February (after the season)
SELECT DISTINCT pb::date AS d, ch, is_short, title FROM xm WHERE month(pb) <= 2 ORDER BY 1;

-- 5. this year so far: Christmas titles published since 1 August 2026
SELECT count(DISTINCT id) AS christmas_titles_2026_so_far, max(pb) AS latest
FROM xm WHERE season = 2026;
