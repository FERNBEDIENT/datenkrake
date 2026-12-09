-- H148: total runtime with known duration
select count(*) n, round(sum(duration_s)/3600.0,1) hrs, round(sum(duration_s)/86400.0,1) dys, count(*) filter (where duration_s is null) no_dur,
  count(*) filter (where duration_s is null and is_short) no_dur_short, round(sum(duration_s) filter (where was_livestream and duration_s>3600)/3600.0,1) long_streams_h,
  round(max(duration_s)/3600.0,1) longest_h from videos where duration_s is not null or true;
select c.title, round(sum(duration_s)/3600.0,1) hrs, round(sum(duration_s)/86400.0,1) dys, round(100*sum(duration_s)/(select sum(duration_s) from videos),1) pct from videos v join channels c on c.id=v.channel_id group by 1 order by 2 desc limit 5;
