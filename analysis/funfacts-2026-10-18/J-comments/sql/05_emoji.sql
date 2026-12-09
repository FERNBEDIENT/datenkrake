-- Top emoji per channel: how many channels share each top emoji.
with e as (
  select ch.title, (a.data->>'$.totalComments')::int total,
    from_json(a.data->'$.topEmojis','[{"emoji":"VARCHAR","n":"INTEGER"}]') em
  from analysis_comments_channel a join channels ch on ch.id=a.channel_id
  where json_array_length(a.data->'$.topEmojis')>0)
select em[1].emoji emoji, count(*) n_channels, (select count(*) from e) channels_with_emoji from e group by 1 order by 2 desc;

-- Emoji density: sum of the top-15 emoji counts per 100 collected comments (a lower bound), channels with >= 1000 comments.
with e as (
  select ch.title, (a.data->>'$.totalComments')::int total,
    from_json(a.data->'$.topEmojis','[{"emoji":"VARCHAR","n":"INTEGER"}]') em
  from analysis_comments_channel a join channels ch on ch.id=a.channel_id
  where json_array_length(a.data->'$.topEmojis')>0 and (a.data->>'$.totalComments')::int >= 1000)
select title, total, em[1].emoji top_emoji, em[1].n top_n, em[2].emoji second_emoji, em[2].n second_n,
  round(100.0*list_sum(list_transform(em, x->x.n))/total,1) emoji_per_100
from e order by emoji_per_100 desc;

-- Corpus-wide sum over the per-channel top-15 lists.
select x.emoji, sum(x.n) n
from analysis_comments_channel a, unnest(from_json(a.data->'$.topEmojis','[{"emoji":"VARCHAR","n":"INTEGER"}]')) t(x)
group by 1 order by 2 desc limit 6;
