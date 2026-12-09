-- J049 gratitude rate vs creator reply share, J109 superfans, J157 corrections
select json_keys(data) from analysis_comments_channel limit 1;
select c.title ch, (a.data->>'$.totalComments')::int tot, (a.data->'$.intentsRatePer100'->>'$.gratitude')::double grat, (a.data->'$.intentsRatePer100'->>'$.correction')::double corr,
 a.data->>'$.creatorReplies' cr, (a.data->>'$.superfanCount') sf, (a.data->>'$.superfanMinVideos') sfmin, (a.data->>'$.videosWithComments') vwc
from analysis_comments_channel a join channels c on c.id=a.channel_id order by grat desc nulls last
