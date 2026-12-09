-- CTech&Media: share of uploads at exactly 16:30 vs 10:00 Berlin, and Wednesday/Sunday shares, per year.
SET TimeZone = 'UTC';
WITH v AS (
  SELECT timezone('Europe/Berlin', published_at::TIMESTAMPTZ) AS b FROM videos
  WHERE channel_id = 'UCoOZ8x60iJYz8aqpKZJ5Mkw')
SELECT year(b) AS y, count(*) AS n,
       round(avg((strftime(b, '%H:%M') = '16:30')::INT), 2) AS at_1630,
       round(avg((strftime(b, '%H:%M') = '10:00')::INT), 2) AS at_1000,
       round(avg((isodow(b) = 3)::INT), 2) AS wednesday, round(avg((isodow(b) = 7)::INT), 2) AS sunday
FROM v GROUP BY 1 ORDER BY 1;
SELECT count(*) AS n_2013_2023, sum((strftime(b,'%H:%M')='16:30')::INT) AS at_1630, sum((isodow(b)=3)::INT) AS wednesdays
FROM (SELECT timezone('Europe/Berlin', published_at::TIMESTAMPTZ) AS b FROM videos WHERE channel_id='UCoOZ8x60iJYz8aqpKZJ5Mkw')
WHERE year(b) BETWEEN 2013 AND 2023;
SELECT count(*) AS n_2026, sum((strftime(b,'%H:%M')='10:00')::INT) AS at_1000, sum((isodow(b)=7)::INT) AS sundays
FROM (SELECT timezone('Europe/Berlin', published_at::TIMESTAMPTZ) AS b FROM videos WHERE channel_id='UCoOZ8x60iJYz8aqpKZJ5Mkw')
WHERE year(b) = 2026;
