-- "In the end" words: each has one owner. Share of all corpus occurrences said by the top channel,
-- against that channel's share of all transcript words. Tokens: lowercase, [tags] removed, split on non-letters.
with tok as (
  select v.channel_id, s.video_id,
         unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9]+')) as w
  from transcript_segments s join videos v on v.id = s.video_id),
words as (select channel_id, count(*) as n_words from tok where w <> '' group by 1),
total as (select sum(n_words) as all_words from words),
hits as (
  select w, channel_id, count(*) as n, count(distinct video_id) as videos
  from tok where w in ('letztendlich', 'letztlich', 'schlussendlich', 'endeffekt', 'halt', 'natürlich', 'offenbar', 'zumindestens')
  group by 1, 2),
ranked as (
  select h.*, sum(n) over (partition by w) as corpus_n,
         row_number() over (partition by w order by n desc) as rk
  from hits h)
select r.w, c.title as channel, r.n, r.corpus_n,
       round(100.0 * r.n / r.corpus_n, 1) as pct_of_corpus_uses,
       round(100.0 * wd.n_words / t.all_words, 2) as pct_of_corpus_words,
       round(1000.0 * r.n / wd.n_words, 2) as per_1000_words,
       round(1000.0 * (r.corpus_n - r.n) / (t.all_words - wd.n_words), 3) as rest_per_1000_words,
       r.videos as videos_with_word,
       (select count(distinct video_id) from transcript_segments s2 join videos v2 on v2.id = s2.video_id where v2.channel_id = r.channel_id) as channel_videos
from ranked r join words wd using (channel_id) cross join total t join channels c on c.id = r.channel_id
where r.rk <= 2
order by r.w, r.rk;
