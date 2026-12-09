-- C028: exact phash duplicates in thumbnail_features (current thumbnail)
with t as (select tf.video_id, tf.source_phash ph, v.is_short, v.channel_id from thumbnail_features tf join videos v on v.id=tf.video_id),
g as (select ph, count(*) n from t group by 1)
select count(*) total, sum((g.n>1)::INT) dup_videos, sum((g.n>1 and is_short)::INT) dup_shorts, round(sum((g.n>1 and is_short)::INT)/sum((g.n>1)::INT),3) shr,
  sum(is_short::INT) shorts_total, round(avg(is_short::INT),3) shorts_share_all from t join g using (ph);
with t as (select tf.video_id, tf.source_phash ph, v.is_short, v.channel_id from thumbnail_features tf join videos v on v.id=tf.video_id)
select ph, count(*) n, count(distinct channel_id) nch, sum(is_short::INT) shorts from t group by 1 order by n desc limit 8;
-- duplicates within vs across channels
with t as (select tf.video_id, tf.source_phash ph, v.is_short, v.channel_id from thumbnail_features tf join videos v on v.id=tf.video_id),
g as (select ph, count(*) n, count(distinct channel_id) nch from t group by 1 having count(*)>1)
select sum(n) vids, sum(case when nch=1 then n end) within_one_channel from g;
-- width of shorts thumbnails, stripe heuristic: phash bits of outer columns zero
select (data->>'$.width')::INT w, (data->>'$.height')::INT h, v.is_short, count(*) from thumbnail_features tf join videos v on v.id=tf.video_id group by all order by 4 desc limit 10;
;
-- which channel owns the most common hash
select c.title, count(*), min(v.published_at), max(v.published_at), any_value(v.title) from thumbnail_features tf join videos v on v.id=tf.video_id join channels c on c.id=v.channel_id where tf.source_phash='00fb1b1f1868e000' group by 1;
-- stripe heuristic: every row byte has bits 0 and 7 clear, at 1280 px
with t as (select v.is_short, tf.source_phash ph from thumbnail_features tf join videos v on v.id=tf.video_id where (tf.data->>'$.width')::INT=1280),
b as (select is_short, ph, list_bool_and(list_transform(range(8), i -> (('0x'||substr(ph, 2*i+1, 2))::INT & 129) = 0)) stripe from t)
select is_short, count(*), round(avg(stripe::INT),3) from b group by 1;
