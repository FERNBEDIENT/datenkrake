import duckdb, json, pandas as pd, re
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d = con.execute("select p.id, c.title ch, p.votes_text, p.published_text, p.data from channel_posts p join channels c on c.id=p.channel_id").df()
rows=[]
for _, r in d.iterrows():
    j = json.loads(r.data)
    if not j.get('poll'): continue
    vt = r.votes_text or j.get('votesText') or (j['poll'].get('totalVotes') if isinstance(j['poll'], dict) else None)
    rows.append(dict(id=r.id, ch=r.ch, vt=vt, pt=r.published_text, text=(j.get('text') or '')[:90], poll=str(j['poll'])[:200]))
p = pd.DataFrame(rows); print(len(p), 'polls'); print(p.vt.head(10).tolist())
def num(s):
    if s is None: return None
    s = str(s); m = re.search(r'([\d.,]+)\s*(Tsd|K|Mio)?', s)
    if not m: return None
    x = float(m.group(1).replace('.','').replace(',','.')) ; u=m.group(2)
    return x*1000 if u in ('Tsd','K') else x*1e6 if u=='Mio' else x
p['v']=p.vt.map(num); print(p.sort_values('v', ascending=False).head(5)[['ch','vt','v','pt','text']].to_string())
print(p.poll.iloc[0])
def tv(s):
    j = json.loads(s); t = (j.get('poll') or {}).get('totalVotesText') if isinstance(j.get('poll'), dict) else None
    if not t: return None
    t = t.replace('\xa0',' '); m = re.search(r'([\d.,]+)\s*(Tsd|K|Mio)?', t); x=float(m.group(1).replace('.','').replace(',','.'))
    return x*1000 if m.group(2) in ('Tsd','K') else x
d['tv'] = d.data.map(tv); q = d.dropna(subset=['tv']).sort_values('tv', ascending=False)
q['text']=q.data.map(lambda s: (json.loads(s).get('text') or '')[:80])
print(len(q)); print(q.head(6)[['ch','tv','published_text','text']].to_string())
print(q.groupby('ch').size().sort_values().tail(3))
