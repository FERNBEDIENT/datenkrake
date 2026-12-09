-- For each channel: the largest share of its own commenters that also commented on one other channel,
-- plus commenters per subscriber and comments per video, all from analysis_network scope 'channels'.
with n as (
  select x->>'$.id' id, x->>'$.title' title, (x->>'$.commenters')::INT commenters, (x->>'$.comments')::INT n_comments,
         (x->>'$.videos')::INT videos, (x->>'$.subscribers')::INT subscribers
  from analysis_network, unnest(from_json(data->'$.nodes', '["JSON"]')) t(x) where scope='channels'),
e as (
  select e->>'$.source' a, e->>'$.target' b, (e->>'$.weight')::INT w
  from analysis_network, unnest(from_json(data->'$.edges', '["JSON"]')) t(e) where scope='channels'),
both_ as (select a src, b dst, w from e union all select b, a, w from e),
best as (select src, arg_max(dst, w) partner, max(w) w from both_ group by src)
select n.title, n.subscribers, n.commenters, p.title partner, b.w shared,
       round(b.w / n.commenters, 3) share_at_partner,
       round(n.commenters / n.subscribers, 4) commenters_per_sub,
       round(n.n_comments / n.videos, 1) comments_per_video
from n join best b on b.src=n.id join n p on p.id=b.partner
order by share_at_partner desc;

-- how often each channel is the "biggest partner" (most shared commenters) of another channel
with e as (
  select e->>'$.source' a, e->>'$.target' b, (e->>'$.weight')::INT w
  from analysis_network, unnest(from_json(data->'$.edges', '["JSON"]')) t(e) where scope='channels'),
both_ as (select a src, b dst, w from e union all select b, a, w from e),
best as (select src, arg_max(dst, w) partner from both_ group by src)
select c.title, count(*) times_biggest_partner from best join channels c on c.id=best.partner group by 1 order by 2 desc;

-- coverage check for the caveat: videos with at least one collected comment, Tipps, Tests & News
select c.title, count(*) videos, count(*) filter (where cc.total_fetched > 0) with_comments
from videos v join channels c on c.id=v.channel_id left join comment_counts cc on cc.video_id=v.id
where c.title='Tipps, Tests & News' group by 1;
