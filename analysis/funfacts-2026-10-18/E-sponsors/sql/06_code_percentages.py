# Discount percentages: from analysis_llm_video description.affiliateOrDiscountCodes (LLM subset)
# and spoken in transcripts ("<n> % Rabatt"). Counted once per video and percentage.
import duckdb, json, re, pandas as pd
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df = con.execute("""select a.video_id, c.title ch, (a.data->'$.description.affiliateOrDiscountCodes')::varchar codes
  from analysis_llm_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id""").df()
pc = set()
for r in df.itertuples():
    if not isinstance(r.codes, str):
        continue
    for x in json.loads(r.codes):
        for m in re.finditer(r'(\d{1,3}(?:[.,]\d+)?)\s*(%|prozent)', x, re.I):
            pc.add((r.video_id, r.ch, float(m.group(1).replace(',', '.'))))
p = pd.DataFrame(sorted(pc), columns=['video_id', 'ch', 'pct'])
print("LLM videos:", len(df), "videos with a percentage in codes:", p.video_id.nunique())
print(p.groupby('pct').video_id.nunique().sort_values(ascending=False).head(8))
print("share of percentage-videos that include 10 %:", round((p[p.pct == 10].video_id.nunique()) / p.video_id.nunique(), 3))
print("channels using 10 %:", p[p.pct == 10].ch.nunique())
sp = con.execute(r"""
with h as (select t.video_id, lower(t.text||' '||coalesce(lead(t.text) over (partition by t.video_id order by t.idx),'')) tx
  from transcript_segments t where t.video_id in (select video_id from transcript_segments where regexp_matches(lower(text), 'prozent|%')))
select regexp_extract(tx, '(\d{1,3}) ?(%|prozent) rabatt',1)::int p, count(distinct video_id) videos
from h where regexp_matches(tx, '(\d{1,3}) ?(%|prozent) rabatt') group by 1 order by 2 desc limit 6""").df()
print("spoken '<n> % Rabatt' in transcripts:"); print(sp)
