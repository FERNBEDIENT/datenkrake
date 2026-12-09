"""A131: Steuer dein Leben lost subscribers since 20 June despite 75 uploads; the only visible channel with
>= 10 uploads that shrank. Bars: relative subscriber change per channel with >= 10 uploads and at least
1.000 subscribers on 20 June (FERNBEDIENT started at 3 and would only show rounding). Daily maxima."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/A-growth/scripts")
from _subs_upload import *
from matplotlib.ticker import FuncFormatter

c = db()
g = subs_and_uploads(c)
print(g[g.zuwachs < 0][["title", "start", "ende", "uploads", "shorts"]].to_string())
g = g[(g.uploads >= 10) & (g.start >= 1000)].sort_values("zuwachs_pct")
sdl = g[g.title == "Steuer dein Leben"].iloc[0]
print(sdl.to_dict(), "shrinking with >=10 uploads:", (g.zuwachs < 0).sum())
XMAX = 70
f, ax = fig(12, 8)
cols = [COLORS["neg"] if t == "Steuer dein Leben" else COLORS["muted"] for t in g.title]
ax.barh([short_channel(t) for t in g.title], g.zuwachs_pct.clip(upper=XMAX), color=cols)
for i, v in enumerate(g.zuwachs_pct):
    if v > XMAX:
        ax.text(XMAX + 0.5, i, fmt_pct(v, 0), va="center", fontsize=11, color=COLORS["muted"])
ax.axvline(0, color=COLORS["fg"], lw=1)
ax.set_xlim(-8, XMAX + 8)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))
ax.set_xlabel("Zuwachs an Abonnenten seit 20. Juni")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.set_axisbelow(True)
ax.tick_params(axis="y", labelsize=11)

def annotate(fig_):
    ax.text(1.5, 0, f"{int(sdl.uploads)} Uploads, {fmt_num(sdl.start)} → {fmt_num(sdl.ende)} Abonnenten",
            va="center", fontsize=12, color=COLORS["fg"])

save(f, THEME, "steuer-dein-leben-schrumpft", "Viele Uploads, weniger Abonnenten",
     "Zuwachs an Abonnenten in Prozent vom 20. Juni bis 18. Okt. 2026 (Tagesmaxima, von YouTube auf 3 Stellen gerundet), "
     "Kanäle mit mindestens 10 Uploads (Shorts eingeschlossen) und mindestens 1.000 Abonnenten am 20. Juni. "
     "Steuer dein Leben ist der einzige, der schrumpfte.", annotate=annotate, data=g)
