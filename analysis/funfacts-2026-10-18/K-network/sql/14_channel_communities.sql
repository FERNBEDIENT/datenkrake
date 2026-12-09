-- Channel graph communities: members with onboarding wave (channels.first_seen_at), subscribers, Shorts and livestream share.
with n as (select x->>'$.id' id, (x->>'$.community')::INT comm, (x->>'$.subscribers')::INT subs, (x->>'$.commenters')::INT commenters
  from analysis_network, unnest(from_json(data->'$.nodes','["JSON"]')) t(x) where scope='channels')
select n.comm, c.title, c.first_seen_at::date wave, n.subs, n.commenters,
       round(avg(v.is_short::int),2) shorts_share, round(avg(v.was_livestream::int),2) live_share
from n join channels c on c.id=n.id join videos v on v.channel_id=n.id
group by all order by n.comm, wave, n.subs desc;
