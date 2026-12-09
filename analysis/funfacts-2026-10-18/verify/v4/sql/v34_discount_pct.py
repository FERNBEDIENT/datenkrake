# E140: most common discount percentage. (1) LLM code field, (2) raw current descriptions near "code/rabatt/gutschein", (3) spoken "<n> % Rabatt"
import duckdb, json, re, sys, collections
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
pat = re.compile(r'(\d{1,2}(?:[.,]\d+)?)\s*(?:%|prozent)', re.I)
c1 = collections.Counter(); n1 = 0; ch1 = collections.defaultdict(set)
for vid, ch, codes in con.execute("select a.video_id, v.channel_id, (a.data->'$.description.affiliateOrDiscountCodes')::varchar from analysis_llm_video a join videos v on v.id=a.video_id").fetchall():
    if not codes: continue
    s = {float(m.group(1).replace(',', '.')) for x in json.loads(codes) for m in pat.finditer(str(x))}
    if s: n1 += 1
    for p in s: c1[p] += 1; ch1[p].add(ch)
print("LLM code field: videos with a %", n1, c1.most_common(5), "channels with 10 %:", len(ch1[10.0]))
c2 = collections.Counter(); n2 = 0
near = re.compile(r'(code|rabatt|gutschein|spar)', re.I)
for vid, d in con.execute("select video_id, arg_max(description, last_seen_at) from video_descriptions group by 1").fetchall():
    s = set()
    for line in (d or "").splitlines():
        if near.search(line):
            s |= {float(m.group(1).replace(',', '.')) for m in pat.finditer(line)}
    if s: n2 += 1
    for p in s: c2[p] += 1
print("raw descriptions, % on a line with code/rabatt/gutschein/spar: videos", n2, c2.most_common(6))
sp = con.execute(r"""with h as (select video_id, lower(text||' '||coalesce(lead(text) over (partition by video_id order by idx),'')) tx from transcript_segments)
select regexp_extract(tx, '(\d{1,2}) ?(%|prozent) rabatt', 1) p, count(distinct video_id) n from h where regexp_matches(tx, '(\d{1,2}) ?(%|prozent) rabatt') group by 1 order by 2 desc limit 5""").fetchall()
print("spoken:", sp)
