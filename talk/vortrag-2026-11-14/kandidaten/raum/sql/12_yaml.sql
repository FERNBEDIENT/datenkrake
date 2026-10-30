-- R12 Who says "YAML" most, and who never does.
-- YouTube's auto captions rarely write "yaml": the usual spelling is "jammel".
-- All spellings counted: yaml, yml, jammel, yammel, jamel, yamel, yumel, yummel, yamle, jaml.
CREATE OR REPLACE TEMP TABLE vt AS
SELECT s.video_id, v.channel_id, lower(string_agg(s.text, ' ' ORDER BY s.idx)) AS txt
FROM transcript_segments s JOIN videos v ON v.id = s.video_id JOIN vis ON vis.channel_id = v.channel_id
GROUP BY 1, 2;
CREATE OR REPLACE TEMP TABLE tok AS
SELECT video_id, channel_id, unnest(regexp_extract_all(txt, '[a-zäöüß0-9]+')) AS w FROM vt;

-- 1) how the captions spell it, all 39 channels
SELECT w AS spelling, count(*) AS uses FROM tok
WHERE w IN ('yaml', 'yml', 'jammel', 'yammel', 'jamel', 'yamel', 'yumel', 'yummel', 'yamle', 'jaml')
GROUP BY 1 ORDER BY 2 DESC;

-- 2) per room channel: uses, per 100 000 words, videos with at least one
SELECT r.name, count(*) AS words,
       count(*) FILTER (WHERE w IN ('yaml', 'yml', 'jammel', 'yammel', 'jamel', 'yamel', 'yumel', 'yummel', 'yamle', 'jaml')) AS yaml_uses,
       round(100000.0 * count(*) FILTER (WHERE w IN ('yaml', 'yml', 'jammel', 'yammel', 'jamel', 'yamel', 'yumel', 'yummel', 'yamle', 'jaml')) / count(*), 1) AS per_100k,
       count(DISTINCT video_id) FILTER (WHERE w IN ('yaml', 'yml', 'jammel', 'yammel', 'jamel', 'yamel', 'yumel', 'yummel', 'yamle', 'jaml')) AS videos_with_yaml,
       count(DISTINCT video_id) AS transcribed_videos
FROM tok JOIN room r USING (channel_id) GROUP BY 1 ORDER BY per_100k DESC;

-- 3) top of all 39 visible channels for context
SELECT vis.name, round(100000.0 * count(*) FILTER (WHERE w IN ('yaml', 'yml', 'jammel', 'yammel', 'jamel', 'yamel', 'yumel', 'yummel', 'yamle', 'jaml')) / count(*), 1) AS per_100k
FROM tok JOIN vis USING (channel_id) GROUP BY 1 ORDER BY per_100k DESC LIMIT 5;
