-- Most title+thumbnail bundles for one video (video_variants)
select v.id, c.title channel, v.title, count(*) bundles,
  count(distinct title_id) titles, count(distinct thumbnail_id) thumbs
from video_variants vv join videos v on v.id=vv.video_id join channels c on c.id=v.channel_id
group by all order by bundles desc limit 8;
