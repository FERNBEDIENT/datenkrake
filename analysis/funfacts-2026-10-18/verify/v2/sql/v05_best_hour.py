import duckdb, numpy as np, pandas as pd, sys
H = int(sys.argv[1]) if len(sys.argv)>1 else 48
MAXGAP = float(sys.argv[2]) if len(sys.argv)>2 else 0.5   # hours
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True); con.execute("SET TimeZone='UTC'")
v = con.execute("""select id, channel_id, published_at, was_livestream, duration_s from videos where not is_short and published_at between '2026-06-08 12:00' and '2026-10-16'
 and not (published_at + interval 3 day > '2026-08-07' and published_at < '2026-08-15 14:00')""").df()
s = con.execute(f"""select s.video_id, epoch(s.observed_at - v.published_at)/3600.0 h, s.views from video_stats s join videos v on v.id=s.video_id
 where v.id in (select id from v) and s.observed_at <= v.published_at + interval {H+2} hour order by 1,2""".replace("select id from v","select unnest(?::varchar[])"), [list(v.id)]).df()
rows=[]
for vid, g in s.groupby('video_id'):
    g = g[g.views>0].copy()
    if len(g)<10: continue
    g['rm'] = g.views.cummax(); g = g[g.views >= 0.9*g.rm]
    h = g.h.values; x = g.views.values.astype(float)
    if h[0] > 0.25 or h[-1] < H: continue
    hh = h[h<=H+1]
    if np.max(np.diff(np.concatenate([[0],hh]))) > MAXGAP: continue
    x = np.maximum.accumulate(x)
    grid = np.arange(0, H+1)
    vi = np.interp(grid, h, x, left=0)   # assume 0 views at publish
    inc = np.diff(vi)
    rows.append(dict(video_id=vid, best=int(np.argmax(inc))+1, first_poll_h=h[0]))
r = pd.DataFrame(rows).merge(v, left_on='video_id', right_on='id')
r['post'] = r.published_at >= '2026-08-24'
print(f"H={H} maxgap={MAXGAP}")
print(r.groupby('post').best.describe())
print(r.groupby('post').apply(lambda d: pd.Series(dict(n=len(d), first=(d.best==1).mean(), med=d.best.median(), le3=(d.best<=3).mean()))))
print('channels', r.channel_id.nunique()); print(r.groupby('channel_id').best.agg(['count','median']).sort_values('count',ascending=False).head(10))
# per channel median of medians
print('median of channel medians', r.groupby('channel_id').best.median().median())
print(r.groupby(['was_livestream','post']).apply(lambda d: pd.Series(dict(n=len(d), first=(d.best==1).mean(), med=d.best.median()))))
