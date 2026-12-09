# B023: long-form titles grew until 2021, then stopped. Channel-balanced mean title length per year
# (channels with >= 5 long-form videos that year), from 2015, the first year with four such kiosk
# channels; plus the within-channel (fixed-effect) change. Kiosk channels.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/B-titles/scripts")
from _b import *
import statsmodels.formula.api as smf

con = db()
for hidden in (True, False):
    v = videos(con, hidden); lf = v[~v.is_short & (v.year >= 2010)].copy(); lf["chars"] = lf.t.str.len()
    print("all 47" if hidden else "kiosk", lf.groupby("year").chars.mean().round(1).to_dict())
lf = lf[lf.year >= 2015]
b = balanced(lf, ["chars"]); print(b.round(1).to_string())
m = smf.ols("chars ~ C(year) + C(channel)", data=lf).fit()
fe = {y: round(m.params.get(f"C(year)[T.{y}]", 0.0), 1) for y in sorted(lf.year.unique())}
print("within channel vs 2015:", fe, "| 2021->2026:", round(fe[2026] - fe[2021], 1))
f, ax = fig()
ax.plot(b.index, b.chars, color=COLORS["accent"], lw=3, marker="o", ms=6)
ax.set_xlim(2014.6, 2026.6); ax.set_ylim(0, 80); year_axis(ax)
ax.set_xticks(range(2015, 2027))
ax.set_ylabel("Mittlere Titellänge in Zeichen")


def annotate(f_):
    ax.axvspan(2020.8, 2026.4, color=COLORS["grid"], alpha=0.6, lw=0)
    ax.text(2023.6, 20, "seit 2021 flach", color=COLORS["fg"], fontsize=15, ha="center")
    for y in (2015, 2021, 2026):
        ax.annotate(fmt_num(b.chars[y], 0), xy=(y, b.chars[y]), xytext=(0, 14), textcoords="offset points",
                    ha="center", color=COLORS["fg"], fontsize=15)


out = b.reset_index().rename(columns={"chars": "zeichen_kanalgemittelt"}).round(2)
out["zeichen_im_kanal_vs_2015"] = out.year.map(fe)
save(f, THEME, "titelwachstum-gestoppt", "Titel wurden länger, seit 2021 nicht mehr",
     "Mittlere Länge der Titel langer Videos in Zeichen je Jahr, 2015 bis 2026 (bis 18.10.), als Mittel über die Kanäle "
     "mit mindestens 5 langen Videos im Jahr. Aktuelle Titel noch vorhandener Videos.", annotate=annotate, data=out)
