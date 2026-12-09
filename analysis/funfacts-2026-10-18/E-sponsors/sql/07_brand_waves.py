# Same sponsor brand on many channels within a short window (LLM subset, description.sponsors).
# Brand = first word of the entry before " (", lowercased. Amazon (affiliate store) excluded.
import duckdb, json, re, pandas as pd
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df = con.execute("""select a.video_id, c.title ch, v.title, v.published_at, (a.data->'$.description.sponsors')::varchar s
  from analysis_llm_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id""").df()
def norm(x):
    b = re.split(r'\s+\(|\s+[–-]\s+|:\s|,\s', x.strip())[0].strip().lower()
    return b.split()[0] if b else b
rows = [(r.video_id, r.ch, r.title, r.published_at, norm(x)) for r in df.itertuples() if isinstance(r.s, str) for x in json.loads(r.s)]
s = pd.DataFrame(rows, columns=['video_id', 'ch', 'title', 'pub', 'brand']).drop_duplicates(['video_id', 'brand'])
s = s[s.brand != 'amazon']
best = []
for b, t in s.groupby('brand'):
    t = t.sort_values('pub')
    for p in t.pub:
        w = t[(t.pub >= p) & (t.pub < p + pd.Timedelta(days=7))]
        best.append((b, p, w.pub.max(), w.ch.nunique(), w))
bb = sorted(best, key=lambda x: -x[3])
seen = set()
for b, p, last, n, w in bb:
    if b in seen: continue
    seen.add(b)
    print(b, "channels in 7 days:", n, "from", p, "to", last)
    if len(seen) == 1:
        print(w.drop_duplicates('ch')[['video_id', 'ch', 'pub', 'title']].to_string())
    if len(seen) >= 5: break
