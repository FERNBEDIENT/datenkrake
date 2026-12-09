import duckdb, json, pandas as pd, re, collections
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d = con.execute("select a.video_id, v.channel_id, a.data from analysis_llm_video a join videos v on v.id=a.video_id").df()
rows=[]; ex=[]
for vid, ch, js in zip(d.video_id, d.channel_id, d.data):
    j = json.loads(js); sp = ((j.get('description') or {}).get('sponsors')) or []
    for s in sp:
        name = s if isinstance(s,str) else (s.get('name') or s.get('brand') or '')
        if len(ex)<8: ex.append(s)
        rows.append(dict(v=vid, ch=ch, raw=name))
r = pd.DataFrame(rows); print(ex)
def norm(x): 
    x = re.sub(r'[^\w ]','',str(x)).strip().lower(); return x.split()[0] if x else ''
for label, f in [('first word', norm), ('full name', lambda x: re.sub(r'\s+',' ',str(x).strip().lower()))]:
    r['b'] = r.raw.map(f); r2 = r[(r.b!='') & (r.b!='amazon')]
    g = r2.groupby('b').agg(ch=('ch','nunique'), vids=('v','nunique'))
    print(label, 'brands', len(g), 'single-channel', (g.ch==1).sum(), round((g.ch==1).mean()*100,1), 'videos', r2.v.nunique(), 'channels', r2.ch.nunique())
    print(g.sort_values('ch', ascending=False).head(6))
