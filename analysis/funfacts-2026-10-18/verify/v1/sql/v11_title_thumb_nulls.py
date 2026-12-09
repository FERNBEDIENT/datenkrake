# O017 and O173: within-channel feature vs 72 h view percentile, own sample (v_base72.py)
import pandas as pd, numpy as np, sys, duckdb, re
from scipy import stats
sys.stdout.reconfigure(encoding="utf-8")
d=pd.read_csv('C:/Users/info/AppData/Local/Temp/claude/c--Users-info-Downloads-smart-home-dataminig/8ca2a908-3eaa-4ec0-b9a8-5197800d6274/scratchpad/v1/base72.csv',parse_dates=['published_at'])
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
tf=con.execute("select video_id id, (data->>'$.brightness')::double brightness, (data->>'$.saturation')::double saturation, (data->>'$.faces')::int faces, (data->>'$.textWords')::int textwords from thumbnail_features").df()
d=d.merge(tf,on='id',how='left')
d['tlen']=d.title.str.len(); d['q']=d.title.str.contains(r'\?').astype(int); d['ex']=d.title.str.contains('!').astype(int); d['digit']=d.title.str.contains(r'\d').astype(int)
d['face']=(d.faces>0).astype(float).where(d.faces.notna())
def feat(f, min_n=20):
    pos=neg=0; zs=[]
    for ch,g in d.dropna(subset=[f]).groupby('channel'):
        if len(g)<min_n or g[f].nunique()<2: continue
        r=stats.spearmanr(g[f],g.views_pct)[0]
        if np.isnan(r): continue
        pos+=r>0; neg+=r<0
    # pooled within-channel: rank feature within channel x side, correlate with views_pct
    x=d.dropna(subset=[f]).copy(); x=x[x.groupby('channel').id.transform('size')>=min_n]
    x['fr']=x.groupby(['channel_id','side'])[f].rank(pct=True)
    rho,p=stats.spearmanr(x.fr,x.views_pct)
    print(f"{f:11s} +{pos} -{neg} pooled within rho {rho:+.3f} p {p:.2f} n {len(x)}")
for f in ['tlen','q','ex','digit','brightness','saturation','face','textwords']: feat(f)
# O173: days since previous long-form upload (any long-form incl streams), and uploads in next 72 h
allv=con.execute("select id, channel_id, published_at, is_short from videos").df()
lf=allv[~allv.is_short].sort_values('published_at')
lf['gap']=lf.groupby('channel_id').published_at.diff().dt.total_seconds()/86400
d=d.merge(lf[['id','gap']],on='id',how='left')
allv=allv.sort_values('published_at')
def nxt(row, shorts=None):
    g=allv[(allv.channel_id==row.channel_id)&(allv.published_at>row.published_at)&(allv.published_at<=row.published_at+pd.Timedelta(hours=72))]
    if shorts is not None: g=g[g.is_short==shorts]
    return len(g)
d['next72']=d.apply(nxt,axis=1); d['next72_sh']=d.apply(lambda r: nxt(r,True),axis=1)
for f in ['gap','next72','next72_sh']: feat(f)
print('median gap', d.gap.median())
