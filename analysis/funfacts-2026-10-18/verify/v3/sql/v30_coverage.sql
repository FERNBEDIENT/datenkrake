-- M127: how many per-video tables each video appears in
create temp table p as
select id,
 (id in (select video_id from transcripts where not coalesce(no_transcript,false)))::int a1,
 (id in (select video_id from video_heatmap))::int a2, (id in (select video_id from video_storyboard))::int a3,
 (id in (select video_id from analysis_llm_video))::int a4, (id in (select video_id from video_ad_segments))::int a5,
 (id in (select video_id from video_music))::int a6, (id in (select video_id from analysis_comments_video))::int a7,
 (id in (select video_id from thumbnail_features))::int a8, (id in (select video_id from analysis_video))::int a9,
 (id in (select video_id from video_descriptions))::int a10, (id in (select video_id from video_variants))::int a11,
 (id in (select video_id from thumbnails))::int a12, (id in (select video_id from video_titles))::int a13,
 (id in (select video_id from video_stats))::int a14, (id in (select video_id from comment_counts where total_fetched>0))::int a15
from videos;
select a1+a2+a3+a4+a5+a6+a7+a8+a9+a10+a11+a12+a13+a14+a15 k, count(*) from p group by 1 order by 1 desc limit 3;
select sum(a6) music_in_14 from p where a1+a2+a3+a4+a5+a6+a7+a8+a9+a10+a11+a12+a13+a14+a15=14;
select round(avg(a1),3) tr, round(avg(a4),3) llm, round(avg(a2),3) hm, round(avg(a3),3) sb, round(avg(a5),3) ad, round(avg(a6),3) mus from p;
-- music videos: how many tables do they have?
select max(a1+a2+a3+a4+a5+a6+a7+a8+a9+a10+a11+a12+a13+a14+a15) from p where a6=1;
