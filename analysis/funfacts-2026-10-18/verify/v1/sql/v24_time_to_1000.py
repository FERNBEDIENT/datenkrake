# A065: minutes to first 1,000 views per channel, long-form published 2026-06-08..10-18, clean crossing
# (last poll below 1,000 and first poll at/above 1,000 at most 60 min apart, first poll below 1,000 within 2 h of publish)
import duckdb, pandas as pd, numpy as np, sys
sys.stdout.reconfigure(encoding="utf-8")
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True); con.execute("SET memory_limit='3GB'")
s=con.execute("""select s.video_id, s.observed_at, s.views, v.published_at, c.title ch, v.title, v.was_livestream, v.duration_s from video_stats s join videos v on v.id=s.video_id join channels c on c.id=v.channel_id
 where not v.is_short and v.published_at>='2026-06-08' and s.observed_at<=v.published_at+interval 3 day and s.views>0 order by 1,2""").df()
B0,B1=pd.Timestamp('2026-08-07'),pd.Timestamp('2026-08-15 14:00')
rows=[]
for vid,g in s.groupby('video_id'):
    below=g[g.views<1000]; above=g[g.views>=1000]
    if below.empty or above.empty: continue
    a=below.iloc[-1]; b=above.iloc[0]
    if b.observed_at<a.observed_at: continue
    if (b.observed_at-a.observed_at)>pd.Timedelta(minutes=60): continue
    if (below.iloc[0].observed_at-g.published_at.iloc[0])>pd.Timedelta(hours=2): continue
    if a.observed_at<B1 and b.observed_at>B0: continue
    t=a.observed_at+(b.observed_at-a.observed_at)*((1000-a.views)/(b.views-a.views))
    rows.append((vid,g.ch.iloc[0],g.title.iloc[0],(t-g.published_at.iloc[0]).total_seconds()/60,g.published_at.iloc[0],g.was_livestream.iloc[0]))
d=pd.DataFrame(rows,columns=['id','ch','title','min','pub','ls'])
print('videos', len(d))
agg=d.groupby('ch')['min'].agg(['size','median']).sort_values('median'); print(agg.head(4).round(1).to_string()); print(agg.tail(3).round(1).to_string())
print(d.sort_values('min').head(3).to_string())
x=d[d.ch=='Spiel und Zeug']; print('SuZ pre/post', x[x.pub<'2026-08-24']['min'].median(), x[x.pub>='2026-08-24']['min'].median())
# pixeledi: also count videos never crossing in 3 days / not clean
# --- drop crossings before published_at (streams with a scheduled start)
p=d[d['min']>0]; print('positive', len(p)); print(p.sort_values('min').head(3)[['id','ch','title','min']].to_string())
print('pixeledi fastest/slowest', d[d.ch=='pixeledi Tech Hub']['min'].describe().round(0).to_dict())
