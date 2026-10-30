-- warum: project history (first channel poll per channel, first row per table), Berlin dates, 39 channels
WITH firsts AS (
  SELECT c.key, (min(s.observed_at)::timestamptz AT TIME ZONE 'Europe/Berlin')::date AS day
  FROM channel_stats s JOIN vch c USING (channel_id) GROUP BY c.key)
SELECT day, count(*) AS channels_added, sum(count(*)) OVER (ORDER BY day) AS running,
       string_agg(key, ', ' ORDER BY key) AS keys
FROM firsts GROUP BY day ORDER BY day;

-- the same for all 47: did a hidden channel come after FERNBEDIENT, how many on day one?
SELECT day, count(*) FILTER (WHERE visible) AS visible_added, count(*) FILTER (WHERE NOT visible) AS hidden_added
FROM (SELECT k.channel_id, k.visible, (min(s.observed_at)::timestamptz AT TIME ZONE 'Europe/Berlin')::date AS day
      FROM channel_stats s JOIN k_ch k USING (channel_id) GROUP BY k.channel_id, k.visible)
GROUP BY day ORDER BY day;

-- first channel poll timestamp (UTC and Berlin)
SELECT min(observed_at) AS first_utc, (min(observed_at)::timestamptz AT TIME ZONE 'Europe/Berlin') AS first_berlin FROM channel_stats;

-- first row per table, Berlin date, restricted to the 39 channels' videos
SELECT 'heatmap' AS t, (min(h.captured_at)::timestamptz AT TIME ZONE 'Europe/Berlin')::date AS first_day FROM video_heatmap h JOIN vv ON vv.id = h.video_id
UNION ALL SELECT 'ad_segments', (min(a.captured_at)::timestamptz AT TIME ZONE 'Europe/Berlin')::date FROM video_ad_segments a JOIN vv ON vv.id = a.video_id
UNION ALL SELECT 'storyboard', (min(s.captured_at)::timestamptz AT TIME ZONE 'Europe/Berlin')::date FROM video_storyboard s JOIN vv ON vv.id = s.video_id
UNION ALL SELECT 'posts', (min(p.first_seen_at)::timestamptz AT TIME ZONE 'Europe/Berlin')::date FROM channel_posts p JOIN vch c ON c.channel_id = p.channel_id
UNION ALL SELECT 'transcripts', (min(t.fetched_at)::timestamptz AT TIME ZONE 'Europe/Berlin')::date FROM transcripts t JOIN vv ON vv.id = t.video_id
UNION ALL SELECT 'variants', (min(v.first_seen_at)::timestamptz AT TIME ZONE 'Europe/Berlin')::date FROM video_variants v JOIN vv ON vv.id = v.video_id
UNION ALL SELECT 'titles', (min(v.first_seen_at)::timestamptz AT TIME ZONE 'Europe/Berlin')::date FROM video_titles v JOIN vv ON vv.id = v.video_id
UNION ALL SELECT 'llm_video', (min(l.generated_at)::timestamptz AT TIME ZONE 'Europe/Berlin')::date FROM analysis_llm_video l JOIN vv ON vv.id = l.video_id
UNION ALL SELECT 'llm_video_all47', (min(l.generated_at)::timestamptz AT TIME ZONE 'Europe/Berlin')::date FROM analysis_llm_video l
UNION ALL SELECT 'music', (min(m.captured_at)::timestamptz AT TIME ZONE 'Europe/Berlin')::date FROM video_music m JOIN vv ON vv.id = m.video_id
ORDER BY 2;

-- llm generated_at distribution: is the earliest date the first run or a re-run?
SELECT (generated_at::timestamptz AT TIME ZONE 'Europe/Berlin')::date AS day, count(*) AS n
FROM analysis_llm_video GROUP BY 1 ORDER BY 1 LIMIT 15;
