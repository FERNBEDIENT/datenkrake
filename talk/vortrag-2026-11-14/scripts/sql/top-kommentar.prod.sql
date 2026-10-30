-- @rows
SELECT rank::INTEGER AS rank, likes::BIGINT AS likes, text, video_title, channel_key AS ch,
       coalesce(by_creator, 'false') IN ('true', 't', '1') AS by_creator
FROM prod_top_kommentar WHERE channel_key IN (SELECT key FROM ch)
ORDER BY rank::INTEGER;
