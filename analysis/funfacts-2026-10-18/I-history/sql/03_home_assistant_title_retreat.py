# Home Assistant share of titles, per channel, 2024 vs 2025 vs 2026 (long-form and all).
# Channels with >= 10 videos in each of 2024 and 2026 and >= 25 % HA titles in 2024.
import sys, warnings; warnings.filterwarnings("ignore")
sys.path.insert(0, "analysis/funfacts-2026-10-18/I-history/sql")
from brands import *
df = flag(load())
for label, d in [("all", df), ("longform", df[~df.is_short])]:
    g = d.groupby(["ch", "yr"])
    n = g.size().unstack(); s = (g["Home Assistant"].mean().unstack() * 100)
    ok = (n[2024] >= 10) & (n[2026] >= 10) & (s[2024] >= 25)
    x = pd.DataFrame({"n24": n[2024][ok], "ha24": s[2024][ok], "ha25": s[2025][ok], "n26": n[2026][ok], "ha26": s[2026][ok]}).round(1)
    print("==", label, "channels:", ok.sum(), "lower in 2026:", (x.ha26 < x.ha24).sum(),
          "median 2024:", x.ha24.median(), "median 2026:", x.ha26.median())
    print(x.sort_values("ha24", ascending=False).to_string())
# pooled share by year, all videos and long-form
for label, d in [("all", df), ("longform", df[~df.is_short])]:
    print(label, (d.groupby("yr")["Home Assistant"].mean() * 100).round(1).loc[2019:].to_dict())
