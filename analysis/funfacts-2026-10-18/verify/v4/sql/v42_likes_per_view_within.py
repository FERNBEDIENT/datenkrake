# O172: own within-channel test, likes per view at 72 h vs a few features (long-form, first poll <= 3 h, likes not NULL)
import duckdb, numpy as np, pandas as pd, sys
from scipy import stats
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True); con.execute("SET TimeZone='UTC'")
d = con.execute("""
with v as (select v.id, v.channel_id, v.published_at p, v.duration_s, v.title, hour(timezone('Europe/Berlin', v.published_at::TIMESTAMPTZ)) hr from videos v
  where not v.is_short and v.published_at between '2026-06-08' and '2026-10-15' and not (v.was_livestream and coalesce(v.duration_s,0)>3600)
  and not (v.published_at between '2026-08-04' and '2026-08-16')),
s as (select v.id, min(vs.observed_at) first_obs, arg_min(vs.views, abs(epoch(vs.observed_at - (v.p + interval 72 hour)))) v72, arg_min(vs.likes, abs(epoch(vs.observed_at - (v.p + interval 72 hour)))) l72,
  min(abs(epoch(vs.observed_at - (v.p + interval 72 hour))))/3600 off_h
  from v join video_stats vs on vs.video_id=v.id and vs.observed_at <= v.p + interval 96 hour and vs.likes is not null and vs.views>0 group by 1)
select v.*, s.v72, s.l72, s.off_h, (tf.data->>'$.textWords')::INT tw, (tf.data->>'$.faces')::INT faces, (tf.data->>'$.brightness')::DOUBLE br
from v join s using (id) left join thumbnail_features tf on tf.video_id=v.id where s.off_h <= 6 and s.first_obs <= v.p + interval 3 hour""").df()
d["lpv"] = d.l72 / d.v72; d["side"] = np.where(d.p >= pd.Timestamp("2026-08-24"), "post", "pre")
d["title_len"] = d.title.str.len(); d["face"] = (d.faces > 0).astype(float)
d["out"] = d.groupby(["channel_id", "side"]).lpv.rank(pct=True)
n = d.groupby("channel_id").size(); d = d[d.channel_id.isin(n[n >= 20].index)]
print("videos", len(d), "channels", d.channel_id.nunique())
for f in ["duration_s", "hr", "title_len", "tw", "face", "br", "v72"]:
    rs = []
    for ch, g in d.groupby("channel_id"):
        g = g[[f, "out"]].dropna()
        if len(g) >= 15 and g[f].nunique() >= 2: rs.append(stats.spearmanr(g[f], g.out)[0])
    rs = np.array(rs)
    # pooled within-channel: rank feature within channel, correlate with outcome percentile
    x = d.groupby("channel_id")[f].rank(pct=True); m = x.notna()
    r, p = stats.spearmanr(x[m], d.out[m])
    print(f"{f:11s} channels {len(rs):2d}  + {int((rs>0).sum()):2d}  - {int((rs<0).sum()):2d}  median rho {np.nanmedian(rs):+.3f}  pooled-within rho {r:+.3f} p {p:.3f}")
