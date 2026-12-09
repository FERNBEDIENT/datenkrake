"""A066: new subscribers per upload since 20 June, channels with >= 10 uploads (visible channels).
simon42 tops it; the original comparison channel is hidden, so the visible channel with the most uploads (SmarthomeAssistent) is the contrast."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/A-growth/scripts")
from _subs_upload import *

c = db()
g = subs_and_uploads(c)
g = g[g.uploads >= 10].sort_values("pro_upload", ascending=False)
print(len(g)); print(g[["title", "zuwachs", "uploads", "shorts", "pro_upload"]].to_string())
p = g[g.pro_upload > 0].iloc[::-1]   # negatives drawn in steuer-dein-leben-schrumpft
f, ax = fig(12, 8)
low = "SmarthomeAssistent"   # most uploads among the visible channels, little gain
cols = [COLORS["accent"] if t == "simon42" else (COLORS["second"] if t == low else COLORS["muted"]) for t in p.title]
ax.barh([short_channel(t) for t in p.title], p.pro_upload, color=cols)
ax.set_xscale("log"); num_axis(ax.xaxis)
ax.set_xlabel("neue Abonnenten pro Upload seit 20. Juni (log. Skala)")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.set_axisbelow(True)
ax.tick_params(axis="y", labelsize=11)

def annotate(fig_):
    for i, r in enumerate(p.itertuples()):
        if r.title in ("simon42", low):
            ax.text(r.pro_upload * 1.1, i, f"{fmt_num(r.zuwachs)} Abonnenten mit {int(r.uploads)} Uploads", va="center", fontsize=12)
    ax.set_xlim(right=p.pro_upload.max() * 6)

save(f, THEME, "abonnenten-pro-upload", "Abonnenten pro Upload",
     "Netto-Zuwachs an Abonnenten (Tagesmaxima, von YouTube gerundet) geteilt durch die Zahl der Uploads (Shorts eingeschlossen), "
     "20. Juni bis 18. Okt. 2026, Kanäle mit mindestens 10 Uploads und Zuwachs über null.", annotate=annotate, data=g)
