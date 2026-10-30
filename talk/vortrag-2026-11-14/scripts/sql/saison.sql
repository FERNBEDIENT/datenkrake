-- method: Weihnachtstitel = „Weihnacht“, „Christmas“, „Advent“ oder „Nikolaus“ in irgendeiner Titelversion, die wir gesehen haben (video_titles und heutiger Titel), 39 Kanäle, Berliner Datum; Saison = 1. August bis Ende Februar. Median = mittlerer Tag der Weihnachtstitel ab August je Saison. Black Friday = „Black Friday“, „Black Week“ oder „Cyber Monday“ im Titel, je Jahr.
CREATE TEMP TABLE _t AS
SELECT v.id, v.key, v.short, v.pub_local AS pb, x.title
FROM v JOIN (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos) x ON x.video_id = v.id;
CREATE TEMP TABLE _xm AS
SELECT DISTINCT id, key, short, pb, CASE WHEN month(pb) >= 8 THEN year(pb) ELSE year(pb) - 1 END AS season
FROM _t
WHERE regexp_matches(lower(title), 'weihnacht|christmas|advent|nikolaus') AND (month(pb) >= 8 OR month(pb) <= 2);
-- @series
SELECT season, count(DISTINCT id) AS videos, count(DISTINCT key) AS channels, min(pb)::DATE AS first_title,
       (make_date(season, 1, 1) + to_days(CAST(quantile_disc(CASE WHEN month(pb) >= 8 THEN dayofyear(pb) END, 0.5) - 1 AS INTEGER)))::DATE AS median_day
FROM (SELECT DISTINCT id, key, pb, season FROM _xm) GROUP BY 1 ORDER BY 1;
-- @rows
SELECT DISTINCT season, pb::DATE AS day, key AS ch, short, id AS video_id
FROM _xm WHERE season >= 2019 ORDER BY season, day, ch, video_id;
-- @values earliest
SELECT pb::DATE AS day, key AS ch, short,
       (SELECT title FROM _t WHERE _t.id = _xm.id AND regexp_matches(lower(title), 'weihnacht|christmas|advent|nikolaus') ORDER BY title LIMIT 1) AS title
FROM _xm WHERE month(pb) BETWEEN 8 AND 11 ORDER BY strftime(pb, '%m-%d'), pb, id LIMIT 1;
-- @values latest_greeting
SELECT pb::DATE AS day, key AS ch, short, title
FROM _t WHERE regexp_matches(lower(title), '(frohe|fröhliche|schöne) weihnacht|merry christmas|frohes fest') AND month(pb) <= 2
ORDER BY strftime(pb, '%m-%d') DESC, pb, id, title LIMIT 1;
-- @series black_friday
WITH bf AS (SELECT DISTINCT id, key, short, pb FROM _t WHERE regexp_matches(lower(title), 'black ?friday|black ?week|cyber ?monday'))
SELECT y.y AS year, coalesce(b.videos, 0) AS titles, coalesce(b.channels, 0) AS channels, n.nov_uploads
FROM (SELECT range AS y FROM range(2016, year(berlin((SELECT ts FROM snap))) + 1)) y
LEFT JOIN (SELECT year(pb) AS y, count(*) AS videos, count(DISTINCT key) AS channels FROM bf GROUP BY 1) b USING (y)
LEFT JOIN (SELECT year(pub_local) AS y, count(*) AS nov_uploads FROM v WHERE month(pub_local) = 11 GROUP BY 1) n USING (y)
ORDER BY 1;
-- @values
SELECT (SELECT count(DISTINCT id) FROM _xm WHERE season = year(berlin((SELECT ts FROM snap)))) AS this_season_so_far,
       (SELECT count(DISTINCT id) FROM _xm WHERE season >= 2019) AS n,
       DATE '2019-08-01' AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to;
