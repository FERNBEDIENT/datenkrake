import duckdb, json, pandas as pd, collections
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
js = json.loads(con.execute("select data from analysis_network where scope='keywords'").fetchone()[0])
for k in ['n','minDocs','generatedAt','count']: print(k, js[k] if not isinstance(js[k], list) else (len(js[k]), js[k][:5]))
print({k: (type(v).__name__, len(v) if hasattr(v,'__len__') else v) for k,v in js.items()})
terms = js['terms']; es, et, ew = js['es'], js['et'], js['ew']
print('terms sample', terms[:5], 'ew sample', ew[:5])
e = pd.DataFrame(dict(s=es, t=et, w=ew)); e['a']=e.s.map(lambda i: terms[i]); e['b']=e.t.map(lambda i: terms[i])
print(len(e)); print(e.sort_values('w', ascending=False).head(10).to_string())
cl = js['cl']; cnt = collections.Counter(cl); print('communities', len(cnt)); small = sorted(cnt.items(), key=lambda x: x[1])[:5]
for c, n in small: print(c, n, [terms[i] for i,x in enumerate(cl) if x==c])
print('size/count sample', js['size'][:3], js['count'][:3])
