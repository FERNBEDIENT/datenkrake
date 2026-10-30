-- method: Wie im Kiosk („Marken-Wortschatz“ der Kanalseiten, analysis_channel.brandTokens): je Kanal die 40 Wörter, die in den meisten Videos fallen (ohne Füll- und Stoppwörter); Videos mit dem Wort über die 39 Kanäle summiert, geteilt durch alle Videos mit Transkript (Shorts und Livestreams eingeschlossen). Gegenprobe direkt aus den Transkripten in direct_share.
-- needs: words
CREATE TEMP TABLE _b AS
SELECT ch.key, (a.data->>'videoCount')::BIGINT AS video_count, t.token, t.videos, t.total
FROM analysis_channel a JOIN ch USING (channel_id),
     unnest(from_json(a.data->'brandTokens', '[{"token":"VARCHAR","videos":"BIGINT","total":"BIGINT"}]')) AS u(t);
CREATE TEMP TABLE _n AS
SELECT sum(video_count) AS videos FROM (SELECT DISTINCT key, video_count FROM _b);
-- @rows
SELECT token AS word, sum(videos) AS videos, sum(videos) / (SELECT videos FROM _n) AS share,
       count(DISTINCT key) AS channels, sum(total) AS mentions
FROM _b GROUP BY 1 ORDER BY videos DESC, word LIMIT 10;
-- @rows by_channel
SELECT b.key AS ch, b.video_count AS videos, coalesce(e.videos, 0) AS videos_with_einfach,
       coalesce(e.videos, 0) / b.video_count AS share
FROM (SELECT DISTINCT key, video_count FROM _b) b
LEFT JOIN (SELECT key, videos FROM _b WHERE token = 'einfach') e USING (key)
ORDER BY share DESC, ch;
-- @values
SELECT (SELECT sum(videos) FROM _b WHERE token = 'einfach') AS videos_with_einfach,
       (SELECT videos FROM _n) AS n,
       (SELECT sum(videos) FROM _b WHERE token = 'einfach') / (SELECT videos FROM _n) AS share,
       (SELECT count(DISTINCT key) FROM _b WHERE token = 'einfach') AS channels_with_einfach_in_list,
       (SELECT count(DISTINCT key) FROM _b) AS channels,
       (SELECT count(DISTINCT video_id) FILTER (WHERE w = 'einfach') / count(DISTINCT video_id) FROM words) AS direct_share;
