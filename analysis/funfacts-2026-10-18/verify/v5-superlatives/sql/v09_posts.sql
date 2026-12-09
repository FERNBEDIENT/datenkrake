-- most-voted poll; totalVotesText like "14.344 Stimmen" or "1,2 Tsd. Stimmen"
select p.id, c.title ch, data->>'$.poll.totalVotesText' vt,
  try_cast(regexp_replace(regexp_extract(data->>'$.poll.totalVotesText', '^([\d.]+)', 1), '\.', '', 'g') as int) votes,
  left(data->>'$.text', 60) txt
from channel_posts p join channels c on c.id=p.channel_id where json_type(data, '$.poll') = 'OBJECT' order by votes desc nulls last limit 4
;
-- any vote texts that do not parse as plain integers (Tsd., Mio.)
select data->>'$.poll.totalVotesText' vt from channel_posts where json_type(data, '$.poll') = 'OBJECT' and not regexp_matches(data->>'$.poll.totalVotesText', '^[\d.]+ Stimmen?$')
