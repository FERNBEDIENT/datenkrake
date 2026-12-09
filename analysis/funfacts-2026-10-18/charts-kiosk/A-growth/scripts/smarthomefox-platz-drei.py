"""A020, kiosk edition. The original (simon42 from fifth to third) only worked through two hidden
channels; among the visible channels simon42 was second all along. The visible analogue:
SmartHomeFox climbed from fifth to third, passing SmarthomeAssistent and haus:automation.
Daily maxima of displayed subscribers from 2026-06-20."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/A-growth/scripts")
from _common import *
import matplotlib.dates as mdates
from matplotlib.ticker import FuncFormatter

c = db()
d = daily_subs(c)
d["tag"] = pd.to_datetime(d.tag)
d["rang"] = d.groupby("tag").subs.rank(ascending=False, method="min")
fox = d[d.title == "SmartHomeFox"]
print("rank first/last:", fox.rang.iloc[0], fox.rang.iloc[-1])
show = ["SmartHomeFox", "haus:automation", "SmarthomeAssistent"]
dd = d[d.title.isin(show)]
piv = dd.pivot(index="tag", columns="title", values="subs")
over = {}
for other in show[1:]:
    behind = piv.index[piv.SmartHomeFox <= piv[other]]
    over[other] = behind.max() + pd.Timedelta(days=1)
print(over)

f, ax = fig()
for t, col in (("haus:automation", COLORS["second"]), ("SmarthomeAssistent", COLORS["muted"]), ("SmartHomeFox", COLORS["accent"])):
    s = piv[t]
    ax.plot(s.index, s.values, color=col, lw=2.6 if t == "SmartHomeFox" else 2)
    ax.text(s.index[-1] + pd.Timedelta(days=1), s.values[-1] + (2500 if t == "SmartHomeFox" else (-2500 if t == "haus:automation" else 0)),
            short_channel(t), va="center", color=col, fontsize=13)
num_axis(ax.yaxis); ax.set_ylabel("Abonnenten")
ax.xaxis.set_major_locator(mdates.MonthLocator(bymonth=[7,8,9,10]))
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: de_date(mdates.num2date(x).replace(tzinfo=None))))
ax.set_xlim(piv.index[0], piv.index[-1] + pd.Timedelta(days=20))

def annotate(fig_):
    pos = {"SmarthomeAssistent": (pd.Timestamp("2026-08-05"), 97000), "haus:automation": (pd.Timestamp("2026-08-28"), 113000)}
    for other in ("SmarthomeAssistent", "haus:automation"):
        t = over[other]; y = piv.loc[t, "SmartHomeFox"]
        ax.annotate(f"{de_date(t)}: vorbei an {other}", (t, y), xytext=pos[other], textcoords="data",
                    fontsize=13, arrowprops=dict(color=COLORS["muted"], arrowstyle="->"))
    ax.annotate("20. Juni: Platz 5", (piv.index[0], piv.SmartHomeFox.iloc[0]), xytext=(15, 0),
                textcoords="offset points", fontsize=13, color=COLORS["accent"], va="center")

save(f, THEME, "smarthomefox-platz-drei", "SmartHomeFox auf Platz drei",
     "Angezeigte Abonnenten pro Tag (Tagesmaximum, von YouTube auf 3 Stellen gerundet), 20. Juni bis 18. Okt. 2026. "
     "SmartHomeFox war auf Platz fünf der im Kiosk gezeigten Kanäle und ist jetzt Dritter hinter Spiel und Zeug und simon42.",
     annotate=annotate, data=dd[["tag", "title", "subs", "rang"]].assign(tag=dd.tag.dt.date))
