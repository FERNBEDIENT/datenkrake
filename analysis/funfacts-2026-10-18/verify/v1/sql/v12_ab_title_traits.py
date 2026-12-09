# B021: title A/B tests, does the winning version have a question mark / digit / exclamation more often
# Own definition: videos with >= 2 distinct titles in video_titles that came from rotation (both seen within
# the first 14 days); winner = current videos.title; decided = every loser last seen >= 3 days before export
# and the winner seen after the last loser. Pairs = winner x each loser.
import duckdb, pandas as pd, numpy as np, sys, re
from scipy import stats
sys.stdout.reconfigure(encoding="utf-8")
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
t=con.execute("""select vt.video_id, vt.title, vt.first_seen_at, vt.last_seen_at, vt.observation_n, v.title cur, v.published_at, c.title ch
 from video_titles vt join videos v on v.id=vt.video_id join channels c on c.id=v.channel_id""").df()
multi=t.groupby('video_id').filter(lambda g: len(g)>=2)
exp=pd.Timestamp('2026-10-18 22:08')
pairs=[]; tests=0; chs=set()
for vid,g in multi.groupby('video_id'):
    w=g[g.title==g.cur]
    if len(w)!=1: continue
    w=w.iloc[0]; L=g[g.title!=g.cur]
    if (L.last_seen_at > exp-pd.Timedelta(days=3)).any(): continue
    if w.last_seen_at <= L.last_seen_at.max(): continue
    # concurrent rotation: loser and winner overlap in time
    L=L[(L.first_seen_at<=w.last_seen_at)&(L.last_seen_at>=w.first_seen_at)]
    if L.empty: continue
    tests+=1; chs.add(w.ch)
    for _,l in L.iterrows(): pairs.append((vid,w.ch,w.title,l.title))
p=pd.DataFrame(pairs,columns=['vid','ch','win','lose']); print('tests',tests,'channels',len(chs),'pairs',len(p), 'published range', multi.published_at.min(), multi.published_at.max())
def trait(fn,name):
    a=p.win.map(fn); b=p.lose.map(fn); x=p[a!=b]; aw=a[a!=b]
    k=int(aw.sum()); n=len(x); print(f"{name}: with-trait wins {k} : {n-k} (pairs) p {stats.binomtest(k,n).pvalue:.2f}")
trait(lambda s:'?' in s,'question'); trait(lambda s:bool(re.search(r'\d',s)),'digit'); trait(lambda s:'!' in s,'exclam')
diff=p[p.win.str.len()!=p.lose.str.len()]; print('shorter wins', round((diff.win.str.len()<diff.lose.str.len()).mean()*100,1), 'of', len(diff))
print(p.ch.value_counts().head(5).to_dict())
# per-test (one vote per video) for question mark
q=p.assign(wq=p.win.str.contains(r'\?'), lq=p.lose.str.contains(r'\?'))
v=q[q.wq!=q.lq].groupby('vid').agg(wq=('wq','first')); print('question per video', int(v.wq.sum()),':',int((~v.wq).sum()))
