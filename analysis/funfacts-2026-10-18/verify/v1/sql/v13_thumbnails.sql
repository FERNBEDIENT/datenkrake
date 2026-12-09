-- C029 face share per channel, long-form
with f as (select c.title ch, v.is_short, (t.data->>'$.faces')::int faces from thumbnail_features t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id)
select ch, count(*) n, round(avg((faces>0)::int),3) face_share from f where not is_short group by 1 having count(*)>=30 order by face_share desc;
with f as (select c.title ch, v.is_short, (t.data->>'$.faces')::int faces from thumbnail_features t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id)
select round(avg((faces>0)::int),3) all_face, round(avg((faces>0)::int) filter (where not is_short),3) long_face, round(avg((faces>=2)::int),3) two_plus, count(*) from f;
with f as (select c.title ch, (t.data->>'$.faces')::int faces from thumbnail_features t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id)
select ch, count(*), round(avg((faces>=2)::int),3) two from f group by 1 having count(*)>=30 order by two desc limit 3;
-- C073 SmartHütte
select count(*) vids, count(t.video_id) with_tf, count(distinct t.source_phash) phashes, min(v.published_at), max(v.published_at), avg((t.data->>'$.faces')::int) faces, avg((t.data->>'$.saturation')::double) sat from videos v join channels c on c.id=v.channel_id left join thumbnail_features t on t.video_id=v.id where c.title='SmartHütte';
select th.phash, th.width, count(*) from thumbnails th join videos v on v.id=th.video_id join channels c on c.id=v.channel_id where c.title='SmartHütte' group by 1,2;
select distinct t.source_phash from thumbnail_features t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id where c.title='SmartHütte';
-- C133 dominant colour > 50 %
with d as (select v.id, c.title ch, v.title, v.is_short, (t.data->'$.dominant'->0->>'$.frac')::double f, t.data->'$.dominant'->0->>'$.hex' hex from thumbnail_features t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id)
select count(*) n, count(*) filter (where f>0.5) over50, round(avg((f>0.5)::int),3) sh, count(*) filter (where f>0.5 and not is_short) lf_over, round(avg((f>0.5)::int) filter (where not is_short),3) lf_sh, round(avg((f>0.5)::int) filter (where is_short),3) sh_sh from d;
with d as (select v.id, c.title ch, v.title, v.is_short, (t.data->'$.dominant'->0->>'$.frac')::double f from thumbnail_features t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id)
select ch, count(*) n, count(*) filter (where f>0.5) k, round(avg((f>0.5)::int),3) s from d where not is_short group by 1 having count(*)>=30 order by s desc limit 3;
with d as (select v.id, c.title ch, v.title, (t.data->'$.dominant'->0->>'$.frac')::double f, t.data->'$.dominant'->0->>'$.hex' hex from thumbnail_features t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id)
select * from d order by f desc limit 3
;
-- C029 channel-mean face share and two-plus faces long-form
with f as (select c.title ch, v.is_short, (t.data->>'$.faces')::int faces from thumbnail_features t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id where not v.is_short),
g as (select ch, avg((faces>0)::int) s, avg((faces>=2)::int) two, count(*) n from f group by 1 having count(*)>=30)
select round(avg(s),3) mean_of_channels, round(median(s),3) median_of_channels, count(*) from g;
with f as (select c.title ch, (t.data->>'$.faces')::int faces from thumbnail_features t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id where not v.is_short)
select ch, count(*), round(avg((faces>=2)::int),3) two from f group by 1 having count(*)>=30 order by two desc limit 3
