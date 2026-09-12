-- The channel roster with the counts that seeded the a-priori groups.
-- Note what comes back empty: country and created_at are NULL for all 47 channels,
-- which is why this audit has no geography or channel-age grouping.
SELECT c.handle,
       c.title,
       c.country,                                    -- NULL for all 47
       c.created_at::date  AS chan_created,           -- NULL for all 47
       c.inserted_at::date AS tracked_since,          -- the onboarding wave (grp_cohort)
       (SELECT count(*) FROM videos v
          WHERE v.channel_id = c.id)                        AS vids,
       (SELECT count(*) FROM videos v
          WHERE v.channel_id = c.id AND v.is_short)         AS shorts,
       (SELECT count(*) FROM videos v
          WHERE v.channel_id = c.id AND v.was_livestream)   AS streams,
       (SELECT max(subscribers) FROM channel_stats s
          WHERE s.channel_id = c.id)                        AS subs_peak,
       (SELECT count(*) FROM comments cm
          JOIN videos v ON v.id = cm.video_id
          WHERE v.channel_id = c.id)                        AS comments_fetched
FROM channels c
ORDER BY subs_peak DESC NULLS LAST;
