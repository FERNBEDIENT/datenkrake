-- method: Shorts-Kennung je Video (is_short) aus den Videolisten der 39 Kanäle, Jahr der Veröffentlichung in Berliner Zeit; nur Videos, die heute noch öffentlich sind, frühe Jahre sind dadurch unterschätzt; das laufende Jahr bis zum Snapshot. Shorts vor dem Start in Deutschland sind ältere Kurzclips, die YouTube nachträglich als Shorts führt. Startdatum 14.07.2021: Ankündigung im offiziellen YouTube-Blog zum Start von YouTube Shorts in Deutschland (blog.youtube, deutsche Ausgabe), übernommen aus Jans v2; offline nicht nachgeprüft.
-- @series
SELECT year(pub_local) AS year,
       count(*) FILTER (WHERE short) AS shorts,
       count(*) FILTER (WHERE NOT short) AS long
FROM v WHERE year(pub_local) >= 2013 GROUP BY 1 ORDER BY 1;
-- @rows
SELECT key AS ch, count(*) AS videos, count(*) FILTER (WHERE short) AS shorts,
       count(*) FILTER (WHERE short) / count(*) AS short_share,
       count(*) FILTER (WHERE short AND year(pub_local) = year(berlin((SELECT ts FROM snap)))) AS shorts_this_year,
       count(*) FILTER (WHERE year(pub_local) = year(berlin((SELECT ts FROM snap)))) AS videos_this_year
FROM v GROUP BY 1 ORDER BY short_share DESC, ch;
-- @values
SELECT DATE '2021-07-14' AS shorts_launch_de,
       count(*) FILTER (WHERE short AND pub_local < TIMESTAMP '2021-07-14') AS shorts_before_launch,
       count(*) FILTER (WHERE short AND pub_local < TIMESTAMP '2021-07-14' AND key = 'smarthomeassistent') AS shorts_before_launch_smarthomeassistent,
       count(*) FILTER (WHERE short AND year(pub_local) BETWEEN 2014 AND 2020) AS shorts_2014_2020,
       count(*) FILTER (WHERE short AND year(pub_local) = year(berlin((SELECT ts FROM snap)))) AS shorts_this_year,
       count(*) FILTER (WHERE NOT short AND year(pub_local) = year(berlin((SELECT ts FROM snap)))) AS long_this_year,
       count(*) AS n,
       min(pub_local)::DATE AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to
FROM v;
