"""A064: median hours until a long-form video has half of its 30-day views, per visible channel with
>= 8 videos (published 2026-06-08 .. 2026-09-18, first poll within 3 h). Half-life is a ratio inside
one video, so videos from both sides of 24 Aug are pooled; the per-side medians are in the CSV."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/A-growth/scripts")
from _common import *
from matplotlib.ticker import FuncFormatter, FixedLocator

c = db()
r = half_life_table(c)
lf = r[~r.is_short]
t = lf.groupby("channel").half_h.agg(n="size", median_h="median")
for side in ("pre", "post"):
    s = lf[lf.side == side].groupby("channel").half_h.agg(["size", "median"])
    t[f"n_{side}"] = s["size"]; t[f"median_h_{side}"] = s["median"]
t = t[t.n >= 8].sort_values("median_h").reset_index()
print(t.round(1).to_string())
fast, slow = t.iloc[0].channel, t.iloc[-1].channel
p = t.iloc[::-1]
f, ax = fig(12, 8)
cols = [COLORS["accent"] if ch == fast else (COLORS["second"] if ch == slow else COLORS["muted"]) for ch in p.channel]
ax.barh([short_channel(ch) for ch in p.channel], p.median_h, color=cols)
ax.xaxis.set_major_locator(FixedLocator([0, 24, 48, 72, 96, 120]))
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: f"{int(x)} h" if x < 24 or x == 0 else f"{int(x // 24)} {'Tag' if x == 24 else 'Tage'}"))
ax.set_xlabel("Zeit bis zur Hälfte der Aufrufe aus den ersten 30 Tagen (Median)")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.set_axisbelow(True)
ax.tick_params(axis="y", labelsize=12)

def hm(h):
    m = int(round(h * 60))
    return f"{m // 60}:{m % 60:02d} h"

def annotate(fig_):
    for i, r_ in enumerate(p.itertuples()):
        if r_.channel in (fast, slow):
            ax.text(r_.median_h + 1.5, i, f"{hm(r_.median_h)} ({int(r_.n)} Videos)", va="center", fontsize=12)
    ax.set_xlim(0, 125)

save(f, THEME, "halbwertszeit-kanaele", "Wie schnell Videos durch sind",
     "Lange Videos, hochgeladen 8. Juni bis 18. Sept. 2026: Stunden bis zur Hälfte der Aufrufe aus den ersten 30 Tagen, "
     "Median je Kanal (mindestens 8 Videos). Videos vor und nach der neuen Zählweise vom 24. Aug. zusammengefasst, "
     "da die Halbwertszeit ein Verhältnis innerhalb eines Videos ist.", annotate=annotate, data=t)
