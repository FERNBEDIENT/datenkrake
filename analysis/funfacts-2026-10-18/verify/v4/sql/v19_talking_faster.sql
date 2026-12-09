-- D076: words per minute from transcript_segments (words / (last end - first start)), long-form, auto captions
create temp table pv as select ts.video_id, sum(len(regexp_split_to_array(trim(ts.text), '\s+'))) w, (max(ts.start_s+ts.duration_s)-min(ts.start_s))/60 mins
 from transcript_segments ts join transcripts t on t.video_id=ts.video_id where t.is_generated group by 1;
create temp table b as select v.channel_id, year(v.published_at) yr, pv.w/pv.mins wpm from pv join videos v on v.id=pv.video_id where not v.is_short and pv.w>=300 and pv.mins>=2;
create temp table cy as select channel_id, yr, median(wpm) wpm, count(*) n from b group by 1,2 having count(*)>=8;
create temp table cmp as select e.channel_id, e.y0, a.wpm w0, e.y1, b2.wpm w1, b2.wpm/a.wpm-1 ch from (select channel_id, min(yr) y0, max(yr) y1 from cy group by 1 having max(yr)-min(yr)>=3) e
 join cy a on a.channel_id=e.channel_id and a.yr=e.y0 join cy b2 on b2.channel_id=e.channel_id and b2.yr=e.y1;
select count(*) n, sum((ch>0)::INT) faster, sum((ch<0)::INT) slower, round(100*median(ch),1) med_pct from cmp;
select c.title, y0, round(w0) w0, y1, round(w1) w1, round(100*ch,1) pct from cmp join channels c on c.id=cmp.channel_id order by pct desc;
-- control: same comparison but last year capped at 2024 (old, unpunctuated ASR era only)
create temp table cmp2 as select e.channel_id, a.wpm w0, b2.wpm w1, b2.wpm/a.wpm-1 ch from (select channel_id, min(yr) y0, max(yr) y1 from cy where yr<=2024 group by 1 having max(yr)-min(yr)>=3) e
 join cy a on a.channel_id=e.channel_id and a.yr=e.y0 join cy b2 on b2.channel_id=e.channel_id and b2.yr=e.y1;
select count(*) n, sum((ch>0)::INT) faster, round(100*median(ch),1) med_pct from cmp2;
