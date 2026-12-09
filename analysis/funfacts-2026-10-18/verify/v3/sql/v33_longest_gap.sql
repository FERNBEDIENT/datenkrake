-- G147: longest gap between consecutive uploads per channel
create temp table g as select channel_id, id, title, published_at, lag(published_at) over (partition by channel_id order by published_at) prev, lag(title) over (partition by channel_id order by published_at) prevt from videos;
create temp table g2 as select *, (epoch(published_at)-epoch(prev))/86400.0 gap_days from g where prev is not null;
select c.title ch, round(gap_days,0) gd, prev, prevt, published_at, g2.title from g2 join channels c on c.id=g2.channel_id order by gap_days desc limit 6;
select count(*) n_before from videos where channel_id='UCe06G4hqXjUlYhB-rDmns4g' and published_at < '2021-01-01';
