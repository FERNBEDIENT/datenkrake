"""A018: which hour after upload brings a long-form video the most new views? Visible channels,
published from 2026-06-08, premieres kept (Streams-tab entries under one hour count as normal uploads,
longer streams dropped), first poll within 15 min, no poll gap above 75 min in the first 48 h, first
48 h clear of the collector blackout. Split at 24 Aug by published_at; both sides shown."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/A-growth/scripts")
from _common import *

c = db()
d = series(c, "2026-06-08")
long_stream = d.was_livestream.fillna(False) & (d.duration_s.fillna(0) >= 3600)
d = d[~long_stream & ~d.is_short]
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
    if np.diff(a[a <= 49]).max() > 1.25:
        continue
    yy = np.interp(np.arange(0, 49), a, y); yy[0] = 0.0
    gain = np.diff(yy)
    rows.append(dict(video_id=vid, channel=g.channel.iloc[0], seite="ab 24. Aug." if pub >= SPLIT else "vor 24. Aug.",
                     staerkste_stunde=int(gain.argmax()) + 1))
r = pd.DataFrame(rows)
s = r.groupby("seite").staerkste_stunde.agg(n="size", median="median", erste=lambda x: (x == 1).sum())
print(s)

f, ax = fig()
bins = np.arange(0.5, 49.5, 1)
for side, col in (("vor 24. Aug.", COLORS["second"]), ("ab 24. Aug.", COLORS["accent"])):
    v = r[r.seite == side].staerkste_stunde
    h, _ = np.histogram(v, bins=bins)
    ax.step(np.arange(1, 49), 100 * h / len(v), where="mid", color=col, lw=2.2, label=f"{side} hochgeladen ({len(v)} Videos)")
ax.set_xlim(0.5, 48.5); ax.set_xticks([1, 6, 12, 18, 24, 30, 36, 42, 48])
ax.set_xlabel("Stunde nach dem Upload mit den meisten neuen Aufrufen")
ax.set_ylabel("Anteil der Videos")
from matplotlib.ticker import FuncFormatter
ax.yaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))
ax.legend(loc="center right")
from matplotlib.ticker import MultipleLocator
ax.yaxis.set_major_locator(MultipleLocator(5)); ax.set_ylim(0, 21)

def annotate(fig_):
    for side, col, dy in (("vor 24. Aug.", COLORS["second"], 0), ("ab 24. Aug.", COLORS["accent"], -1.6)):
        med = s.loc[side, "median"]
        ax.axvline(med, color=col, ls="--", lw=1)
    top = ax.get_ylim()[1]
    ax.text(s["median"].max() + 0.6, 13.2, f"Median: {fmt_num(s.loc['vor 24. Aug.', 'median'])}. Stunde (vorher),\n"
            f"{fmt_num(s.loc['ab 24. Aug.', 'median'])}. Stunde (seit 24. Aug.)", fontsize=13)
    ax.annotate(f"erste Stunde am stärksten: {int(s.loc['vor 24. Aug.', 'erste'])} von {int(s.loc['vor 24. Aug.', 'n'])} vorher,\n"
                f"{int(s.loc['ab 24. Aug.', 'erste'])} von {int(s.loc['ab 24. Aug.', 'n'])} seit 24. Aug.", (1, 100 * s.loc['vor 24. Aug.', 'erste'] / s.loc['vor 24. Aug.', 'n']),
                xytext=(13, 18.5), textcoords="data", fontsize=13, arrowprops=dict(color=COLORS["muted"], arrowstyle="->"))

save(f, THEME, "staerkste-stunde", "Die stärkste Stunde",
     "Für lange Videos mit lückenloser Abfrage ab dem Upload (Premieren eingeschlossen): in welcher Stunde nach dem Upload "
     "kamen die meisten neuen Aufrufe dazu? Anteil der Videos je Stunde, getrennt nach Upload vor und ab dem 24. Aug. 2026 "
     "(neue Zählweise). Uploads 8. Juni bis 16. Okt. 2026.", annotate=annotate, data=r)
