# E035 / E139: replay score inside SponsorBlock segments relative to the 60 s around them
import duckdb, numpy as np, pandas as pd, sys
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
seg = con.execute("""select a.video_id, a.idx, a.category, a.start_ms s, a.end_ms::bigint e, c.title ch
 from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
 where source='sponsorblock' and a.video_id in (select video_id from heatmap_markers)""").df()
hm = con.execute("select video_id, idx, start_ms, marker_duration_ms md, score, duration_ms from heatmap_markers where video_id in (select video_id from ad_segments where source='sponsorblock')").df()
H = {k: g.sort_values("idx") for k, g in hm.groupby("video_id")}
rows = []
for r in seg.itertuples():
    g = H[r.video_id]; mid = g.start_ms + g.md/2
    inside = g[(mid >= r.s) & (mid < r.e)]
    around = g[((mid >= r.s-60000) & (mid < r.s)) | ((mid >= r.e) & (mid < r.e+60000))]
    if len(inside) == 0 or len(around) == 0 or around.score.mean() == 0: continue
    rows.append((r.video_id, r.ch, r.category, inside.score.mean()/around.score.mean(), (r.e-r.s)/1000, r.e/ g.duration_ms.iloc[0]))
d = pd.DataFrame(rows, columns=["vid","ch","cat","ratio","len_s","endpos"])
print(d.groupby("cat").agg(n=("ratio","size"), med=("ratio","median"), len=("len_s","median"), endpos=("endpos","median")).round(2))
pv = d.groupby(["vid","cat"]).ratio.mean().unstack()
p = pv.dropna(subset=["interaction","sponsor"])
print("paired", len(p), "interaction deeper", (p.interaction < p.sponsor).sum())
# control: interaction segments not in last 10 % of video
q = d[(d.cat=="interaction") & (d.endpos < 0.9)]
print("interaction not near end: n", len(q), "median", round(q.ratio.median(),2))
print(d[d.cat=="interaction"].ch.value_counts().head())
print(d[d.cat=="sponsor"].groupby("ch").ratio.agg(["size","median"]).round(2).sort_values("size", ascending=False).head(4))
# placebo: random 10 s windows at same relative position in other heatmap videos? simple: random windows of 10 s in same videos
rng = np.random.default_rng(1); pl = []
for vid, g in H.items():
    dur = g.duration_ms.iloc[0]; mid = g.start_ms + g.md/2
    for _ in range(3):
        s = rng.uniform(60000, dur-70000); e = s+10000
        ins = g[(mid>=s)&(mid<e)]; ar = g[((mid>=s-60000)&(mid<s))|((mid>=e)&(mid<e+60000))]
        if len(ins) and len(ar) and ar.score.mean()>0: pl.append(ins.score.mean()/ar.score.mean())
print("placebo 10s windows median ratio", round(np.median(pl),2), len(pl))
# E139 position control: sponsor reads by start-time band
seg2 = seg.set_index(["video_id"])
d2 = d[d.cat=="sponsor"].merge(seg[seg.category=="sponsor"].groupby("video_id").s.min().rename("s").reset_index(), left_on="vid", right_on="video_id")
d2["band"] = pd.cut(d2.s/1000, [0,120,300,600,99999])
print(d2[d2.ch.isin(["c't 3003","Spiel und Zeug"])].groupby(["ch","band"], observed=True).ratio.agg(["size","median"]).round(2))
print(d2[d2.ch.isin(["c't 3003","Spiel und Zeug"])].groupby("ch").len_s.median())
