-- D136: "äh"/"ähm" per 1000 words per channel, channels with >= 100 000 transcript words.
-- RE2's \b is ASCII-only, so word edges around umlauts are spelled out.
create temp table r as select c.title ch, sum(len(regexp_split_to_array(trim(lower(ts.text)), '\s+'))) w,
 sum(len(regexp_extract_all(lower(ts.text), '(^|[^a-zäöüß])(äh|ähm)([^a-zäöüß]|$)'))) aeh
 from transcript_segments ts join videos v on v.id=ts.video_id join channels c on c.id=v.channel_id group by 1;
select ch, w, aeh, round(1000.0*aeh/w,2) per_1000, round(w/nullif(aeh,0)) every_nth from r where w>=100000 order by per_1000 desc;
select count(*) channels_100k from r where w>=100000;
