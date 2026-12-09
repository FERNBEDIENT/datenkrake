select a.video_id, c.title ch, (a.data->>'$.commentCount')::int cc_analysis, (a.data->>'$.totalReplies')::int replies, a.generated_at, cnt.total_fetched, cnt.last_fetched_at from analysis_comments_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id left join comment_counts cnt on cnt.video_id=a.video_id
order by cc_analysis desc limit 4
;
select a.video_id, (a.data->>'$.commentCount')::int cc_analysis, cnt.total_fetched from analysis_comments_video a join comment_counts cnt on cnt.video_id=a.video_id where a.video_id='rg2kWAtSZ7Y'
;
select count(*) from analysis_comments_video
;
-- per-video counts in the export-day channel analysis (full comment store)
with x as (select a.channel_id, unnest(from_json(a.data->'$.videosByComments', '[{"videoId":"VARCHAR","title":"VARCHAR","comments":"INTEGER","count":"INTEGER","n":"INTEGER"}]')) r from analysis_comments_channel a)
select channel_id, r.videoId, r.comments, r.count, r.n from x order by coalesce(r.comments, r.count, r.n) desc limit 4
;
select (data->'$.videosByComments'->0)::varchar from analysis_comments_channel limit 1
;
select * from comment_counts where video_id='k0dGYzO9Ib0'
