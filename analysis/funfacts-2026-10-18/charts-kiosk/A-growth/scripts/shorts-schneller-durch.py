"""A019: within the same channel, Shorts reach half of their 30-day views sooner than long videos.
Visible channels with >= 8 Shorts and >= 8 long videos in the half-life sample (same rules as
halbwertszeit-kanaele.py). Dumbbell per channel; log time axis."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/A-growth/scripts")
from _common import *
from matplotlib.ticker import FuncFormatter, FixedLocator

c = db()
r = half_life_table(c)
t = r.groupby(["channel", "is_short"]).half_h.agg(["size", "median"]).unstack()
t.columns = [f"{a}_{'shorts' if b else 'lang'}" for a, b in t.columns]
t = t[(t.size_shorts >= 8) & (t.size_lang >= 8)].copy()
t["faktor"] = t.median_lang / t.median_shorts
for side in ("pre", "post"):
    s = r[r.side == side].groupby(["channel", "is_short"]).half_h.median().unstack()
    t[f"faktor_{side}"] = s[False] / s[True]
t = t.sort_values("faktor").reset_index()
print(t.round(2).to_string()); print("median factor", t.faktor.median(), "shorts faster in", (t.faktor > 1).sum(), "of", len(t))
f, ax = fig(12, 6)
y = np.arange(len(t))
ax.hlines(y, t.median_shorts, t.median_lang, color=COLORS["muted"], lw=2)
ax.scatter(t.median_shorts, y, s=140, color=COLORS["accent"], zorder=3, label="Shorts")
ax.scatter(t.median_lang, y, s=140, color=COLORS["second"], zorder=3, label="lange Videos")
ax.set_yticks(y, [short_channel(ch) for ch in t.channel])
ax.set_xscale("log")
ax.xaxis.set_major_locator(FixedLocator([6, 12, 24, 48, 96]))
ax.xaxis.set_minor_locator(FixedLocator([]))
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: f"{int(x)} h"))
ax.set_xlim(5, 130); ax.set_ylim(-0.6, len(t) - 0.4)
ax.set_xlabel("Zeit bis zur Hälfte der Aufrufe aus den ersten 30 Tagen (Median, log. Skala)")
ax.grid(axis="x"); ax.grid(axis="y", visible=False)
ax.legend(loc="lower right")

def annotate(fig_):
    for i, r_ in t.iterrows():
        ax.text(r_.median_lang * 1.08, i, f"{fmt_num(r_.faktor, 1)}-mal so lang", va="center", fontsize=12)

save(f, THEME, "shorts-schneller-durch", "Shorts sind schneller durch",
     "Median der Stunden bis zur Hälfte der Aufrufe aus den ersten 30 Tagen, Shorts gegen lange Videos desselben Kanals. "
     "Kanäle mit mindestens 8 Shorts und 8 langen Videos, hochgeladen 8. Juni bis 18. Sept. 2026.", annotate=annotate, data=t)
