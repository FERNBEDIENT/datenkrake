"""O061: per channel, mean views percentile at 72 h of Friday-to-Sunday uploads (Berlin)
minus Monday-to-Thursday uploads of the same channel. Kiosk sample, 8 channels.
Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/O-what-works/scripts")
from o_sample import sample
from chartstyle import fig, save, COLORS, fmt_num, short_channel
import numpy as np, pandas as pd, statsmodels.formula.api as smf
from matplotlib.ticker import FuncFormatter

b = sample(); b["fri_sun"] = (b.weekday >= 4).astype(int)
rows = []
for ch, g in b.groupby("channel"):
    k = int(g.fri_sun.sum())
    if k >= 3 and len(g) - k >= 3:
        rows.append(dict(channel=short_channel(ch), n=len(g), n_fri_sun=k,
                         diff_points=100 * (g[g.fri_sun == 1].views_pct.mean() - g[g.fri_sun == 0].views_pct.mean())))
r = pd.DataFrame(rows).sort_values("diff_points")
b["cs"] = b.channel_id + b.side
d = b.dropna(subset=["duration_s"]).assign(logdur=lambda x: np.log(x.duration_s))
m = smf.ols("views_pct ~ fri_sun + hour_berlin + logdur + C(cs)", d).fit(cov_type="cluster", cov_kwds={"groups": d.channel_id})
med = r.diff_points.median()
print(r.round(1).to_string(index=False)); print("median", round(med, 1), "FE", round(m.params.fri_sun, 3), "p", round(m.pvalues.fri_sun, 4))

f, ax = fig(12, 6.0)
ax.barh(r.channel, r.diff_points, color=COLORS["accent"], height=0.6)
ax.axvline(0, color=COLORS["muted"], lw=1.2); ax.set_axisbelow(True)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
ax.set_xlabel("Freitag bis Sonntag gegen Montag bis Donnerstag: Vorsprung im Kanal-Ranking nach 72 h (Prozentpunkte)")
ax.set_xlim(0, 25); ax.set_ylim(-0.6, len(r) - 0.1)

def note(fg):
    ax.axvline(med, color=COLORS["fg"], lw=1, ls="--")
    ax.text(med + 0.3, len(r) - 0.45, f"Median {fmt_num(round(med))} Punkte", color=COLORS["fg"], fontsize=13, va="bottom")

save(f, "O-what-works", "wochenende-im-eigenen-kanal",
     "Uploads von Freitag bis Sonntag liegen im eigenen Kanal weiter vorn",
     "Je Kanal (8 Kanäle mit mindestens 20 langen Uploads, 25.05.–18.10.2026): mittleres Aufruf-Perzentil nach 72 h innerhalb von Kanal "
     "und Seite des 24.08.2026, Uploads Freitag bis Sonntag (Berliner Zeit) minus Montag bis Donnerstag.",
     annotate=note, data=r)
