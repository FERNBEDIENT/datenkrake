"""Half-life of a video: hours until half of its 30-day views.
Videos published 2026-06-08 .. 2026-09-18 (so day 30 is inside the snapshot), first poll
within 3 h of publication, a poll pair <= 24 h apart around day 30, and the poll pair
bracketing the half point <= 6 h apart.
Sides of the 24 Aug view-count change: 'pre' = whole 30 days before 24 Aug
(published <= 2026-07-25), 'post' = published >= 2026-08-24. Mixed videos are dropped
from the per-side tables but kept in 'all'.
Also reports the share of 30-day views that arrive in the first 24 h."""
import sys, numpy as np, pandas as pd
from _common import *

def half_life_table():
    c = con()
    d = series(c, "2026-06-08")
    rows = []
    for vid, g in d.groupby("video_id", sort=False):
        pub = g.published_at.iloc[0]
        if pub > pd.Timestamp("2026-09-18 22:00"):
            continue
        a = ((g.observed_at - pub).dt.total_seconds() / 3600).values
        y = g.views.values.astype(float)
        m = clean(y); a, y = a[m], y[m]
        if a.min() > 3:
            continue
        y30 = value_at(a, y, 720, 24)
        if np.isnan(y30):
            continue
        h = time_to(a, y, y30 / 2, 6)
        if np.isnan(h):
            continue
        side = "post" if pub >= SPLIT else ("pre" if pub <= SPLIT - pd.Timedelta(days=30) else "mixed")
        rows.append(dict(video_id=vid, channel=g.channel.iloc[0], is_short=g.is_short.iloc[0],
                         published_at=pub, side=side, views30=y30, half_h=h,
                         share24=value_at(a, y, 24, 6) / y30))
    return pd.DataFrame(rows)


if __name__ == '__main__':
    r = half_life_table()

    pd.set_option("display.width", 250)
    print("videos:", len(r), "long:", (~r.is_short).sum(), "shorts:", r.is_short.sum())
    print(r.groupby(["is_short", "side"]).agg(n=("half_h", "size"), median_half_h=("half_h", "median"),
                                             median_share24=("share24", "median")).round(3))
    for short in (False, True):
        sub = r[r.is_short == short]
        t = sub.groupby("channel").agg(n=("half_h", "size"), median_half_h=("half_h", "median"),
                                       median_share24=("share24", "median"))
        for side in ("pre", "post"):
            s2 = sub[sub.side == side].groupby("channel").half_h.agg(["size", "median"])
            t[f"n_{side}"] = s2["size"]; t[f"half_{side}"] = s2["median"]
        t = t[t.n >= 8].sort_values("median_half_h")
        print("\nSHORTS" if short else "\nLONG-FORM", "(channels with >= 8 videos)")
        print(t.round(2).to_string())
