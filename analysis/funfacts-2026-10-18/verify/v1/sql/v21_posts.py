# L057 poll votes vs likes, L117 posts vs uploads last 91 days
import duckdb, pandas as pd, json, re, sys, numpy as np
sys.stdout.reconfigure(encoding="utf-8")
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
p=con.execute("select p.id, c.title ch, p.channel_id, p.votes_text, p.published_text, p.data::varchar as js, p.captured_at from channel_posts p join channels c on c.id=p.channel_id").df()
def num(s):
    if not isinstance(s,str): return np.nan
    s=s.strip().lower().replace('\xa0',' ')
    m=re.search(r'([\d.,]+)\s*(mio|tsd|k)?',s)
    if not m: return np.nan
    x=m.group(1); mult={'mio':1e6,'tsd':1e3,'k':1e3}.get(m.group(2),1)
    if mult>1: x=float(x.replace('.','').replace(',','.'))
    else: x=float(x.replace('.','').replace(',',''))
    return x*mult
print(p[['votes_text']].drop_duplicates().head(8).to_string())
p["poll"]=p.js.map(lambda s: (json.loads(s).get('poll')))
p['tv']=p.poll.map(lambda q: q.get('totalVotesText') if isinstance(q,dict) else None)
print(p[p.tv.notna()].tv.head(8).tolist())
p['likes']=p.votes_text.map(num); p['votes']=p.tv.map(num)
pl=p[p.poll.map(lambda q:isinstance(q,dict))]
w=pl[pl.likes.notna()&(pl.likes>0)]
print('polls', len(pl), 'with likes', len(w), 'votes>likes', (w.votes>w.likes).sum(), 'median ratio', round((w.votes/w.likes).median(),1), 'sum', w.votes.sum(), w.likes.sum())
# within channel: median poll votes vs median likes of other posts
o=p[~p.poll.map(lambda q:isinstance(q,dict)) & p.likes.notna()]
rows=[]
for ch,g in pl.groupby('ch'):
    og=o[o.ch==ch]
    if g.votes.notna().sum()>=2 and len(og)>=2: rows.append((ch,g.votes.median()/og.likes.median()))
r=pd.DataFrame(rows,columns=['ch','x']); print('channels',len(r),'votes>likes',(r.x>1).sum(),'median x',round(r.x.median(),1))
# L117 posts in last 91 days from published_text
def age_days(t):
    if not isinstance(t,str): return np.nan
    t=t.lower(); m=re.search(r'vor (\d+|einem|einer|einen) (sekunde|minute|stunde|tag|woche|monat|jahr)',t)
    if not m: return np.nan
    n=1 if m.group(1) in ('einem','einer','einen') else int(m.group(1))
    return n*{'sekunde':0,'minute':0,'stunde':1/24,'tag':1,'woche':7,'monat':30.4,'jahr':365}[m.group(2)]
p['age']=p.published_text.map(age_days)
p['pub_est']=p.captured_at-pd.to_timedelta(p.age,unit='D')
print('unparsed published_text', p.age.isna().sum(), p[p.age.isna()].published_text.head(3).tolist())
rec=p[p.pub_est>=pd.Timestamp('2026-07-19 22:08')]
print('posts last 91d', len(rec), 'channels posting', rec.ch.nunique(), 'max per ch', rec.ch.value_counts().head(2).to_dict())
print('posts by "vor 3 Monaten" text (boundary):', p[p.published_text.str.contains('3 Monat',na=False)].shape[0])
print(con.execute("select count(*) n, count(*) filter (where not is_short) lf from videos where published_at>='2026-07-19 22:08'").df())
print('captured_at range', p.captured_at.min(), p.captured_at.max(), 'posts per channel max sort_index', con.execute("select max(sort_index) from channel_posts").fetchone())
