"""Shorts vs long-form decay inside the same channel: median half-life (hours to half of
30-day views), for channels with >= 8 Shorts and >= 8 long videos in the 01 sample.
Pre/post 24 Aug columns check the split."""
import importlib, pandas as pd
hl = importlib.import_module("01_half_life_by_channel")
r = hl.half_life_table()
t = r.groupby(["channel", "is_short"]).half_h.agg(["size", "median"]).unstack()
t.columns = [f"{a}_{'short' if b else 'long'}" for a, b in t.columns]
t = t[(t.size_short >= 8) & (t.size_long >= 8)].copy()
t["ratio_long_over_short"] = t.median_long / t.median_short
print(t.round(2).sort_values("ratio_long_over_short").to_string())
print("channels:", len(t), " shorts faster in:", (t.ratio_long_over_short > 1).sum())
print("median ratio:", round(t.ratio_long_over_short.median(), 2))
for side in ("pre", "post"):
    s = r[r.side == side].groupby(["channel", "is_short"]).half_h.agg(["size", "median"]).unstack()
    s = s[(s[("size", True)] >= 5) & (s[("size", False)] >= 5)]
    ratio = s[("median", False)] / s[("median", True)]
    print(side, "channels with >=5 each:", len(ratio), "shorts faster in", (ratio > 1).sum(), "median ratio", round(ratio.median(), 2))
