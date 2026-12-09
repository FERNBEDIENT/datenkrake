# How many channels each sponsor brand appears on (LLM subset, description.sponsors).
# Brand = first word of the entry before " (", lowercased.
import duckdb, json, re, pandas as pd
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df = con.execute("""select a.video_id, c.title ch, (a.data->'$.description.sponsors')::varchar s
  from analysis_llm_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id""").df()
def norm(x):
    b = re.split(r'\s+\(|\s+[–-]\s+|:\s|,\s', x.strip())[0].strip().lower()
    return b.split()[0] if b else b
rows = [(r.video_id, r.ch, norm(x)) for r in df.itertuples() if isinstance(r.s, str) for x in json.loads(r.s)]
s = pd.DataFrame(rows, columns=['video_id', 'ch', 'brand']).drop_duplicates(['video_id', 'brand'])
s = s[s.brand != '']
g = s.groupby('brand').agg(videos=('video_id', 'nunique'), channels=('ch', 'nunique'))
print("LLM videos:", len(df), "with >=1 sponsor entry:", s.video_id.nunique(), "| channels in subset:", df.ch.nunique())
print("brands:", len(g), "on one channel only:", int((g.channels == 1).sum()), round((g.channels == 1).mean(), 3))
print(g.sort_values(['channels', 'videos'], ascending=False).head(8))
print(g.sort_values('videos', ascending=False).head(6))
