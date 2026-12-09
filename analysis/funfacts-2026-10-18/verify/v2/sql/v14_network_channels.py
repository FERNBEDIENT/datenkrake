import duckdb, json, pandas as pd, numpy as np
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
js = json.loads(con.execute("select data from analysis_network where scope='channels'").fetchone()[0])
nodes = pd.DataFrame(js['nodes']); edges = pd.DataFrame(js['edges'])
print(len(nodes), len(edges), edges.columns.tolist(), nodes.columns.tolist())
t = dict(zip(nodes.id, nodes.title))
e2 = pd.concat([edges, edges.rename(columns={'source':'target','target':'source'})])
nn = e2.sort_values('jaccard', ascending=False).groupby('source').head(1)
nn['src']=nn.source.map(t); nn['nb']=nn.target.map(t)
print(nn.nb.value_counts().head(5))
pairs = set(zip(nn.source, nn.target)); print('mutual', sum((b,a) in pairs for a,b in pairs)//2)
print(nn[nn.nb=='Steuer dein Leben'][['src','jaccard','weight']])
nw = e2.sort_values('weight', ascending=False).groupby('source').head(1); print(nw.target.map(t).value_counts().head(4))
print(nodes[['title','commenters','subscribers','comments','videos']].sort_values('commenters').to_string())
# Steuer: second nearest margin
sdl = nodes[nodes.title=='Steuer dein Leben'].id.iloc[0]
for s in nn[nn.nb=='Steuer dein Leben'].source:
    g = e2[e2.source==s].sort_values('jaccard', ascending=False).head(2)
    print(t[s], [(t[x], round(j,4)) for x,j in zip(g.target,g.jaccard)])
