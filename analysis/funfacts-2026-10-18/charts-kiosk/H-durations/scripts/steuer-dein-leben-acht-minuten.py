# H097: Steuer dein Leben since 2024, long-form durations 5:00-12:00 in 10-second bins (no Shorts, no livestreams).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
import pandas as pd
from chartstyle import db, fig, save, COLORS
con = db()
W = ("FROM videos v JOIN channels c ON c.id = v.channel_id WHERE c.title = 'Steuer dein Leben' "
     "AND NOT is_short AND NOT was_livestream AND published_at >= '2024-01-01'")
d = con.execute(f"SELECT (duration_s // 10) * 10 AS bin_start_s, count(*) AS videos {W} AND duration_s BETWEEN 300 AND 719 GROUP BY 1 ORDER BY 1").df()
d = d.set_index("bin_start_s").reindex(range(300, 720, 10), fill_value=0).rename_axis("bin_start_s").reset_index()
k = con.execute(f"""SELECT count(*) FILTER (WHERE duration_s BETWEEN 450 AND 479), count(*) FILTER (WHERE duration_s BETWEEN 480 AND 509),
  count(*) FILTER (WHERE duration_s BETWEEN 480 AND 485), count(*) FILTER (WHERE duration_s BETWEEN 420 AND 479), count(*) {W}""").fetchone()
print("7:30-7:59, 8:00-8:29, 8:00-8:05, 7:00-7:59, n:", k)


def mmss(s):
    return f"{int(s) // 60}:{int(s) % 60:02d}"


f, ax = fig()
cols = [COLORS["accent"] if 480 <= b < 510 else COLORS["muted"] for b in d.bin_start_s]
ax.bar(d.bin_start_s + 5, d.videos, width=9, color=cols)
ax.set_xticks(range(300, 721, 60), [mmss(t) for t in range(300, 721, 60)])
ax.set_xlim(300, 720)
ax.set_xlabel("Videolänge (Minuten:Sekunden)")
ax.set_ylabel("Videos je 10 Sekunden")
ax.set_ylim(0, d.videos.max() * 1.3)


def ann(f_):
    ax.axvline(480, color=COLORS["fg"], lw=1, ls="--")
    ax.text(476, d.videos.max() * 1.22, f"7:30 bis 7:59: {k[0]} Videos", ha="right", va="top", fontsize=13)
    ax.text(484, d.videos.max() * 1.22, f"8:00 bis 8:29: {k[1]} Videos", ha="left", va="top", fontsize=13, color=COLORS["accent"])


save(f, "H-durations", "steuer-dein-leben-acht-minuten", "Steuer dein Leben landet nie knapp unter acht Minuten",
     f"Lange Videos von Steuer dein Leben seit 1.1.2024 (ohne Shorts und Livestreams, n = {k[4]}) je 10-Sekunden-Abschnitt zwischen 5:00 und 12:00.",
     annotate=ann, data=d)
