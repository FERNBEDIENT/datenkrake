# B069: share of long-form titles with "!" by year, and within-channel change for channels active <=2017 and >=2024
import duckdb, sys, pandas as pd
sys.stdout.reconfigure(encoding="utf-8")
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d=con.execute("select c.title ch, v.channel_id, year(v.published_at) y, v.title from videos v join channels c on c.id=v.channel_id where not v.is_short").df()
d['ex']=d.title.str.contains('!'); d['q']=d.title.str.contains(r'\?')
yr=d.groupby('y').agg(n=('ex','size'),ex=('ex','mean'),q=('q','mean')); print(yr[yr.index>=2008].round(3).to_string())
early=d[d.y<=2017].groupby('ch').size(); late=d[d.y>=2024].groupby('ch').size()
both=[c for c in early.index if early[c]>=10 and late.get(c,0)>=10]
print('channels with >=10 long titles both <=2017 and >=2024:', len(both))
rows=[(c, d[(d.ch==c)&(d.y<=2017)].ex.mean(), d[(d.ch==c)&(d.y>=2024)].ex.mean(), d[(d.ch==c)&(d.y<=2017)].shape[0]) for c in both]
r=pd.DataFrame(rows,columns=['ch','early','late','n_early']); r['diff']=r.late-r.early; print(r.round(3).to_string()); print('mean diff', round(r['diff'].mean()*100,1), 'rising', (r['diff']>0).sum(), 'of', len(r))
print('2010 titles by channel', d[d.y==2010].ch.value_counts().to_dict())
