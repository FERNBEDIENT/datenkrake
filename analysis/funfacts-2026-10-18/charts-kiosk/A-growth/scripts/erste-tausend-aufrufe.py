"""A065: minutes from publication to the first 1.000 views, long-form, visible channels with >= 8 clean
crossings. Published from 2026-06-08, no livestreams, first poll within 60 min, bracketing polls <= 30 min
apart, polls below 90 % of the running max dropped, uploads within 3 days of the blackout dropped.
Both sides of 24 Aug pooled; per-side medians in the CSV (Spiel und Zeug: same on both sides)."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/A-growth/scripts")
from _common import *
from matplotlib.ticker import FuncFormatter, FixedLocator

c = db()
d = series(c, "2026-06-08")
d = d[~d.was_livestream.fillna(False)]
rows = []
for vid, g in d.groupby("video_id", sort=False):
    pub = g.published_at.iloc[0]
    a = ((g.observed_at - pub).dt.total_seconds() / 60).values
    y = g.views.values.astype(float)
    m = clean(y) & (a >= 0); a, y = a[m], y[m]
    if len(a) == 0 or a.min() > 60 or y[0] >= 1000:
        continue
    if (pub < BL1) and (pub + pd.Timedelta(days=3) > BL0):
        continue
    rows.append(dict(video_id=vid, channel=g.channel.iloc[0], is_short=bool(g.is_short.iloc[0]),
                     post=pub >= SPLIT, t1000_min=time_to(a, y, 1000, 30)))
r = pd.DataFrame(rows)
ok = r[r.t1000_min.notna() & ~r.is_short]
t = ok.groupby("channel").t1000_min.agg(n="size", median_min="median")
for side, lab in ((False, "pre"), (True, "post")):
    s = ok[ok.post == side].groupby("channel").t1000_min.agg(["size", "median"])
    t[f"n_{lab}"] = s["size"]; t[f"median_min_{lab}"] = s["median"]
t = t[t.n >= 8].sort_values("median_min").reset_index()
print(t.round(1).to_string())
print(ok.sort_values("t1000_min").head(1))
fast, slow = t.iloc[0].channel, t.iloc[-1].channel
p = t.iloc[::-1]

def hm(minutes):
    m = int(round(minutes))
    return f"{m // 60}:{m % 60:02d} h"

f, ax = fig(12, 7)
cols = [COLORS["accent"] if ch == fast else (COLORS["second"] if ch == slow else COLORS["muted"]) for ch in p.channel]
ax.barh([short_channel(ch) for ch in p.channel], p.median_min, color=cols)
ax.set_xscale("log")
ax.xaxis.set_major_locator(FixedLocator([15, 30, 60, 120, 240, 480, 960]))
ax.xaxis.set_minor_locator(FixedLocator([]))
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: hm(x)))
ax.set_xlim(10, 2500)
ax.set_xlabel("Zeit vom Upload bis 1.000 Aufrufe (Median, log. Skala, h:mm)")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.set_axisbelow(True)

def annotate(fig_):
    for i, r_ in enumerate(p.itertuples()):
        if r_.channel in (fast, slow):
            ax.text(r_.median_min * 1.08, i, f"{hm(r_.median_min)} ({int(r_.n)} Videos)", va="center", fontsize=12)

save(f, THEME, "erste-tausend-aufrufe", "Die ersten 1.000 Aufrufe",
     "Lange Videos, hochgeladen 8. Juni bis 18. Okt. 2026: Zeit vom Upload bis zum 1.000. Aufruf, Median je Kanal "
     "(mindestens 8 Videos mit sauber erfasstem Zeitpunkt). Spiel und Zeug braucht vor und nach dem 24. Aug. gleich lang.",
     annotate=annotate, data=t)
