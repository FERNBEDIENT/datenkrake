-- method: Anteil der langen Videos je Jahr, die YouTube als „war live“ führt (videos.was_livestream); das umfasst Livestreams und Premieren, YouTube trennt die beiden nicht. 39 Kanäle, ab 2018, das laufende Jahr bis zum Snapshot. Je Kanal: Anteil an allen langen Videos und Zahl der Videos über einer Stunde (eher echte Livestreams).
-- @series
SELECT year(pub_local) AS year, count(*) AS long, count(*) FILTER (WHERE live) AS live_or_premiere,
       count(*) FILTER (WHERE live) / count(*) AS share
FROM v WHERE NOT short AND year(pub_local) >= 2018 GROUP BY 1 ORDER BY 1;
-- @rows
SELECT key AS ch, count(*) AS long, count(*) FILTER (WHERE live) AS live_or_premiere,
       count(*) FILTER (WHERE live) / count(*) AS share,
       count(*) FILTER (WHERE live AND duration_s >= 3600) AS live_over_1h
FROM v WHERE NOT short GROUP BY 1 ORDER BY share DESC, ch;
-- @values
SELECT (SELECT key FROM v WHERE NOT short AND live GROUP BY key ORDER BY count(*) DESC, key LIMIT 1) AS most_ch,
       (SELECT count(*) FROM v WHERE NOT short AND live GROUP BY key ORDER BY count(*) DESC, key LIMIT 1) AS most_videos,
       count(*) FILTER (WHERE live) / count(*) AS share_this_year,
       count(*) AS n,
       DATE '2018-01-01' AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to
FROM v WHERE NOT short AND year(pub_local) = year(berlin((SELECT ts FROM snap)));
