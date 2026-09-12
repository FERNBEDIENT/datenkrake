-- Row count and observed time range per table: the freshness report.
-- Reproduced offline (and more thoroughly) by ../scripts/00_recon.py; kept here so the
-- snapshot can be sanity-checked against the live database at any time.
SELECT 'videos' AS t, count(*) AS n, min(first_seen_at) AS t0, max(first_seen_at) AS t1 FROM videos
UNION ALL SELECT 'video_stats',               count(*), min(observed_at),     max(observed_at)     FROM video_stats
UNION ALL SELECT 'channel_stats',             count(*), min(observed_at),     max(observed_at)     FROM channel_stats
UNION ALL SELECT 'comments',                  count(*), min(first_seen_at),   max(first_seen_at)   FROM comments
UNION ALL SELECT 'video_titles',              count(*), min(first_seen_at),   max(last_seen_at)    FROM video_titles
UNION ALL SELECT 'video_descriptions',        count(*), min(first_seen_at),   max(last_seen_at)    FROM video_descriptions
UNION ALL SELECT 'thumbnails',                count(*), min(first_seen_at),   max(last_seen_at)    FROM thumbnails
UNION ALL SELECT 'video_variants',            count(*), min(first_seen_at),   max(last_seen_at)    FROM video_variants
UNION ALL SELECT 'transcripts',               count(*), min(fetched_at),      max(fetched_at)      FROM transcripts
UNION ALL SELECT 'analysis_video',            count(*), min(generated_at),    max(generated_at)    FROM analysis_video
UNION ALL SELECT 'video_heatmap',             count(*), min(captured_at),     max(captured_at)     FROM video_heatmap
UNION ALL SELECT 'video_ad_segments',         count(*), min(captured_at),     max(captured_at)     FROM video_ad_segments
UNION ALL SELECT 'video_storyboard',          count(*), min(captured_at),     max(captured_at)     FROM video_storyboard
UNION ALL SELECT 'video_music',               count(*), min(captured_at),     max(captured_at)     FROM video_music
UNION ALL SELECT 'channel_posts',             count(*), min(first_seen_at),   max(captured_at)     FROM channel_posts
UNION ALL SELECT 'analysis_channel',          count(*), min(generated_at),    max(generated_at)    FROM analysis_channel
UNION ALL SELECT 'analysis_llm_video',        count(*), min(generated_at),    max(generated_at)    FROM analysis_llm_video
UNION ALL SELECT 'analysis_llm_sponsor',      count(*), min(generated_at),    max(generated_at)    FROM analysis_llm_sponsor
UNION ALL SELECT 'analysis_comments_video',   count(*), min(generated_at),    max(generated_at)    FROM analysis_comments_video
UNION ALL SELECT 'analysis_comments_channel', count(*), min(generated_at),    max(generated_at)    FROM analysis_comments_channel
UNION ALL SELECT 'analysis_network',          count(*), min(generated_at),    max(generated_at)    FROM analysis_network
UNION ALL SELECT 'thumbnail_features',        count(*), min(generated_at),    max(generated_at)    FROM thumbnail_features
UNION ALL SELECT 'comments_meta',             count(*), min(last_fetched_at), max(last_fetched_at) FROM comments_meta
UNION ALL SELECT 'sponsor_quiz_config',       count(*), min(updated_at),      max(updated_at)      FROM sponsor_quiz_config
UNION ALL SELECT 'api_calls',                 count(*), min(observed_at),     max(observed_at)     FROM api_calls
UNION ALL SELECT 'kiosk_players',             count(*), min(created_at),      max(created_at)      FROM kiosk_players
UNION ALL SELECT 'kiosk_scores',              count(*), min(played_at),       max(played_at)       FROM kiosk_scores
UNION ALL SELECT 'kiosk_seen',                count(*), min(seen_at),         max(seen_at)         FROM kiosk_seen
UNION ALL SELECT 'kiosk_balances',            count(*), min(updated_at),      max(updated_at)      FROM kiosk_balances
UNION ALL SELECT 'channels',                  count(*), min(inserted_at),     max(inserted_at)     FROM channels
UNION ALL SELECT 'channel_stats_purged_20260619',
                                              count(*), min(observed_at),     max(observed_at)     FROM channel_stats_purged_20260619
ORDER BY n;

-- The columns that are entirely empty, each of which closes off an analysis the audit
-- brief asked for. Confirmed here rather than assumed.
SELECT count(*) AS rows, count(comments) AS video_stats_comments_non_null FROM video_stats;          -- expect 0
SELECT count(*) AS rows, count(total_views) AS channel_stats_total_views_non_null FROM channel_stats; -- expect 0
SELECT count(country) AS country_non_null, count(created_at) AS created_at_non_null FROM channels;    -- expect 0, 0
