# Duration vs likes per view within channel, same snapshot as 05 (2026-06-15..22, before 24 Aug).
# Long-form, no livestreams, published 2023-01-01..2026-03-31, likes not null, views >= 100.
import duckdb, numpy as np, pandas as pd
from scipy.stats import spearmanr
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
con.execute("SET memory_limit='3GB'")
df = con.execute("""
with s as (select video_id, arg_max(views, observed_at) vw, arg_max(likes, observed_at) lk from video_stats
           where observed_at between '2026-06-15' and '2026-06-22 23:59:59' and views > 0 and likes is not null group by 1)
select c.title ch, v.duration_s d, s.lk*1.0/s.vw lpv
from videos v join channels c on c.id = v.channel_id join s on s.video_id = v.id
where not v.is_short and not v.was_livestream and s.vw >= 100
  and v.published_at between '2023-01-01' and '2026-03-31 23:59:59'
""").df()
rows = []
for ch, g in df.groupby("ch"):
    if len(g) < 30: continue
    rho, p = spearmanr(g.d, g.lpv)
    rows.append(dict(ch=ch, n=len(g), rho=rho, p=p))
out = pd.DataFrame(rows).sort_values("rho")
print(out.round(3).to_string())
print("channels:", len(out), "rho>0:", (out.rho > 0).sum(), "sig+:", ((out.rho>0)&(out.p<.05)).sum(), "sig-:", ((out.rho<0)&(out.p<.05)).sum(), "median:", round(out.rho.median(),3))
