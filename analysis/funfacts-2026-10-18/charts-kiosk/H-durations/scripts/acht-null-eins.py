# H095: exact long-form durations 7:50-8:10, second by second, visible channels (premieres kept).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, HIDDEN_SQL, COLORS
con = db()
V = f"FROM videos WHERE NOT is_short AND channel_id NOT IN {HIDDEN_SQL}"
d = con.execute(f"SELECT duration_s, count(*) AS videos {V} AND duration_s BETWEEN 470 AND 490 GROUP BY 1 ORDER BY 1").df()
d = d.set_index("duration_s").reindex(range(470, 491), fill_value=0).rename_axis("duration_s").reset_index()
top = con.execute(f"SELECT duration_s, count(*) {V} GROUP BY 1 ORDER BY 2 DESC LIMIT 4").fetchall()
nch = con.execute(f"SELECT count(*), count(DISTINCT channel_id) {V} AND duration_s IN (481, 482)").fetchone()
print(d.T); print("top exact durations:", top, "8:01/8:02 videos, channels:", nch)
d["laenge"] = [f"{s // 60}:{s % 60:02d}" for s in d.duration_s]
f, ax = fig()
cols = [COLORS["accent"] if s in (481, 482) else COLORS["second"] if s == 480 else COLORS["muted"] for s in d.duration_s]
ax.bar(d.duration_s, d.videos, color=cols, width=0.8)
ax.set_xticks(d.duration_s[::2], d.laenge[::2])
ax.set_xlabel("Videolänge auf die Sekunde (Minuten:Sekunden)")
ax.set_ylabel("lange Videos")
ax.set_ylim(0, d.videos.max() * 1.3)


def ann(f_):
    n480 = int(d[d.duration_s == 480].videos.iloc[0])
    ax.text(480.3, n480 + 5.5, f"genau 8:00: {n480}", ha="right", va="bottom", fontsize=13, color=COLORS["second"])
    ax.text(482.5, d.videos.max() * 1.15, f"8:01 und 8:02: {nch[0]} Videos aus {nch[1]} Kanälen", ha="left", va="bottom", fontsize=13, color=COLORS["accent"])


save(f, "H-durations", "acht-null-eins", "Eine Sekunde über acht Minuten",
     "Lange Videos (ohne Shorts, Premieren mitgezählt) nach exakter Länge zwischen 7:50 und 8:10, alle Jahre.",
     annotate=ann, data=d)
