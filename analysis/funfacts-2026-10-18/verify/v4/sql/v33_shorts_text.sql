-- C132: text coverage / faces on Shorts vs long-form thumbnails, pooled and within channel
create temp table t as select v.channel_id, v.is_short, (tf.data->>'$.textCoverage')::DOUBLE tc, (tf.data->>'$.textWords')::INT tw, (tf.data->>'$.faces')::INT f, (tf.data->>'$.width')::INT w
 from thumbnail_features tf join videos v on v.id=tf.video_id;
select is_short, count(*) n, round(avg(tc),3) tc, round(avg((tw=0)::INT),3) no_text, round(avg((tc=0)::INT),3) tc0, round(avg((f>0)::INT),3) face from t group by 1;
-- 1280 px only
select is_short, count(*) n, round(avg(tc),3) tc, round(avg((tw=0)::INT),3) no_text, round(avg((f>0)::INT),3) face from t where w=1280 group by 1;
-- within channel: channels with >= 30 of each
with p as (select channel_id, avg(tc) filter (where is_short) s, avg(tc) filter (where not is_short) l, avg((f>0)::INT) filter (where is_short) fs, avg((f>0)::INT) filter (where not is_short) fl,
  count(*) filter (where is_short) ns, count(*) filter (where not is_short) nl from t group by 1)
select count(*) chans, sum((s<l)::INT) shorts_less_text, round(median(l/nullif(s,0)),1) med_ratio, sum((fs<fl)::INT) shorts_fewer_faces, round(median(fs-fl),3) med_face_diff from p where ns>=30 and nl>=30;
