-- Videos with more than one SponsorBlock sponsor segment
with n as (select video_id, count(*) k from ad_segments where source='sponsorblock' and category='sponsor' group by 1)
select k sponsor_segments, count(*) videos from n group by 1 order by 1;
with n as (select video_id, count(*) k, sum(end_ms-start_ms)/1000.0 s from ad_segments where source='sponsorblock' and category='sponsor' group by 1)
select n.video_id, c.title ch, v.title, k, round(s,1) total_s from n join videos v on v.id=n.video_id join channels c on c.id=v.channel_id where k>=3;
-- LLM subset: number of entries in description.sponsors
select json_array_length(data->'$.description.sponsors') k, count(*) videos from analysis_llm_video group by 1 order by 1;
select a.video_id, c.title ch, v.title, json_array_length(data->'$.description.sponsors') k from analysis_llm_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id order by k desc nulls last limit 2;
