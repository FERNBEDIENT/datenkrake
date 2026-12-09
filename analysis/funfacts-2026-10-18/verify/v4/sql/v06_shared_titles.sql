-- B024: titles shared across channels (exact, case-insensitive, trimmed)
select count(*) videos, count(distinct title) distinct_exact, count(distinct lower(trim(title))) distinct_lower from videos;
with t as (select lower(trim(v.title)) t, v.channel_id, c.title ch, v.published_at, v.id from videos v join channels c on c.id=v.channel_id)
select t, count(distinct channel_id) nch, count(*) nv, string_agg(ch||' '||cast(published_at as date)||' '||id, ' | ' order by published_at) who
from t group by 1 having count(distinct channel_id)>1 order by nch desc, t;
-- also check historical titles (video_titles) shared across channels
with t as (select distinct lower(trim(vt.title)) t, v.channel_id from video_titles vt join videos v on v.id=vt.video_id)
select t, count(distinct channel_id) from t group by 1 having count(distinct channel_id)>1 order by 2 desc;
