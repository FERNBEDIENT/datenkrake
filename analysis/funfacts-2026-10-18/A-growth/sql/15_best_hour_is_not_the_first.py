"""Which hour after publication brings a video the most views?
Long-form and Shorts published from 2026-06-08 (no livestreams), first poll within 15 min of
publication and no poll gap above 75 min in the first 48 h, first 48 h clear of the blackout.
Views interpolated at whole hours 0..48, hourly gains, argmax = best hour (1 = first hour).
Split at 24 Aug by published_at."""
import numpy as np, pandas as pd
from _common import *

c = con()
d = series(c, "2026-06-08")
live = set(c.execute("select id from videos where was_livestream").df().id)
d = d[~d.video_id.isin(live)]
rows = []
for vid, g in d.groupby("video_id", sort=False):
    pub = g.published_at.iloc[0]
    if pub < BL1 and pub + pd.Timedelta(hours=48) > BL0:
        continue
    a = ((g.observed_at - pub).dt.total_seconds() / 3600).values
    y = g.views.values.astype(float)
    m = clean(y) & (a >= 0); a, y = a[m], y[m]
    if len(a) < 10 or a[0] > 0.25 or a[-1] < 48:
        continue
    w = a <= 49
    if np.diff(a[w]).max() > 1.25:
        continue
    yy = np.interp(np.arange(0, 49), a, y)
    yy[0] = 0.0  # views at publication are zero
    gain = np.diff(yy)
    rows.append(dict(video_id=vid, channel=g.channel.iloc[0], is_short=g.is_short.iloc[0],
                     side="post" if pub >= SPLIT else "pre", pub_hour_utc=pub.hour,
                     best_hour=int(gain.argmax()) + 1, first_hour_share=gain[0] / yy[48]))
r = pd.DataFrame(rows)
pd.set_option("display.width", 250); pd.set_option("display.max_columns", 20)
print("videos:", len(r))
print(r.groupby(["is_short", "side"]).agg(n=("best_hour", "size"), median_best_hour=("best_hour", "median"),
      share_best_is_first=("best_hour", lambda s: (s == 1).mean()),
      share_best_after_3h=("best_hour", lambda s: (s > 3).mean()),
      median_first_hour_share_of_48h=("first_hour_share", "median")).round(3))
lf = r[~r.is_short]
t = lf.groupby("channel").agg(n=("best_hour", "size"), median_best_hour=("best_hour", "median"),
                             share_first=("best_hour", lambda s: (s == 1).mean()))
print(t[t.n >= 8].sort_values("median_best_hour").round(2).to_string())
