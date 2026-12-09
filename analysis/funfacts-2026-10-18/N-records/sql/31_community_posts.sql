-- Community posts: most posts captured per channel, and the poll with the most votes.
-- poll.totalVotesText looks like '123 Stimmen' (narrow no-break space) or '1.234 Stimmen' / '1,2 Tsd. Stimmen'.
(select 'posts' kind, p.channel_id, c.title channel, null::varchar post_id, null::varchar as post_text, count(*)::double n, null::varchar votes_text
 from channel_posts p join channels c on c.id=p.channel_id group by all order by n desc limit 5)
union all
(select 'poll', p.channel_id, c.title, p.id, left(p.data->>'$.text', 90),
   case when p.data->>'$.poll.totalVotesText' ilike '%Tsd%'
        then replace(regexp_extract(p.data->>'$.poll.totalVotesText', '([0-9.,]+)', 1), ',', '.')::double * 1000
        else replace(regexp_extract(p.data->>'$.poll.totalVotesText', '([0-9.,]+)', 1), '.', '')::double end,
   p.data->>'$.poll.totalVotesText'
 from channel_posts p join channels c on c.id=p.channel_id
 where json_type(p.data->'$.poll') = 'OBJECT' order by 6 desc limit 6);
