-- I152: earliest spoken "connected home over ip" / "project chip" and earliest title with "Matter"
select v.published_at, c.title ch, ts.video_id, round(ts.start_s) s, ts.text from transcript_segments ts join videos v on v.id=ts.video_id join channels c on c.id=v.channel_id
 where regexp_matches(lower(ts.text), 'connected home|over ip|projekt chip|project chip|chip projekt') order by v.published_at limit 8;
select v.published_at, c.title, v.id, v.title from videos v join channels c on c.id=v.channel_id where regexp_matches(lower(v.title), '\bmatter\b') order by 1 limit 5;
select count(*) from videos where regexp_matches(lower(title), '\bmatter\b');
-- earliest spoken "matter" in a smart-home sense
select v.published_at, c.title, ts.video_id, round(ts.start_s), ts.text from transcript_segments ts join videos v on v.id=ts.video_id join channels c on c.id=v.channel_id where regexp_matches(lower(ts.text), '\bmatter\b') order by 1 limit 6;
-- historical titles (A/B or edits) mentioning matter earlier?
select min(v.published_at) from video_titles vt join videos v on v.id=vt.video_id where regexp_matches(lower(vt.title), '\bmatter\b');
;
select v.published_at, c.title, v.title from videos v join channels c on c.id=v.channel_id where v.published_at between '2019-12-01' and '2021-05-15' and regexp_matches(lower(v.title), 'connected home|\bchip\b|zigbee alliance|csa') order by 1;
select v.published_at, c.title, ts.video_id, round(ts.start_s), ts.text from transcript_segments ts join videos v on v.id=ts.video_id join channels c on c.id=v.channel_id where v.published_at between '2019-12-01' and '2021-05-15' and regexp_matches(lower(ts.text), '(projekt|project) ?chip|\bchip\b.*(apple|google|amazon|standard)|zigbee allianz|zigbee alliance') order by 1 limit 8;
