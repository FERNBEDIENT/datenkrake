-- Share of all videos present in each per-video table, and how many appear in all 15.
create temp table cov as
select v.id, v.channel_id, v.title, v.is_short,
  exists(select 1 from transcripts t where t.video_id = v.id and not coalesce(t.no_transcript, false)) as transcript,
  exists(select 1 from video_heatmap a where a.video_id = v.id) as heatmap,
  exists(select 1 from video_storyboard a where a.video_id = v.id) as storyboard,
  exists(select 1 from analysis_llm_video a where a.video_id = v.id) as llm,
  exists(select 1 from video_ad_segments a where a.video_id = v.id) as ad_segments,
  exists(select 1 from video_music a where a.video_id = v.id) as music,
  exists(select 1 from analysis_comments_video a where a.video_id = v.id) as comment_analysis,
  exists(select 1 from thumbnail_features a where a.video_id = v.id) as thumb_features,
  exists(select 1 from analysis_video a where a.video_id = v.id) as transcript_analysis,
  exists(select 1 from video_descriptions a where a.video_id = v.id) as description,
  exists(select 1 from video_variants a where a.video_id = v.id) as variants,
  exists(select 1 from thumbnails a where a.video_id = v.id) as thumbnails,
  exists(select 1 from video_titles a where a.video_id = v.id) as titles,
  exists(select 1 from video_stats a where a.video_id = v.id) as stats,
  exists(select 1 from comment_counts a where a.video_id = v.id and a.total_fetched > 0) as comments
from videos v;
select count(*) as videos,
  round(avg(transcript::int),3) transcript, round(avg(llm::int),3) llm, round(avg(heatmap::int),3) heatmap,
  round(avg(storyboard::int),3) storyboard, round(avg(ad_segments::int),3) ad_segments, round(avg(music::int),3) music
from cov;
select is_short, count(*) as videos, round(avg(transcript::int),3) transcript, round(avg(llm::int),3) llm,
  round(avg(heatmap::int),3) heatmap, round(avg(storyboard::int),3) storyboard from cov group by 1;
with s as (select *, transcript::int+heatmap::int+storyboard::int+llm::int+ad_segments::int+music::int
  +comment_analysis::int+thumb_features::int+transcript_analysis::int+description::int+variants::int
  +thumbnails::int+titles::int+stats::int+comments::int as tables_present from cov)
select tables_present, count(*) as videos from s group by 1 order by 1 desc limit 3;
with s as (select *, transcript::int+heatmap::int+storyboard::int+llm::int+ad_segments::int+music::int
  +comment_analysis::int+thumb_features::int+transcript_analysis::int+description::int+variants::int
  +thumbnails::int+titles::int+stats::int+comments::int as tables_present from cov)
select s.id, c.title as channel, s.title, l.n_obs, music from s join channels c on c.id = s.channel_id
join video_stats_latest l on l.video_id = s.id where tables_present = 14 order by n_obs desc limit 3;
