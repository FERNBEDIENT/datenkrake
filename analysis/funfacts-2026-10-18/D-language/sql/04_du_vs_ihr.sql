-- Addressing one viewer (du) or the audience (ihr). Unambiguous forms only:
-- du-forms: du, dich, dir, kannst, hast, siehst, and ihr-forms: euch, könnt, habt, seht, euer, eure
-- ("ihr" itself is left out: it is also "her/their"). Formal: "ihnen" (also "them", so an upper bound).
with tok as (
  select v.channel_id,
         unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9]+')) as w
  from transcript_segments s join videos v on v.id = s.video_id),
agg as (
  select channel_id,
         count(*) filter (where w <> '') as words,
         count(*) filter (where w in ('du','dich','dir','kannst','hast','siehst')) as du_forms,
         count(*) filter (where w in ('euch','könnt','habt','seht','euer','eure')) as ihr_forms,
         count(*) filter (where w = 'ihnen') as ihnen
  from tok group by 1)
select c.title as channel, words, du_forms, ihr_forms,
       round(100.0 * du_forms / (du_forms + ihr_forms), 1) as du_share_pct,
       ihnen, round(10000.0 * ihnen / words, 2) as ihnen_per_10k_words
from agg join channels c on c.id = agg.channel_id
order by du_share_pct;

-- corpus totals
with tok as (
  select unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9]+')) as w
  from transcript_segments s)
select count(*) filter (where w <> '') as words,
       count(*) filter (where w in ('du','dich','dir','kannst','hast','siehst')) as du_forms,
       count(*) filter (where w in ('euch','könnt','habt','seht','euer','eure')) as ihr_forms,
       count(*) filter (where w = 'ihnen') as ihnen,
       count(*) filter (where w = 'euch') as euch
from tok;
