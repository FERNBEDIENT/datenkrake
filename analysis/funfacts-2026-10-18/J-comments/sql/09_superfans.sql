-- superfanCount: identifiable commenters (not the creator) who commented on at least superfanMinVideos
-- (= max(2, ceil(10 % of videosWithComments))) different videos of the channel.
select ch.title, (a.data->>'$.superfanCount')::int superfans, (a.data->>'$.superfanMinVideos')::int min_videos,
  (a.data->>'$.videosWithComments')::int videos_with_comments, (a.data->>'$.uniqueCommenters')::int commenters
from analysis_comments_channel a join channels ch on ch.id=a.channel_id
order by superfans desc, min_videos desc limit 10;
