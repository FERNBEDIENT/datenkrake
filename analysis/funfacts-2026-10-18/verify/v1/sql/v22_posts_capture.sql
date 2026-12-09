-- L117: when was each channel's post list last captured (a stale capture would hide recent posts)
select c.title, max(p.captured_at) last_cap, count(*) posts from channels c left join channel_posts p on p.channel_id=c.id group by 1 order by last_cap nulls first
