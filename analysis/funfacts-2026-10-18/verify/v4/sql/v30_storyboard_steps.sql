-- L120: storyboard interval by duration (highest level per video)
select level, count(*) from video_storyboard group by 1 order by 1;
with s as (select sb.video_id, arg_max(sb.interval_ms, sb.level) iv, arg_max(sb.total_frames, sb.level) frames, arg_max(sb.sheet_count, sb.level) sheets, max(sb.level) lv from video_storyboard sb group by 1)
select s.iv, count(*) n, min(v.duration_s) min_d, max(v.duration_s) max_d, count(distinct v.channel_id) chans, sum(frames) frames, sum(sheets) sheets from s join videos v on v.id=s.video_id where not v.is_short group by 1 order by 1;
with s as (select sb.video_id, arg_max(sb.interval_ms, sb.level) iv, arg_max(sb.total_frames, sb.level) frames, arg_max(sb.sheet_count, sb.level) sheets from video_storyboard sb group by 1)
select count(*), sum(frames), sum(sheets) from s join videos v on v.id=s.video_id where not v.is_short;
