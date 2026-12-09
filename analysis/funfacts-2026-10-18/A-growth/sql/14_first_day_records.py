"""Records in the first days: most views at 24 h after publication, and fastest to 100 000
views. Videos published from 2026-06-08 (livestreams excluded), polls below 90 % of the
running max dropped, value at 24 h interpolated between polls <= 6 h apart; time to
100 000 interpolated between polls <= 3 h apart. Split at 24 Aug by published_at.
Videos whose first 48 h touch the blackout are dropped."""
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
    if len(a) < 2:
        continue
    rows.append(dict(video_id=vid, channel=g.channel.iloc[0], is_short=g.is_short.iloc[0],
                     published_at=pub, side="post" if pub >= SPLIT else "pre",
                     v24=value_at(a, y, 24, 6), t100k_h=time_to(a, y, 100000, 3)))
r = pd.DataFrame(rows)
v = videos(c).set_index("id"); r["title"] = r.video_id.map(v.title)
pd.set_option("display.width", 250); pd.set_option("display.max_colwidth", 60)
cols = ["video_id", "channel", "published_at", "v24", "t100k_h", "title"]
for sh in (False, True):
    for side in ("pre", "post"):
        sub = r[(r.is_short == sh) & (r.side == side)]
        print(f"\n{'Shorts' if sh else 'long'} {side}: most views at 24 h (n with value = {sub.v24.notna().sum()})")
        print(sub.sort_values("v24", ascending=False).head(3)[cols].round(1).to_string())
        print(f"{'Shorts' if sh else 'long'} {side}: fastest to 100 000 views")
        print(sub[sub.t100k_h.notna()].sort_values("t100k_h").head(3)[cols].round(1).to_string())
