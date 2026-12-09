# Duration vs views within channel. Views = max views per video observed 2026-06-15..2026-06-22
# (the last week the cold tier was polled, before 24 Aug). Long-form, no livestreams,
# published 2023-01-01..2026-03-31 (at least ~11 weeks old at the snapshot).
# Per channel with >= 30 videos: Spearman rho(duration, views) and partial Spearman
# controlling for log(age at snapshot).
import duckdb, numpy as np, pandas as pd
from scipy.stats import spearmanr, rankdata
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
con.execute("SET memory_limit='3GB'")
df = con.execute("""
with s as (select video_id, max(views) mv, max(observed_at) mo from video_stats
           where observed_at between '2026-06-15' and '2026-06-22 23:59:59' and views > 0 group by 1)
select v.id, c.title ch, v.duration_s d, s.mv as "views",
       date_diff('hour', v.published_at, s.mo)/24.0 age_d
from videos v join channels c on c.id = v.channel_id join s on s.video_id = v.id
where not v.is_short and not v.was_livestream
  and v.published_at between '2023-01-01' and '2026-03-31 23:59:59'
""").df()
def partial(x, y, z):
    rx, ry, rz = rankdata(x), rankdata(y), rankdata(z)
    r = lambda a, b: np.corrcoef(a, b)[0, 1]
    rxy, rxz, ryz = r(rx, ry), r(rx, rz), r(ry, rz)
    return (rxy - rxz*ryz) / np.sqrt((1-rxz**2)*(1-ryz**2))
rows = []
for ch, g in df.groupby("ch"):
    if len(g) < 30: continue
    rho, p = spearmanr(g.d, g.views)
    rows.append(dict(ch=ch, n=len(g), rho=rho, p=p, prho=partial(g.d, g.views, np.log(g.age_d))))
out = pd.DataFrame(rows).sort_values("prho")
pd.set_option("display.width", 200)
print(out.round(3).to_string())
print("channels:", len(out), "videos:", int(out.n.sum()))
print("rho>0:", (out.rho > 0).sum(), " rho>0 & p<.05:", ((out.rho > 0) & (out.p < .05)).sum(),
      " rho<0 & p<.05:", ((out.rho < 0) & (out.p < .05)).sum())
print("partial>0:", (out.prho > 0).sum(), " median rho:", round(out.rho.median(), 3), " median partial:", round(out.prho.median(), 3))
