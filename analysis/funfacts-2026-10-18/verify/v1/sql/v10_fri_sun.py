# O061: Friday-Sunday vs Monday-Thursday, within channel and side, own 72 h sample (v_base72.py)
import pandas as pd, numpy as np, sys, statsmodels.formula.api as smf
from scipy import stats
sys.stdout.reconfigure(encoding="utf-8")
d=pd.read_csv('C:/Users/info/AppData/Local/Temp/claude/c--Users-info-Downloads-smart-home-dataminig/8ca2a908-3eaa-4ec0-b9a8-5197800d6274/scratchpad/v1/base72.csv',parse_dates=['published_at'])
d['fs']=(d.weekday>=4).astype(int)
def test(b, min_n, label, rerank=False):
    if rerank: b=b.assign(views_pct=b.groupby(['channel_id','side']).views72.rank(pct=True))
    rows=[]
    for ch,g in b.groupby('channel'):
        if len(g)<min_n: continue
        k=g.fs.sum()
        if k>=3 and len(g)-k>=3:
            rows.append((ch,len(g),g[g.fs==1].views_pct.mean()-g[g.fs==0].views_pct.mean()))
    r=pd.DataFrame(rows,columns=['ch','n','diff'])
    pos=(r['diff']>0).sum(); neg=(r['diff']<0).sum()
    p=stats.binomtest(int(pos),int(pos+neg)).pvalue if pos+neg else np.nan
    print(f"{label}: channels {len(r)} for {pos} against {neg} median diff {r['diff'].median():+.3f} videos {r.n.sum()} sign p {p:.3f}")
    return r
r=test(d,20,'min20 all'); print(r.round(3).to_string(index=False))
test(d,12,'min12 all')
test(d[d.side=='pre'],12,'pre only min12'); test(d[d.side=='post'],12,'post only min12')
test(d[d.side=='pre'],20,'pre only min20'); test(d[d.side=='post'],20,'post only min20')
test(d[~d.was_livestream],12,'no streams-tab min12',rerank=True)
# FE OLS with channel x side, controls hour, log duration
x=d.dropna(subset=['duration_s']).assign(logdur=lambda z: np.log(z.duration_s), cs=lambda z: z.channel_id+z.side)
m=smf.ols('views_pct ~ fs + hour_berlin + logdur + C(cs)', x).fit(cov_type='cluster', cov_kwds={'groups': x.channel_id})
print('FE OLS fs', round(m.params.fs,3), 'p', round(m.pvalues.fs,4), 'n', int(m.nobs))
# log views with channel x side FE
m2=smf.ols('np.log(views72) ~ fs + hour_berlin + logdur + C(cs)', x).fit(cov_type='cluster', cov_kwds={'groups': x.channel_id})
print('FE OLS log views fs', round(m2.params.fs,3), 'p', round(m2.pvalues.fs,4))
for s in ['pre','post']:
    y=x[x.side==s]; m3=smf.ols('views_pct ~ fs + hour_berlin + logdur + C(cs)', y).fit(cov_type='cluster', cov_kwds={'groups': y.channel_id}); print(s,'FE fs',round(m3.params.fs,3),'p',round(m3.pvalues.fs,4),'n',int(m3.nobs))
print(d.groupby('weekday').views_pct.agg(['size','mean']).round(3).T)
