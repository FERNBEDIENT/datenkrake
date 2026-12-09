-- First titles naming ChatGPT (ChatGPT launched 2022-11-30).
select c.title channel, v.id, v.published_at, v.title, date_diff('day', date '2022-11-30', v.published_at) days_after_launch
from videos v join channels c on c.id=v.channel_id where regexp_matches(v.title,'(?i)chat ?gpt') order by v.published_at limit 3
