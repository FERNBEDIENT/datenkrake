-- kapitel-rhythmus: "13.896 Videos, jedes mit Zeitstempel auf die Sekunde" (39 channels, timestamp precision)
SELECT count(*) AS videos_39,
       count(published_at) AS with_published_at,
       sum((extract('second' FROM published_at) = 0 AND extract('minute' FROM published_at) = 0
            AND extract('hour' FROM published_at) = 0)::int) AS exactly_midnight_utc,
       sum((extract('second' FROM published_at) = 0)::int) AS second_zero,
       round(100.0 * sum((extract('second' FROM published_at) = 0)::int) / count(*), 2) AS pct_second_zero
FROM vv;

-- second-zero share by year: a precision problem would show as ~100 % in some years (expected ~1,7 %)
SELECT year(published_at) AS y, count(*) AS n,
       sum((extract('second' FROM published_at) = 0)::int) AS sec0,
       round(100.0 * sum((extract('second' FROM published_at) = 0)::int) / count(*), 1) AS pct_sec0,
       sum((strftime(published_at, '%H:%M:%S') = '00:00:00')::int) AS midnight
FROM vv GROUP BY 1 ORDER BY 1;
