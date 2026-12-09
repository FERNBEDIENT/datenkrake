# Own 72 h view sample for O017, O061, O173. Long-form, published 2026-06-08..2026-10-15,
# views interpolated at published+72h between bracketing polls <= 12 h apart, not touching the
# 2026-08-07..08-15 blackout. Streams-tab videos >= 1 h dropped, shorter ones kept (premieres).
# Tipps, Tests & News cleaned (polls < 90 % of running max dropped). Zeros treated as missing.
import duckdb, pandas as pd, numpy as np, sys
sys.stdout.reconfigure(encoding="utf-8")
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True); con.execute("SET memory_limit='3GB'")
v=con.execute("""select v.id, v.channel_id, c.title channel, v.title, v.published_at, v.duration_s, v.was_livestream from videos v join channels c on c.id=v.channel_id
 where not v.is_short and v.published_at>='2026-06-08' and v.published_at<'2026-10-15' and not (v.was_livestream and coalesce(v.duration_s,0)>=3600)""").df()
s=con.execute("""select s.video_id, s.observed_at, s.views from video_stats s join videos v on v.id=s.video_id
 where not v.is_short and v.published_at>='2026-06-08' and s.observed_at between v.published_at + interval 48 hour and v.published_at + interval 96 hour and s.views>0""").df()
s=s.sort_values(['video_id','observed_at'])
s['runmax']=s.groupby('video_id').views.cummax()
ttn=set(v[v.channel=='Tipps, Tests & News'].id)
s=s[~(s.video_id.isin(ttn) & (s.views<0.9*s.runmax))]
B0,B1=pd.Timestamp('2026-08-07'),pd.Timestamp('2026-08-15 14:00')
rows=[]
pubmap=dict(zip(v.id,v.published_at))
for vid,g in s.groupby("video_id"):
    if vid not in pubmap: continue
    t=pubmap[vid]+pd.Timedelta(hours=72)
    a=g[g.observed_at<=t].tail(1); b=g[g.observed_at>=t].head(1)
    if a.empty or b.empty: continue
    ta,tb=a.observed_at.iloc[0],b.observed_at.iloc[0]
    if (tb-ta)>pd.Timedelta(hours=12): continue
    if ta<B1 and tb>B0: continue
    va,vb=a.views.iloc[0],b.views.iloc[0]
    x=va if tb==ta else va+(vb-va)*((t-ta)/(tb-ta))
    rows.append((vid,x))
d=pd.DataFrame(rows,columns=['id','views72']).merge(v,on='id')
d['side']=np.where(d.published_at>=pd.Timestamp('2026-08-24'),'post','pre')
lt=d.published_at.dt.tz_localize('UTC').dt.tz_convert('Europe/Berlin')
d['weekday']=lt.dt.weekday; d['hour_berlin']=lt.dt.hour
d['views_pct']=d.groupby(['channel_id','side']).views72.rank(pct=True)
d.to_csv('C:/Users/info/AppData/Local/Temp/claude/c--Users-info-Downloads-smart-home-dataminig/8ca2a908-3eaa-4ec0-b9a8-5197800d6274/scratchpad/v1/base72.csv',index=False)
print(len(d), d.channel.nunique()); print(d.groupby('channel').size().sort_values(ascending=False).to_string())
