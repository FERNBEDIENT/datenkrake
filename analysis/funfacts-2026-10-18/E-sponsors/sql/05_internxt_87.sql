-- Highest discount percentage attached to a code: Internxt 87 %, spoken in transcripts and listed in descriptions
-- spoken: "<n> % Rabatt" / "<n> Prozent Rabatt" in a caption segment plus the following one
with h as (select t.video_id, t.start_s, t.text||' '||coalesce(lead(t.text) over (partition by t.video_id order by t.idx),'') tx
  from transcript_segments t where t.video_id in (select video_id from transcript_segments where regexp_matches(lower(text), 'prozent|%'))),
m as (select video_id, regexp_extract(lower(tx), '(\d{1,3}) ?(%|prozent) (rabatt|günstiger)',1)::int p, lower(tx) like '%internxt%' or lower(tx) like '%internex%' or lower(tx) like '%code%' or lower(tx) like '%gutschein%' coded
  from h where regexp_matches(lower(tx), '(\d{1,3}) ?(%|prozent) (rabatt|günstiger)'))
select p, count(distinct m.video_id) videos, count(distinct v.channel_id) channels, string_agg(distinct c.title, ' | ') chs
from m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id where p>=80 group by 1 order by 1 desc;
-- descriptions (LLM subset): codes mentioning Internxt and 87 %
select c.title ch, count(*) videos, min(v.published_at)::date first_pub, max(v.published_at)::date last_pub
from analysis_llm_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
where regexp_matches((a.data->'$.description.affiliateOrDiscountCodes')::varchar, '87 ?%') group by 1 order by 2 desc;
-- full current descriptions: Internxt + 87
with d as (select video_id, arg_max(description, last_seen_at) descr from video_descriptions group by 1)
select c.title ch, count(*) videos from d join videos v on v.id=d.video_id join channels c on c.id=v.channel_id
where lower(descr) like '%internxt%' and regexp_matches(descr, '87 ?%') group by 1 order by 2 desc;
