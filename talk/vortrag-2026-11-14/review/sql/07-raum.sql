-- raum: share of views, comments and subscribers that belongs to the 15 creators in the room (anwesend.json defaults, FERNBEDIENT not counted)
CREATE OR REPLACE TEMP VIEW room AS
SELECT unnest(['alex_kly','flotomation','haus_automation','jan_poertner','richard_polzer','simon42','smart_home_more',
               'smarterkram','smarthome_yourself','smartrev','smartzeug','spiel_und_zeug','t_flow','tristan','verdrahtet']) AS key;

SELECT count(*) AS room_n, (SELECT count(*) FROM vch) AS channels FROM room JOIN vch USING (key);

-- per-channel inputs: views (max per video and last non-zero poll), comments (fetched, channel aggregate), subscribers
CREATE OR REPLACE TEMP VIEW per_ch AS
SELECT c.key,
       (SELECT sum(l.views_max) FROM vv JOIN vlast l ON l.video_id = vv.id WHERE vv.channel_id = c.channel_id) AS views_max,
       (SELECT sum(l.views) FROM vv JOIN vlast l ON l.video_id = vv.id WHERE vv.channel_id = c.channel_id) AS views_last,
       (SELECT sum(l.views_max) FROM vv JOIN vlast l ON l.video_id = vv.id
         WHERE vv.channel_id = c.channel_id AND l.observed_at >= TIMESTAMP '2026-10-01') AS views_fresh,
       (SELECT sum(cc.total_fetched) FROM vv JOIN comment_counts cc ON cc.video_id = vv.id WHERE vv.channel_id = c.channel_id) AS comments_fetched,
       (SELECT (a.data->>'totalComments')::bigint FROM analysis_comments_channel a WHERE a.channel_id = c.channel_id) AS comments_total,
       (SELECT (a.data->>'totalComments')::bigint - (a.data->>'creatorReplies')::bigint FROM analysis_comments_channel a WHERE a.channel_id = c.channel_id) AS comments_wo_creator,
       (SELECT subs FROM chlast WHERE chlast.channel_id = c.channel_id) AS subs
FROM vch c;

SELECT round(100.0 * sum(views_max) FILTER (WHERE key IN (SELECT key FROM room)) / sum(views_max), 2) AS pct_views_max,
       round(100.0 * sum(views_last) FILTER (WHERE key IN (SELECT key FROM room)) / sum(views_last), 2) AS pct_views_last,
       round(100.0 * sum(views_fresh) FILTER (WHERE key IN (SELECT key FROM room)) / sum(views_fresh), 2) AS pct_views_polled_in_october,
       round(100.0 * sum(comments_total) FILTER (WHERE key IN (SELECT key FROM room)) / sum(comments_total), 2) AS pct_comments_total,
       round(100.0 * sum(comments_fetched) FILTER (WHERE key IN (SELECT key FROM room)) / sum(comments_fetched), 2) AS pct_comments_fetched,
       round(100.0 * sum(comments_wo_creator) FILTER (WHERE key IN (SELECT key FROM room)) / sum(comments_wo_creator), 2) AS pct_comments_without_creator_replies,
       round(100.0 * sum(subs) FILTER (WHERE key IN (SELECT key FROM room)) / sum(subs), 2) AS pct_subs,
       sum(views_max) AS views_all, sum(comments_total) AS comments_all, sum(subs) AS subs_all
FROM per_ch;

-- share of the room's and the rest's views that come from videos last polled before August (staleness bias)
SELECT (vv.key IN (SELECT key FROM room)) AS in_room,
       round(100.0 * sum(l.views_max) FILTER (WHERE l.observed_at < TIMESTAMP '2026-08-01') / sum(l.views_max), 1) AS pct_views_stale
FROM vv JOIN vlast l ON l.video_id = vv.id GROUP BY 1;

-- the biggest contributors (does one channel carry the room share?)
SELECT key, views_max, round(100.0 * views_max / sum(views_max) OVER (), 1) AS pct, key IN (SELECT key FROM room) AS in_room
FROM per_ch ORDER BY views_max DESC LIMIT 10;
