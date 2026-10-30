-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-1/sql/03_k03_link_amazon.sql --limit 60
-- K03: Amazon's new short link link.amazon in the descriptions of the 39 channels.
-- Match "link.amazon/" with or without scheme, any description version.
CREATE TEMP TABLE dv AS
SELECT d.video_id, v.key, v.title, v.pub_local, v.published_at, v.short, d.first_seen_at, d.last_seen_at,
       regexp_matches(lower(d.description), 'link\.amazon/') AS la,
       regexp_matches(lower(d.description), 'amzn\.to/') AS has_at,
       regexp_matches(lower(d.description), 'link\.amazon') AS la_loose
FROM video_descriptions d JOIN v ON v.id = d.video_id;
-- totals: videos and channels with link.amazon in any version; loose match (no slash) for comparison
SELECT count(DISTINCT video_id) FILTER (WHERE la) AS videos_la, count(DISTINCT key) FILTER (WHERE la) AS channels_la,
       count(DISTINCT video_id) FILTER (WHERE la_loose) AS videos_la_loose, count(DISTINCT key) FILTER (WHERE la_loose) AS channels_la_loose
FROM dv;
-- earliest by publication and earliest by first time we saw the text
SELECT 'by_publication' AS what, key, video_id, title, pub_local, first_seen_at FROM dv WHERE la ORDER BY published_at LIMIT 3;
SELECT 'by_first_seen' AS what, key, video_id, title, pub_local, first_seen_at FROM dv WHERE la ORDER BY first_seen_at LIMIT 3;
-- first link.amazon per channel (publication date, Berlin)
SELECT key, min(pub_local)::DATE AS first_pub, count(DISTINCT video_id) AS videos FROM dv WHERE la GROUP BY 1 ORDER BY 2;
-- old videos (published before 2026-07-23) re-read after that date: any with link.amazon in a version seen after?
SELECT count(DISTINCT video_id) AS old_reread,
       count(DISTINCT video_id) FILTER (WHERE la) AS with_la,
       count(DISTINCT video_id) FILTER (WHERE has_at) AS with_amzn_to
FROM dv WHERE published_at < TIMESTAMP '2026-07-23' AND last_seen_at >= TIMESTAMP '2026-07-24';
-- channels that put any Amazon short link (old or new) into a video published since 2026-07-23, and how many of them use link.amazon
WITH r AS (SELECT key, bool_or(la) AS uses_la, bool_or(has_at) AS uses_at FROM dv WHERE published_at >= TIMESTAMP '2026-07-23' GROUP BY 1)
SELECT count(*) FILTER (WHERE uses_la OR uses_at) AS channels_any_short, count(*) FILTER (WHERE uses_la) AS channels_la,
       count(*) FILTER (WHERE uses_at AND NOT uses_la) AS only_amzn_to FROM r;
-- per publication month: current (latest) description, share of link.amazon among videos with any Amazon short link
WITH cur AS (SELECT DISTINCT ON (video_id) * FROM dv ORDER BY video_id, last_seen_at DESC)
SELECT strftime(pub_local, '%Y-%m') AS month, count(*) AS videos, sum(has_at::INT) AS amzn_to, sum(la::INT) AS link_amazon,
       sum((la OR has_at)::INT) AS either, round(100.0*sum(la::INT)/nullif(sum((la OR has_at)::INT),0),1) AS la_share_pct
FROM cur WHERE published_at >= TIMESTAMP '2026-06-01' GROUP BY 1 ORDER BY 1;
-- hidden channels must not appear: count link.amazon videos of non-kiosk channels (sanity, no names)
SELECT count(DISTINCT d.video_id) AS la_videos_hidden_channels
FROM video_descriptions d JOIN videos x ON x.id = d.video_id JOIN kiosk_channel_config c ON c.channel_id = x.channel_id AND NOT c.visible
WHERE regexp_matches(lower(d.description), 'link\.amazon/');
-- hand check of the first one: the lines with link.amazon in the earliest video
SELECT dv.video_id, strip_accents(l) AS line FROM dv JOIN video_descriptions d ON d.video_id = dv.video_id
CROSS JOIN unnest(string_split(d.description, chr(10))) AS t(l)
WHERE dv.la AND dv.video_id = (SELECT video_id FROM dv WHERE la ORDER BY published_at LIMIT 1) AND lower(l) LIKE '%link.amazon%' LIMIT 5;
-- videos that gained link.amazon in a later version
WITH s AS (SELECT video_id, arg_min(la, first_seen_at) AS first_la, arg_max(la, first_seen_at) AS last_la, arg_min(has_at, first_seen_at) AS first_at, count(*) AS n FROM dv GROUP BY 1)
SELECT count(*) FILTER (WHERE NOT first_la AND last_la) AS gained_la, count(*) FILTER (WHERE NOT first_la AND last_la AND first_at) AS gained_la_had_amzn_to FROM s WHERE n > 1;
