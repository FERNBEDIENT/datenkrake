"""A video overtaken by a later video of the same channel and format (Shorts vs Shorts,
long vs long). Both published 2026-06-08 or later and on the same side of 24 Aug.
At each poll of the later video B, the earlier video A's views are interpolated
(A's bracketing polls <= 24 h apart, neither spanning the blackout). Overtake = first poll
where B > A while A had at least 10 000 views. Ranked by A's head start / time B needed."""
import numpy as np, pandas as pd
from _common import *

c = con()
d = series(c, "2026-06-08")
live = set(c.execute("select id from videos where was_livestream").df().id)
d = d[~d.video_id.isin(live)]
S = {}
for vid, g in d.groupby("video_id", sort=False):
    t = g.observed_at.values.astype("datetime64[s]").astype(np.int64) / 3600.0
    y = g.views.values.astype(float)
    m = clean(y); S[vid] = (t[m], y[m])
meta = d.drop_duplicates("video_id").set_index("video_id")[["published_at", "channel", "is_short"]]
meta["side"] = np.where(meta.published_at >= SPLIT, "post", "pre")
b0 = BL0.value / 3.6e12; b1 = BL1.value / 3.6e12
out = []
for (ch, sh, side), grp in meta.groupby(["channel", "is_short", "side"]):
    grp = grp.sort_values("published_at")
    ids = list(grp.index)
    for i, A in enumerate(ids):
        ta, ya = S[A]
        for B in ids[i + 1:]:
            tb, yb = S[B]
            k = np.searchsorted(ta, tb)
            ok = (k > 0) & (k < len(ta))
            if not ok.any():
                continue
            kk = np.clip(k, 1, len(ta) - 1)
            lo, hi = ta[kk - 1], ta[kk]
            gap_ok = ok & (hi - lo <= 24) & ~((lo < b1) & (hi > b0))
            ya_i = np.interp(tb, ta, ya)
            hit = np.nonzero(gap_ok & (yb > ya_i) & (ya_i >= 10000))[0]
            if len(hit) == 0:
                continue
            j = hit[0]
            # require B's own previous poll to be close (no gap jump) and before overtaking B was behind
            if j == 0 or tb[j] - tb[j - 1] > 6 or not (yb[j - 1] <= np.interp(tb[j - 1], ta, ya)):
                continue
            pa, pb = grp.published_at[A], grp.published_at[B]
            out.append(dict(channel=ch, is_short=sh, side=side, A=A, B=B,
                            head_start_d=(pb - pa).total_seconds() / 86400,
                            hours_B_needed=tb[j] - pb.value / 3.6e12,
                            views_at_overtake=ya_i[j],
                            overtaken_at=pd.Timestamp(int(tb[j] * 3600), unit="s")))
r = pd.DataFrame(out)
r["ratio"] = r.head_start_d * 24 / r.hours_B_needed
v = videos(c).set_index("id")
r["title_A"] = r.A.map(v.title); r["title_B"] = r.B.map(v.title)
pd.set_option("display.width", 300); pd.set_option("display.max_colwidth", 50)
print("overtakes found:", len(r))
cols = ["channel", "is_short", "side", "A", "B", "head_start_d", "hours_B_needed", "views_at_overtake", "overtaken_at", "title_A", "title_B"]
print("\nLargest head start overtaken within 48 h, long-form:")
print(r[(~r.is_short) & (r.hours_B_needed <= 48)].sort_values("head_start_d", ascending=False).head(10)[cols].round(1).to_string())
print("\nLargest head start overtaken within 48 h, Shorts:")
print(r[(r.is_short) & (r.hours_B_needed <= 48)].sort_values("head_start_d", ascending=False).head(5)[cols].round(1).to_string())
print("\nBiggest A views overtaken within 24 h (long-form):")
print(r[(~r.is_short) & (r.hours_B_needed <= 24)].sort_values("views_at_overtake", ascending=False).head(5)[cols].round(1).to_string())

print("\nLater videos that overtook the most earlier same-channel videos (A >= 10 000 views) within 24 h:")
w = r[r.hours_B_needed <= 24].groupby(["channel", "B", "title_B", "is_short", "side"]).agg(
    n_overtaken=("A", "size"), max_A_views=("views_at_overtake", "max"), longest_head_start_d=("head_start_d", "max"))
print(w.sort_values("n_overtaken", ascending=False).head(8).round(1).to_string())
same = meta.reset_index()
same = same[(same.channel == "Spiel und Zeug") & (~same.is_short) & (same.side == "post")]
print("\nSpiel und Zeug long-form post-24-Aug videos and latest views:")
lv = c.execute("select video_id, views, observed_at from video_stats_latest").df().set_index("video_id")
same["latest_views"] = same.video_id.map(lv.views); same["title"] = same.video_id.map(v.title)
print(same.sort_values("latest_views", ascending=False)[["video_id", "published_at", "latest_views", "title"]].to_string())
