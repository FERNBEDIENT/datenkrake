"""Minutes from publication to the first 1 000 views.
Videos published from 2026-06-08 whose first poll came within 60 min of publication and
whose poll pair bracketing 1 000 views is <= 30 min apart (time interpolated linearly).
Polls below 90 % of the running maximum are dropped first. Videos that never reached
1 000 in the data are counted separately. Split at 24 Aug (published_at). Livestreams excluded; polls before
published_at dropped. Videos with publication within 3 days of the blackout dropped."""
import numpy as np, pandas as pd
from _common import *

c = con()
d = series(c, "2026-06-08")
live = set(c.execute("select id from videos where was_livestream").df().id)
d = d[~d.video_id.isin(live)]
rows = []
for vid, g in d.groupby("video_id", sort=False):
    pub = g.published_at.iloc[0]
    a = ((g.observed_at - pub).dt.total_seconds() / 60).values
    y = g.views.values.astype(float)
    m = clean(y) & (a >= 0); a, y = a[m], y[m]
    if len(a) == 0:
        continue
    if a.min() > 60 or y[0] >= 1000:
        continue
    bl = (pub < BL1) and (pub + pd.Timedelta(days=3) > BL0)
    rows.append(dict(video_id=vid, channel=g.channel.iloc[0], is_short=g.is_short.iloc[0],
                     published_at=pub, post=pub >= SPLIT, near_blackout=bl,
                     reached=y.max() >= 1000, t1000_min=time_to(a, y, 1000, 30)))
r = pd.DataFrame(rows)
r = r[~r.near_blackout]
pd.set_option("display.width", 250)
print("videos with early first poll:", len(r), " reached 1000:", r.reached.sum(),
      " with clean crossing:", r.t1000_min.notna().sum())
ok = r[r.t1000_min.notna()]
print(ok.groupby(["is_short", "post"]).t1000_min.agg(["size", "median"]).round(1))
t = ok[~ok.is_short].groupby("channel").t1000_min.agg(["size", "median"])
for side, lab in ((False, "pre"), (True, "post")):
    s = ok[(~ok.is_short) & (ok.post == side)].groupby("channel").t1000_min.agg(["size", "median"])
    t[f"n_{lab}"] = s["size"]; t[f"med_{lab}"] = s["median"]
t["share_reached_long"] = r[~r.is_short].groupby("channel").reached.mean()
print("\nLONG-FORM, minutes to 1 000 views, channels with >= 8 clean crossings")
print(t[t["size"] >= 8].sort_values("median").round(1).to_string())
print("\nFASTEST 10 (any)")
f = ok.sort_values("t1000_min").head(10).merge(videos(c)[["id", "title"]], left_on="video_id", right_on="id")
f["t1000_min"] = f.t1000_min.round(1)
print(f[["video_id", "channel", "is_short", "published_at", "t1000_min", "title"]].to_string())
