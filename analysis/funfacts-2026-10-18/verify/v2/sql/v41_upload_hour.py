import duckdb, numpy as np, pandas as pd, scipy.stats as st, statsmodels.formula.api as smf
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True); con.execute("SET TimeZone='UTC'")
v = con.execute("""select id, channel_id, published_at, hour(timezone('Europe/Berlin', published_at::timestamptz)) hb, dayofweek(timezone('Europe/Berlin', published_at::timestamptz)) dow, was_livestream
 from videos where not is_short and published_at between '2026-06-08' and '2026-10-15'
 and not (published_at + interval 78 hour > '2026-08-07' and published_at < '2026-08-15 14:00')""").df()
s = con.execute("""select s.video_id, epoch(s.observed_at - v.published_at)/3600 h, s.views from video_stats s join videos v on v.id=s.video_id
 where not v.is_short and v.published_at between '2026-06-08' and '2026-10-15' and s.observed_at between v.published_at + interval 66 hour and v.published_at + interval 78 hour and s.views>0""").df()
s['d']=(s.h-72).abs(); s = s.sort_values('d').groupby('video_id').head(1)
o = v.merge(s, left_on='id', right_on='video_id')
o = o[o.d<=3]
o['post'] = o.published_at >= '2026-08-24'
o['lv'] = np.log(o.views)
o['pct'] = o.groupby(['channel_id','post']).views.rank(pct=True)
chs = o.groupby('channel_id').filter(lambda g: len(g)>=15 and g.hb.nunique()>=3)
print('videos', len(chs), 'channels', chs.channel_id.nunique())
rh = chs.groupby('channel_id').apply(lambda g: st.spearmanr(g.hb, g.pct)[0])
print('neg', (rh<0).sum(), 'pos', (rh>0).sum(), 'median rho', rh.median())
m = smf.ols('pct ~ hb + C(dow) + C(channel_id)', chs).fit(cov_type='cluster', cov_kwds={'groups': pd.factorize(chs.channel_id)[0]})
print('FE slope per hour', m.params['hb'], 'p', m.pvalues['hb'])
print(chs.groupby(pd.cut(chs.hb,[0,11,15,24], right=True)).pct.agg(['mean','count']))
for side in [False, True]:
    g = chs[chs.post==side]; r = g.groupby('channel_id').filter(lambda x: len(x)>=8 and x.hb.nunique()>=2).groupby('channel_id').apply(lambda x: st.spearmanr(x.hb,x.pct)[0])
    print('post' if side else 'pre', 'neg', (r<0).sum(), 'pos', (r>0).sum())
