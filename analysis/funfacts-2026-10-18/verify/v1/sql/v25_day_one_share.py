# A129: share of 30-day views reached at 24 h, long-form, per channel; with the 24 Aug split
import duckdb, pandas as pd, numpy as np, sys
sys.stdout.reconfigure(encoding="utf-8")
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True); con.execute("SET memory_limit='3GB'")
s=con.execute("""select s.video_id, s.observed_at, s.views, v.published_at, c.title ch from video_stats s join videos v on v.id=s.video_id join channels c on c.id=v.channel_id
 where not v.is_short and not (v.was_livestream and coalesce(v.duration_s,0)>=3600) and v.published_at between '2026-06-08' and '2026-09-18' and s.views>0
 and (s.observed_at between v.published_at+interval 12 hour and v.published_at+interval 36 hour or s.observed_at between v.published_at+interval 28 day and v.published_at+interval 32 day) order by 1,2""").df()
s['rm']=s.groupby('video_id').views.cummax()
s=s[~((s.ch=='Tipps, Tests & News')&(s.views<0.9*s.rm))]
B0,B1=pd.Timestamp('2026-08-07'),pd.Timestamp('2026-08-15 14:00')
def at(g,t,maxgap):
    a=g[g.observed_at<=t].tail(1); b=g[g.observed_at>=t].head(1)
    if a.empty or b.empty: return np.nan
    ta,tb=a.observed_at.iloc[0],b.observed_at.iloc[0]
    if tb-ta>maxgap or (ta<B1 and tb>B0): return np.nan
    va,vb=a.views.iloc[0],b.views.iloc[0]
    return va if ta==tb else va+(vb-va)*((t-ta)/(tb-ta))
rows=[]
for vid,g in s.groupby('video_id'):
    p=g.published_at.iloc[0]
    v1=at(g,p+pd.Timedelta(hours=24),pd.Timedelta(hours=6)); v30=at(g,p+pd.Timedelta(days=30),pd.Timedelta(hours=24))
    if np.isnan(v1) or np.isnan(v30): continue
    rows.append((vid,g.ch.iloc[0],p,v1/v30))
d=pd.DataFrame(rows,columns=['id','ch','pub','share'])
d['win']=np.where(d.pub+pd.Timedelta(days=30)<pd.Timestamp('2026-08-24'),'pre',np.where(d.pub>=pd.Timestamp('2026-08-24'),'post','crosses'))
print('videos',len(d), d.win.value_counts().to_dict())
for ch in ['Marc testet...','Tipps, Tests & News','WeLoveTech']:
    x=d[d.ch==ch]; print(ch, len(x), round(x.share.median(),3), x.groupby('win').share.agg(['size','median']).round(3).to_dict())
a=d.groupby('ch').share.agg(['size','median']); a=a[a['size']>=10].sort_values('median'); print(a.head(3).round(3).to_string()); print(a.tail(3).round(3).to_string())
print('all median', round(d.share.median(),3), d.groupby('win').share.median().round(3).to_dict())
