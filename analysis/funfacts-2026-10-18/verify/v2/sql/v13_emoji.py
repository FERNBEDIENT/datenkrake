import duckdb, json, pandas as pd
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d = con.execute("select c.title, a.data from analysis_comments_channel a join channels c on c.id=a.channel_id").df()
rows=[]; top={}
for t, js in zip(d.title, d.data):
    j = json.loads(js); em = j.get('topEmojis') or []
    if em: top[t]=em[0]
    for e in em: rows.append(dict(ch=t, emoji=e.get('emoji'), n=e.get('n'), tc=j.get('totalComments'), cr=j.get('creatorReplies')))
r = pd.DataFrame(rows)
print('channels with emoji lists', r.ch.nunique(), 'list len', r.groupby('ch').size().describe()[['min','max']].tolist())
print(pd.Series({k:v['emoji'] for k,v in top.items()}).value_counts().head(5))
print(r[r.ch=='simon42'].head(4))
b = r[r.emoji=='💙']; print('blue hearts', b.n.sum(), b.sort_values('n',ascending=False).head(4))
tot = r.groupby('ch').agg(em=('n','sum'), tc=('tc','first'), cr=('cr','first')); tot['per100']=100*tot.em/tot.tc
print(tot.sort_values('per100').iloc[[0,1,2,-3,-2,-1]])
print(json.loads(d[d.title=='simon42'].data.iloc[0]).get('creatorReplies'), json.loads(d[d.title=='simon42'].data.iloc[0]).get('totalComments'))
