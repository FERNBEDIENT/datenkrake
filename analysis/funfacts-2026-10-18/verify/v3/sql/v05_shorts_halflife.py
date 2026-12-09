# A019: hours to half of 30-day views, Shorts vs long, within channel. Own implementation.
import duckdb, numpy as np, pandas as pd, sys
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
con.execute("SET TimeZone='UTC'"); con.execute("SET memory_limit='3GB'")
d = con.execute("""
select s.video_id, c.title ch, v.is_short, v.published_at, epoch(s.observed_at - v.published_at)/3600.0 h, s.views
from video_stats s join videos v on v.id=s.video_id join channels c on c.id=v.channel_id
where v.published_at between '2026-06-08' and '2026-09-18 22:00' and s.observed_at <= v.published_at + interval 32 day
  and s.views > 0
order by s.video_id, s.observed_at""").df()
B0, B1 = pd.Timestamp("2026-08-07"), pd.Timestamp("2026-08-15 14:00")
SPLIT = pd.Timestamp("2026-08-24")
rows = []
for vid, g in d.groupby("video_id", sort=False):
    h = g.h.values; y = g.views.values.astype(float)
    # drop polls below 90 % of running max (stale replicas)
    rm = np.maximum.accumulate(y); k = y >= 0.9 * rm; h, y = h[k], y[k]
    y = np.maximum.accumulate(y)
    if len(h) < 3 or h.min() > 3: continue
    i = np.searchsorted(h, 720)
    if i == 0 or i >= len(h) or h[i] - h[i-1] > 24: continue
    y30 = y[i-1] + (y[i]-y[i-1])*(720-h[i-1])/(h[i]-h[i-1])
    j = np.argmax(y >= y30/2)
    if j == 0: half = h[0]
    else:
        if h[j]-h[j-1] > 6: continue
        half = h[j-1] + (h[j]-h[j-1])*(y30/2-y[j-1])/max(y[j]-y[j-1],1e-9)
    pub = g.published_at.iloc[0]
    side = "post" if pub >= SPLIT else ("pre" if pub <= SPLIT - pd.Timedelta(days=30) else "mixed")
    rows.append((vid, g.ch.iloc[0], g.is_short.iloc[0], side, half))
r = pd.DataFrame(rows, columns=["vid","ch","short","side","half"])
print("videos", len(r), r.short.sum())
def comp(sub, minn=8):
    t = sub.groupby(["ch","short"]).half.agg(["size","median"]).unstack()
    t = t[(t[("size",True)]>=minn)&(t[("size",False)]>=minn)]
    t["ratio"] = t[("median",False)]/t[("median",True)]
    return t
for lab, sub in [("all", r), ("pre", r[r.side=="pre"]), ("post", r[r.side=="post"])]:
    t = comp(sub)
    print("\n", lab, "channels", len(t), "shorts faster in", (t.ratio>1).sum(), "median ratio", round(t.ratio.median(),2))
    print(t.round(1).to_string())
for lab in ("pre","post"):
    t = comp(r[r.side==lab], 4)
    print("\n min4", lab, len(t), (t.ratio>1).sum(), round(t.ratio.median(),2)); print(t.round(1).to_string())
