# Dead end: channel pairs uploading long-form videos on the same Berlin day more than chance (weekday-stratified Poisson).
# Usage: .venv-analysis/Scripts/python.exe <this file>  (reads the DuckDB file read-only)
import sys; sys.stdout.reconfigure(encoding="utf-8")
import pandas as pd, numpy as np, itertools
from scipy.stats import poisson
pd.set_option('display.width',250); pd.set_option('display.max_rows',400)
import duckdb
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb",read_only=True)
df=con.execute("select v.id, c.title ch, v.published_at utc, v.is_short from videos v join channels c on c.id=v.channel_id").df()
df['loc']=pd.to_datetime(df.utc).dt.tz_localize('UTC').dt.tz_convert('Europe/Berlin').dt.tz_localize(None)
df["d"]=df["loc"].dt.normalize()
L=df[(~df.is_short)&(df.d>='2023-01-01')]
days=pd.date_range('2023-01-01','2026-10-18')
M={ch:set(g.d) for ch,g in L.groupby('ch') if g.d.nunique()>=40}
span={ch:(min(s),max(s)) for ch,s in M.items()}
res=[]
for a,b in itertools.combinations(M,2):
    lo=max(span[a][0],span[b][0]); hi=min(span[a][1],span[b][1])
    if hi<=lo: continue
    D=(hi-lo).days+1
    if D<180: continue
    A={d for d in M[a] if lo<=d<=hi}; B={d for d in M[b] if lo<=d<=hi}
    O=len(A&B)
    # weekday-stratified expectation
    E=0
    for wd in range(7):
        Dw=sum(1 for d in pd.date_range(lo,hi) if d.dayofweek==wd)
        na=sum(1 for d in A if d.dayofweek==wd); nb=sum(1 for d in B if d.dayofweek==wd)
        E+=na*nb/Dw if Dw else 0
    res.append(dict(a=a,b=b,D=D,na=len(A),nb=len(B),O=O,E=E,lift=O/E if E else np.nan,p=poisson.sf(O-1,E)))
r=pd.DataFrame(res); r['padj']=np.minimum(r.p*len(r),1)
print(len(r)); print(r.sort_values('lift',ascending=False).head(15).round(4).to_string())
print(r[r.O>=20].sort_values('p').head(15).round(6).to_string())

