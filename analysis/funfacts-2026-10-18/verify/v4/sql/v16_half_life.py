# A064: hours until a long-form video has half of its 30-day views, per channel (own recompute)
import duckdb, numpy as np, pandas as pd, sys
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True); con.execute("SET TimeZone='UTC'")
d = con.execute("""select vs.video_id, c.title ch, v.published_at, vs.observed_at, vs.views from video_stats vs join videos v on v.id=vs.video_id join channels c on c.id=v.channel_id
 where not v.is_short and v.published_at between '2026-06-08' and '2026-09-18' and vs.observed_at <= v.published_at + interval 32 day and vs.views > 0 order by 1,4""").df()
BL0, BL1 = pd.Timestamp("2026-08-07"), pd.Timestamp("2026-08-15 14:00")
rows = []
for vid, g in d.groupby("video_id", sort=False):
    pub = g.published_at.iloc[0]
    h = ((g.observed_at - pub).dt.total_seconds() / 3600).values; y = g.views.values.astype(float)
    y = np.maximum.accumulate(y)  # views never fall; drops are stale replicas
    if h.min() > 3: continue
    # 30-day value: bracketing polls <= 24 h apart
    i = np.searchsorted(h, 720)
    if i == 0 or i >= len(h) or h[i] - h[i-1] > 24: continue
    y30 = np.interp(720, h, y)
    j = np.searchsorted(y, y30 / 2)
    if j == 0 or j >= len(h) or h[j] - h[j-1] > 6: continue
    half = np.interp(y30 / 2, y[j-1:j+1], h[j-1:j+1])
    side = "post" if pub >= pd.Timestamp("2026-08-24") else ("pre" if pub + pd.Timedelta(days=30) <= pd.Timestamp("2026-08-24") else "mixed")
    rows.append(dict(vid=vid, ch=g.ch.iloc[0], half=half, side=side, pub=pub))
r = pd.DataFrame(rows)
print("videos", len(r))
t = r.groupby("ch").half.agg(["size", "median"])
for s in ("pre", "post"):
    s2 = r[r.side == s].groupby("ch").half.agg(["size", "median"]); t[f"n_{s}"] = s2["size"]; t[f"h_{s}"] = s2["median"]
t = t[t["size"] >= 8].sort_values("median"); print(t.round(1).to_string()); print("channels", len(t))
