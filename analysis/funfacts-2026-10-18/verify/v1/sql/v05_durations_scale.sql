-- H041 shorts share vs airtime
select count(*) n, count(*) filter (where is_short) shorts, count(*) filter (where is_short and duration_s is null) sh_null, sum(duration_s) filter (where not is_short)/3600.0 long_h, count(*) filter (where not is_short and duration_s is null) long_null,
 sum(case when published_at < '2024-10-15' then 60 else 180 end) filter (where is_short)/3600.0 sh_max_h, median(duration_s) filter (where is_short) sh_med, count(duration_s) filter (where is_short) sh_known from videos;
-- shorts with known duration over 60s
select count(*) filter (where is_short and duration_s>60) from videos;
-- H097 Steuer dein Leben durations 7:30-8:29 since 2024
select count(*) filter (where duration_s between 480 and 509) n800_829, count(*) filter (where duration_s between 450 and 479) n730_759, count(*) filter (where duration_s between 480 and 485) n800_805, count(*) filter (where duration_s between 420 and 449) n700_729, count(*) filter (where duration_s between 510 and 539) n830_859, count(*) n from videos v where channel_id='UC6tOdC66bmw1PTYZ9Mxup0g' and not is_short and published_at>='2024-01-01';
select c.title from channels c where id='UC6tOdC66bmw1PTYZ9Mxup0g';
select duration_s//30*30 b, count(*) from videos where channel_id='UC6tOdC66bmw1PTYZ9Mxup0g' and not is_short and published_at>='2024-01-01' and duration_s between 300 and 720 group by 1 order by 1;
-- before 2024
select count(*) filter (where duration_s between 480 and 509) n800_829, count(*) filter (where duration_s between 450 and 479) n730_759, count(*) n from videos v where channel_id='UC6tOdC66bmw1PTYZ9Mxup0g' and not is_short and published_at<'2024-01-01';
-- M125 rows
select (select count(*) from video_stats) vs, (select count(*) from channel_stats) cs, least((select min(observed_at) from video_stats),(select min(observed_at) from channel_stats)) t0, greatest((select max(observed_at) from video_stats),(select max(observed_at) from channel_stats)) t1;
-- M169 comments
select sum(total_fetched) s, count(*) filter (where total_fetched>0) vids, count(*) nrows from comment_counts;
select sum((data->>'$.totalComments')::bigint) from analysis_comments_channel
;
-- M121 polled before published: rows with observed_at < published_at
with e as (select v.id, v.channel_id, v.published_at, v.first_seen_at, count(s.video_id) filter (where s.observed_at < v.published_at) pre_polls, count(*) filter (where s.observed_at < v.published_at and s.views>0) pre_nonzero
 from videos v left join video_stats s on s.video_id=v.id where v.first_seen_at < v.published_at - interval 1 hour group by all)
select count(*) n_early, count(*) filter (where pre_nonzero=0 and pre_polls>0) zero_only, sum(pre_polls) filter (where pre_nonzero=0) polls_zero, max(date_diff('second', first_seen_at, published_at))/86400.0 maxdays from e;
select v.id, c.title, v.title, v.first_seen_at, v.published_at, date_diff('second', v.first_seen_at, v.published_at)/86400.0 days_early, (select count(*) from video_stats s where s.video_id=v.id and s.observed_at<v.published_at) polls, (select max(views) from video_stats s where s.video_id=v.id and s.observed_at<v.published_at) maxviews from videos v join channels c on c.id=v.channel_id order by days_early desc limit 4
