-- M128: description lengths (all versions in video_descriptions), the 5000-character wall
select count(*) versions, count(distinct video_id) videos, max(length(description)) max_len, median(length(description)) med_len,
  count(*) filter (where length(description)=5000) at5000, count(distinct video_id) filter (where length(description)=5000) vids5000,
  count(*) filter (where length(description) between 4950 and 4999) near, count(*) filter (where strlen(description) > 5000) bytes_over
from video_descriptions;
select c.title, count(distinct vd.video_id) from video_descriptions vd join videos v on v.id=vd.video_id join channels c on c.id=v.channel_id where length(vd.description)=5000 group by 1;
-- median over current descriptions only
select median(length(d)) from (select arg_max(description, last_seen_at) d from video_descriptions group by video_id);
