# H150: long videos 2:00-60:00 by the seconds part of their length (0-59); a full minute is no more common than chance.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_num, HIDDEN_SQL, COLORS
con = db()
V = f"FROM videos WHERE NOT is_short AND NOT was_livestream AND channel_id NOT IN {HIDDEN_SQL} AND duration_s BETWEEN 120 AND 3600"
d = con.execute(f"SELECT duration_s % 60 AS sekunde, count(*) AS videos {V} GROUP BY 1 ORDER BY 1").df()
n = int(d.videos.sum()); exp = n / 60
s480 = con.execute(f"""SELECT count(*) FILTER (WHERE duration_s = 480), count(*) FILTER (WHERE duration_s BETWEEN 475 AND 485 AND duration_s <> 480) / 10.0 {V}""").fetchone()
print(d.T); print("n", n, "expected", exp, "at :00", int(d.videos[0]), "ratio", d.videos[0] / exp, "8:00 vs neighbours", s480)
f, ax = fig()
cols = [COLORS["accent"] if s == 0 else COLORS["muted"] for s in d.sekunde]
ax.bar(d.sekunde, d.videos, color=cols, width=0.8)
ax.set_xticks(range(0, 60, 5), [f":{s:02d}" for s in range(0, 60, 5)])
ax.set_xlim(-1, 60)
ax.set_xlabel("Sekunden-Anteil der Videolänge (:00 = volle Minute)")
ax.set_ylabel("lange Videos")
ax.set_ylim(0, d.videos.max() * 1.3)


def ann(f_):
    ax.axhline(exp, color=COLORS["fg"], lw=1, ls="--")
    ax.text(59.5, d.videos.max() * 1.18, f"gestrichelt: Zufall, {fmt_num(exp)} je Sekunde", ha="right", va="bottom", fontsize=13)
    ax.text(0.6, d.videos.max() * 1.18, f"volle Minute: {int(d.videos[0])}", ha="left", va="bottom", fontsize=13, color=COLORS["accent"])


save(f, "H-durations", "keine-volle-minute", "Niemand schneidet auf die volle Minute",
     f"Lange Videos zwischen 2:00 und 60:00 (ohne Shorts und Livestreams, n = {fmt_num(n, 0)}) nach dem Sekunden-Anteil ihrer Länge.",
     annotate=ann, data=d)
