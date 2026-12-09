# B069: exclamation marks (and question marks) went from rare to about every third long-form title.
# Channel-balanced share per year (channels with >= 5 long-form videos), from 2015. Kiosk channels.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/B-titles/scripts")
from _b import *
import statsmodels.formula.api as smf

con = db()
for hidden in (True, False):
    v = videos(con, hidden); lf = v[~v.is_short & (v.year >= 2010)].copy()
    lf["ex"] = lf.t.str.contains("!", regex=False); lf["q"] = lf.t.str.contains("?", regex=False)
    print("all 47" if hidden else "kiosk", (100 * lf.groupby("year")[["ex", "q"]].mean()).round(1).to_dict())
d = lf.assign(y=lf.ex.astype(int), late=(lf.year >= 2024).astype(int)); d = d[(d.year >= 2024) | (d.year <= 2017)]
m = smf.ols("y ~ late + C(channel)", data=d).fit(); both = d.groupby("channel").late.nunique().eq(2)
pc = d[d.channel.isin(both[both].index)].groupby(["channel", "late"]).ex.mean().unstack()
print("within channel 2024-26 vs <=2017: +", round(100 * m.params["late"], 1), "pp; channels", int(both.sum()), "rose", int((pc[1] > pc[0]).sum()))
lf = lf[lf.year >= 2015]
b = balanced(lf, ["ex", "q"]); b[["ex", "q"]] *= 100; print(b.round(1).to_string())
f, ax = fig()
ax.plot(b.index, b.ex, color=COLORS["accent"], lw=3, marker="o", ms=6)
ax.plot(b.index, b.q, color=COLORS["second"], lw=2.5, marker="o", ms=5)
ax.text(2026.2, b.ex.iloc[-1] + 1, "Ausrufezeichen", color=COLORS["accent"], fontsize=15, va="center")
ax.text(2026.2, b.q.iloc[-1] - 1.5, "Fragezeichen", color=COLORS["second"], fontsize=15, va="center")
ax.set_xlim(2014.6, 2028.8); ax.set_ylim(0, 50); year_axis(ax); pct_axis(ax.yaxis)
ax.set_xticks(range(2015, 2027))
ax.set_ylabel("Anteil der Titel langer Videos")


def annotate(f_):
    for y in (2015, 2025):
        ax.annotate(fmt_pct(b.ex[y], 0), xy=(y, b.ex[y]), xytext=(0, 14), textcoords="offset points", ha="center", color=COLORS["fg"], fontsize=15)


out = b.reset_index().rename(columns={"ex": "ausrufezeichen_pct_kanalgemittelt", "q": "fragezeichen_pct_kanalgemittelt"}).round(2)
save(f, THEME, "ausrufezeichen", "Ausrufezeichen: von selten zu jedem dritten Titel",
     "Anteil der Titel langer Videos mit Ausrufe- bzw. Fragezeichen je Jahr, 2015 bis 2026 (bis 18.10.), als Mittel über "
     "die Kanäle mit mindestens 5 langen Videos im Jahr. Aktuelle Titel noch vorhandener Videos.", annotate=annotate, data=out)
