# H096: within-channel Spearman of duration vs views, long-form 2023-01-01..2026-03-31, views = max in 2026-06-15..06-22
import duckdb, numpy as np, pandas as pd, sys
from scipy import stats
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d = con.execute("""select v.id, c.title ch, v.duration_s dur, v.was_livestream wl, epoch(timestamp '2026-06-18' - v.published_at)/86400 age, max(vs.views) as views
 from videos v join channels c on c.id=v.channel_id join video_stats vs on vs.video_id=v.id
 where not v.is_short and v.duration_s is not null and v.published_at between '2023-01-01' and '2026-03-31'
   and vs.observed_at between '2026-06-15' and '2026-06-23' and vs.views>0 group by all""").df()
def run(df, label):
    rows = []
    for ch, g in df.groupby("ch"):
        if len(g) < 20: continue
        rho, p = stats.spearmanr(g.dur, g.views)
        # partial Spearman for age: rank-residual correlation
        r = g[["dur", "views", "age"]].rank()
        rx = r.dur - np.polyval(np.polyfit(r.age, r.dur, 1), r.age); ry = r.views - np.polyval(np.polyfit(r.age, r.views, 1), r.age)
        rows.append(dict(ch=ch, n=len(g), rho=rho, p=p, prho=np.corrcoef(rx, ry)[0, 1]))
    t = pd.DataFrame(rows)
    print(label, "videos", int(t.n.sum()), "channels", len(t), "rho>0", (t.rho > 0).sum(), "sig+", ((t.rho > 0) & (t.p < .05)).sum(), "sig-", ((t.rho < 0) & (t.p < .05)).sum(),
          "median rho", round(t.rho.median(), 3), "median partial", round(t.prho.median(), 3), "partial>0", (t.prho > 0).sum())
    return t
t = run(d, "all incl. premieres/streams")
run(d[~(d.wl & (d.dur > 3600))], "without streams > 1 h")
run(d[d.dur <= 3600], "duration <= 60 min")
print(t.sort_values("rho").head(6).round(3).to_string())
