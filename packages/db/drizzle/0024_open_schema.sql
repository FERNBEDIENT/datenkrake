-- Public, read-only access to the insensitive part of the data (open.datenkrake.gastspiel.rath.li).
-- Everything outsiders may read is a view in schema "open"; the role "open" (password "open",
-- published on purpose) can read those views and nothing else. It never connects to this
-- primary: the public endpoints run against the streaming replica in infra/compose.open.yml (see
-- infra/open/README.md), which also caps its memory, so a runaway query can't hurt the collector.
--
-- Left out on purpose: comments (names, channel ids and texts of private people), the commenter
-- network, the per-comment lists inside the comment analyses, the kiosk players/scores and the
-- dashboard settings.
--
-- A later migration that changes the type of or drops a column used here has to drop and
-- recreate the view.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'open') THEN
    CREATE ROLE "open" LOGIN PASSWORD 'open' CONNECTION LIMIT 40;
  END IF;
END
$$;
--> statement-breakpoint
ALTER ROLE "open" SET search_path = "open";
--> statement-breakpoint
ALTER ROLE "open" SET default_transaction_read_only = on;
--> statement-breakpoint
ALTER ROLE "open" SET statement_timeout = '60s';
--> statement-breakpoint
ALTER ROLE "open" SET idle_in_transaction_session_timeout = '60s';
--> statement-breakpoint
ALTER ROLE "open" SET idle_session_timeout = '15min';
--> statement-breakpoint
ALTER ROLE "open" SET work_mem = '32MB';
--> statement-breakpoint
-- temp_file_limit is superuser-only, so "open" can't raise it again with SET.
ALTER ROLE "open" SET temp_file_limit = '1GB';
--> statement-breakpoint
CREATE SCHEMA "open";
--> statement-breakpoint
COMMENT ON SCHEMA "open" IS 'Datenkrake: public, read-only data on the tracked German smart-home YouTube channels. Polled from YouTube''s public web endpoints. Comments are not included.';
--> statement-breakpoint
CREATE VIEW "open"."channels" AS
  SELECT id, handle, title, description, country, avatar_url, banner_url, created_at,
         inserted_at AS first_seen_at
  FROM public.channels;
--> statement-breakpoint
COMMENT ON VIEW "open"."channels" IS 'Tracked YouTube channels. id is the UC… channel id.';
--> statement-breakpoint
CREATE VIEW "open"."videos" AS
  SELECT v.id, v.channel_id, t.title, v.published_at, v.uploaded_at, v.duration_s, v.is_short,
         v.was_livestream, v.tier AS poll_tier, v.first_seen_at, v.last_polled_at
  FROM public.videos v
  LEFT JOIN LATERAL (
    SELECT title FROM public.video_titles vt
    WHERE vt.video_id = v.id
    ORDER BY vt.is_canonical DESC, vt.last_seen_at DESC
    LIMIT 1
  ) t ON true;
--> statement-breakpoint
COMMENT ON VIEW "open"."videos" IS 'Videos of the tracked channels. title is the canonical (or latest seen) title; every title ever seen is in video_titles. poll_tier says how often stats are polled (hot, warm, cold).';
--> statement-breakpoint
CREATE VIEW "open"."video_stats" AS
  SELECT video_id, observed_at, views, likes, comments FROM public.video_stats;
--> statement-breakpoint
COMMENT ON VIEW "open"."video_stats" IS 'View, like and comment counts over time, one row per poll. Since 2026-08-24 YouTube counts a view from the first frame, so view counts of later uploads are not comparable with earlier ones.';
--> statement-breakpoint
CREATE VIEW "open"."channel_stats" AS
  SELECT channel_id, observed_at, subscribers, total_views, video_count FROM public.channel_stats;
--> statement-breakpoint
COMMENT ON VIEW "open"."channel_stats" IS 'Subscriber, total view and video counts over time, one row per poll.';
--> statement-breakpoint
CREATE VIEW "open"."video_titles" AS
  SELECT id, video_id, title, is_canonical, first_seen_at, last_seen_at, observation_n
  FROM public.video_titles;
--> statement-breakpoint
COMMENT ON VIEW "open"."video_titles" IS 'Every title seen per video, including A/B test variants. observation_n counts how often it was seen.';
--> statement-breakpoint
CREATE VIEW "open"."video_descriptions" AS
  SELECT id, video_id, description, first_seen_at, last_seen_at FROM public.video_descriptions;
--> statement-breakpoint
COMMENT ON VIEW "open"."video_descriptions" IS 'Every distinct description seen per video.';
--> statement-breakpoint
CREATE VIEW "open"."thumbnails" AS
  SELECT id, video_id, encode(phash, 'hex') AS phash, width, height, bytes, custom_slot,
         first_seen_at, last_seen_at, observation_n
  FROM public.thumbnails;
--> statement-breakpoint
COMMENT ON VIEW "open"."thumbnails" IS 'Every distinct thumbnail seen per video (by perceptual hash), including A/B test variants. The images themselves are not public.';
--> statement-breakpoint
CREATE VIEW "open"."video_variants" AS
  SELECT id, video_id, title_id, thumbnail_id, custom_slot, first_seen_at, last_seen_at, observation_n
  FROM public.video_variants;
--> statement-breakpoint
COMMENT ON VIEW "open"."video_variants" IS 'Title + thumbnail combinations YouTube served together (A/B test bundles).';
--> statement-breakpoint
CREATE VIEW "open"."transcripts" AS
  SELECT video_id, lang, is_generated, is_translated, segments, fetched_at, no_transcript
  FROM public.transcripts;
--> statement-breakpoint
COMMENT ON VIEW "open"."transcripts" IS 'Timed transcript per video (segments is a JSON array). no_transcript = checked, none available.';
--> statement-breakpoint
CREATE VIEW "open"."video_heatmap" AS
  SELECT video_id, captured_at, duration_ms, markers FROM public.video_heatmap;
--> statement-breakpoint
COMMENT ON VIEW "open"."video_heatmap" IS 'YouTube''s "most replayed" curve per video.';
--> statement-breakpoint
CREATE VIEW "open"."video_ad_segments" AS
  SELECT video_id, captured_at, duration_ms, segments FROM public.video_ad_segments;
--> statement-breakpoint
COMMENT ON VIEW "open"."video_ad_segments" IS 'Sponsor and ad positions inside a video, from SponsorBlock and from sponsor phrases in the transcript. An empty segments array means checked, none found.';
--> statement-breakpoint
CREATE VIEW "open"."video_storyboard" AS
  SELECT video_id, captured_at, level, frame_width, frame_height, cols, rows, interval_ms,
         total_frames, sheet_count
  FROM public.video_storyboard;
--> statement-breakpoint
COMMENT ON VIEW "open"."video_storyboard" IS 'Geometry of the scrubber preview sprite sheets. sheet_count = 0 means none available.';
--> statement-breakpoint
CREATE VIEW "open"."video_music" AS
  SELECT video_id, captured_at, tracks FROM public.video_music;
--> statement-breakpoint
COMMENT ON VIEW "open"."video_music" IS 'Songs YouTube credits in a video.';
--> statement-breakpoint
CREATE VIEW "open"."channel_posts" AS
  SELECT id, channel_id, sort_index, published_text, votes_text, data, first_seen_at, captured_at
  FROM public.channel_posts;
--> statement-breakpoint
COMMENT ON VIEW "open"."channel_posts" IS 'Community posts of the channels. sort_index is the position in the newest-first feed at capture time.';
--> statement-breakpoint
CREATE VIEW "open"."comment_counts" AS
  SELECT video_id, total_fetched, last_fetched_at, comments_disabled FROM public.comments_meta;
--> statement-breakpoint
COMMENT ON VIEW "open"."comment_counts" IS 'How many comments were collected per video. The comments themselves are not public.';
--> statement-breakpoint
CREATE VIEW "open"."analysis_video" AS
  SELECT video_id, generated_at, data FROM public.analysis_video;
--> statement-breakpoint
COMMENT ON VIEW "open"."analysis_video" IS 'Text analysis of a video''s transcript (CTAs, pace, pronouns, opener/closer, …).';
--> statement-breakpoint
CREATE VIEW "open"."analysis_channel" AS
  SELECT channel_id, generated_at, data FROM public.analysis_channel;
--> statement-breakpoint
COMMENT ON VIEW "open"."analysis_channel" IS 'Transcript analysis aggregated per channel.';
--> statement-breakpoint
CREATE VIEW "open"."analysis_llm_video" AS
  SELECT video_id, model, generated_at, data FROM public.analysis_llm_video;
--> statement-breakpoint
COMMENT ON VIEW "open"."analysis_llm_video" IS 'LLM summary per video: topics, products, monetization, paraphrased comment themes.';
--> statement-breakpoint
CREATE VIEW "open"."analysis_llm_sponsor" AS
  SELECT brand_key, brand, model, generated_at, videos_analyzed, comments_analyzed, data
  FROM public.analysis_llm_sponsor;
--> statement-breakpoint
COMMENT ON VIEW "open"."analysis_llm_sponsor" IS 'LLM profile per sponsor brand: how creators frame it and how the community reacts.';
--> statement-breakpoint
CREATE VIEW "open"."analysis_comments_video" AS
  SELECT video_id, generated_at,
         data - ARRAY['topAuthorsByCount', 'topByLikes', 'topByReplies', 'topQuestions', 'topMentions'] AS data
  FROM public.analysis_comments_video;
--> statement-breakpoint
COMMENT ON VIEW "open"."analysis_comments_video" IS 'Aggregate comment statistics per video (sentiment, intents, frequent words). Lists of single comments and authors are removed.';
--> statement-breakpoint
CREATE VIEW "open"."analysis_comments_channel" AS
  SELECT channel_id, generated_at,
         data - ARRAY['topLikedComments', 'topSuperfans', 'topMentions'] AS data
  FROM public.analysis_comments_channel;
--> statement-breakpoint
COMMENT ON VIEW "open"."analysis_comments_channel" IS 'Aggregate comment statistics per channel. Lists of single comments and commenters are removed.';
--> statement-breakpoint
CREATE VIEW "open"."analysis_network" AS
  SELECT scope, generated_at, data FROM public.analysis_network
  WHERE scope NOT LIKE 'commenters%';
--> statement-breakpoint
COMMENT ON VIEW "open"."analysis_network" IS 'Precomputed graphs (channels, brands:<channel>, keywords, transcript_terms:<channel>, thumbnails:<channel>) with nodes, edges and layout.';
--> statement-breakpoint
CREATE VIEW "open"."thumbnail_features" AS
  SELECT video_id, encode(source_phash, 'hex') AS source_phash, generated_at, data
  FROM public.thumbnail_features;
--> statement-breakpoint
COMMENT ON VIEW "open"."thumbnail_features" IS 'Pixel analysis of the current thumbnail: colour, brightness, contrast, faces, text coverage.';
--> statement-breakpoint
GRANT USAGE ON SCHEMA "open" TO "open";
--> statement-breakpoint
GRANT SELECT ON ALL TABLES IN SCHEMA "open" TO "open";
