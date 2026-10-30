-- R03 check: every title version we ever saw (video_titles) and descriptions, not just the
-- current title. Is there any visible-channel video published before 2018-09-02 19:00 Berlin
-- that carries "Shelly" in any title version or in its description?
SELECT 'video_titles' AS src, vis.name, v.published_at, t.title
FROM video_titles t JOIN videos v ON v.id = t.video_id JOIN vis ON vis.channel_id = v.channel_id
WHERE t.title ILIKE '%shelly%' AND v.published_at < '2018-09-04'
UNION ALL
SELECT 'description', vis.name, v.published_at, left(v.title, 80)
FROM video_descriptions d JOIN videos v ON v.id = d.video_id JOIN vis ON vis.channel_id = v.channel_id
WHERE d.description ILIKE '%shelly%' AND v.published_at < '2018-09-04'
ORDER BY published_at;

-- Shelly title counts with a plain ILIKE instead of the regex
SELECT vis.name, count(*) AS shelly_titles,
       round(100.0 * count(*) / sum(count(*)) OVER (), 1) AS pct_of_all_shelly_titles
FROM videos v JOIN vis ON vis.channel_id = v.channel_id
WHERE v.title ILIKE '%shelly%'
GROUP BY 1 ORDER BY 2 DESC LIMIT 5;
