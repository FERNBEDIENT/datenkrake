-- method: Projektgeschichte aus den Zeitstempeln der Tabellen: erster Messwert je Tabelle (Berliner Datum) und die Tage, an denen Kanäle zum ersten Mal gemessen wurden, mit der Uhrzeit des ersten Messwerts (nur die 39 Kiosk-Kanäle).
-- @values
SELECT berlin((SELECT min(observed_at) FROM video_stats))::DATE AS first_video_stats,
       berlin((SELECT min(observed_at) FROM channel_stats))::DATE AS first_channel_stats,
       berlin((SELECT min(fetched_at) FROM transcripts))::DATE AS first_transcript,
       berlin((SELECT min(first_seen_at) FROM video_variants))::DATE AS first_variant,
       berlin((SELECT min(captured_at) FROM video_heatmap))::DATE AS first_heatmap,
       berlin((SELECT min(captured_at) FROM video_ad_segments))::DATE AS first_ad_segments,
       berlin((SELECT min(captured_at) FROM video_storyboard))::DATE AS first_storyboard,
       berlin((SELECT min(first_seen_at) FROM channel_posts))::DATE AS first_post,
       berlin((SELECT min(generated_at) FROM analysis_llm_video))::DATE AS first_llm,
       (SELECT min(generated_at) FROM analysis_llm_video) AS first_llm_utc,
       (SELECT count(*) FROM ch) AS channels_now,
       (SELECT count(*) FROM (SELECT ch.key, min(cs.observed_at) AS f FROM channel_stats cs JOIN ch USING (channel_id) GROUP BY 1)
         WHERE berlin(f)::DATE = (SELECT berlin(min(observed_at))::DATE FROM channel_stats)) AS channels_first_day;
-- @rows
SELECT berlin(f)::DATE AS day, count(*) AS channels_added, list(key ORDER BY key) AS keys, min(f) AS first_utc
FROM (SELECT ch.key, min(cs.observed_at) AS f FROM channel_stats cs JOIN ch USING (channel_id) GROUP BY 1)
GROUP BY 1 ORDER BY 1;
