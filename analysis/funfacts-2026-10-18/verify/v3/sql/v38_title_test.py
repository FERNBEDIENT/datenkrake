# O171: title A/B test within 72 h vs views at 72 h, within-channel percentile ranks, split at 24 Aug
import duckdb, numpy as np, pandas as pd, sys
from scipy import stats
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
con.execute("SET TimeZone='UTC'")
v = con.execute("""
with vv as (select v.id, v.channel_id, v.published_at from videos v where not v.is_short and v.published_at between '2026-06-08' and '2026-10-15'
   and v.first_seen_at <= v.published_at + interval 3 hour
   and not (v.published_at + interval 72 hour > '2026-08-07' and v.published_at < '2026-08-15 14:00')),
tt as (select vv.id, count(*) filter (where t.first_seen_at <= vv.published_at + interval 72 hour) nt from vv join video_titles t on t.video_id=vv.id group by 1),
s72 as (select vv.id, max(s.views) filter (where s.observed_at <= vv.published_at + interval 72 hour) v72,
          min(s.observed_at) filter (where s.observed_at >= vv.published_at + interval 71 hour) after72
   from vv join video_stats s on s.video_id=vv.id where s.observed_at <= vv.published_at + interval 80 hour group by 1)
select vv.*, tt.nt, s72.v72, s72.after72 from vv join tt using(id) join s72 using(id) where s72.after72 is not null and s72.v72>0""").df()
v["test"] = v.nt >= 2
v["side"] = np.where(v.published_at >= pd.Timestamp("2026-08-24"), "post", "pre")
v["pct"] = v.groupby(["channel_id","side"]).v72.rank(pct=True)
print("videos", len(v), "tested", v.test.sum())
def per(sub):
    g = sub.groupby("channel_id")
    rows = []
    for ch, x in g:
        if x.test.sum() >= 3 and (~x.test).sum() >= 3:
            rows.append(x[x.test].pct.median() - x[~x.test].pct.median())
    r = np.array(rows); return len(r), (r<0).sum(), (r>0).sum(), np.median(r) if len(r) else None
for s in ["pre","post"]:
    print(s, per(v[v.side==s]))
print("all (rank within channel-side)", per(v))
print("pooled MWU on pct:", stats.mannwhitneyu(v[v.test].pct, v[~v.test].pct))
