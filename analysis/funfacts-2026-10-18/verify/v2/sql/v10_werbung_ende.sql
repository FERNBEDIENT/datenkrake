create temp table hv as select distinct h.video_id from heatmap_markers h join videos v on v.id=h.video_id where v.channel_id='UC1t9VFj-O6YUDPQxaVg-NkQ' and not v.is_short;
create temp table seg as select video_id, idx, start_s, duration_s, lower(text) tx, lower(coalesce(lag(text) over w,'')||' '||text) txp from transcript_segments where video_id in (select video_id from hv) window w as (partition by video_id order by idx);
-- segment in which the phrase completes ("ende" in this segment, "werbung" here or in previous)
create temp table we as select video_id, arg_min(start_s, start_s) s, arg_min(start_s+duration_s, start_s) e from seg where regexp_matches(txp, 'werbung\s+ende') and regexp_matches(tx, 'ende') group by 1;
select count(*) videos_with_phrase from we;
create temp table pk as select video_id, arg_max(idx, score) pidx, max(start_ms) dur from heatmap_markers where video_id in (select video_id from we) group by 1;
create temp table hm as select * from heatmap_markers where video_id in (select video_id from we);
create temp table wm as select we.video_id, (select h.idx from hm h where h.video_id=we.video_id and we.s*1000 >= h.start_ms order by h.idx desc limit 1) ws,
 (select h.idx from hm h where h.video_id=we.video_id and we.e*1000 >= h.start_ms order by h.idx desc limit 1) wee from we;
select count(*) n, sum((pidx=ws)::int) exact_s, sum((pidx in (ws, ws+1))::int) s_or_next, sum((pidx=wee)::int) exact_e, sum((pidx in (wee, wee+1))::int) e_or_next, sum((pidx between ws and wee+1)::int) span_or_next from pk join wm using(video_id);
-- videos with an ad (any 'werbung' mention) : how many have phrase
select count(distinct video_id) from seg where regexp_matches(tx,'werbung');
