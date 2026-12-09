import duckdb, numpy as np, pandas as pd
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True); con.execute("SET TimeZone='UTC'")
v = con.execute("""select id, title, published_at, duration_s/60.0 m, was_livestream from videos where channel_id='UC1t9VFj-O6YUDPQxaVg-NkQ' and not is_short and published_at>='2026-05-25' and published_at < '2026-10-15 22:00'""").df()
s = con.execute("""select video_id, observed_at, views from video_stats where video_id in (select id from videos where channel_id='UC1t9VFj-O6YUDPQxaVg-NkQ' and not is_short and published_at>='2026-05-25') order by 1,2""").df()
out=[]
for _, r in v.iterrows():
    g = s[(s.video_id==r.id)&(s.views>0)]
    h = (g.observed_at - r.published_at).dt.total_seconds()/3600
    b = g[(h>=66)&(h<=78)]
    if len(b)==0: out.append(dict(id=r.id, v72=np.nan)); continue
    hb = (b.observed_at - r.published_at).dt.total_seconds()/3600
    # nearest poll to 72h, require within 6h
    i = (hb-72).abs().idxmin(); out.append(dict(id=r.id, v72=b.views[i], dh=hb[i]-72))
o = v.merge(pd.DataFrame(out), on='id')
bl = (o.published_at + pd.Timedelta(hours=72) > '2026-08-07') & (o.published_at < '2026-08-15 14:00')
o = o[~bl]
o['fmt'] = np.where(o.title.str.contains("c't 4004|c’t 4004", regex=True), '4004', 'regular')
o['post'] = o.published_at >= '2026-08-24'
print(o.groupby(['post','fmt']).agg(n=('v72','count'), n_all=('id','size'), med=('v72','median'), dur=('m','median')))
print(o[o.fmt=='4004'][['published_at','title','m','v72']].to_string())
print(o[(o.fmt=='regular')&(o.m>60)][['published_at','title','m','v72']])
