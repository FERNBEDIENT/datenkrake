# H016: long-form durations 6:00-12:00 in 10-second bins, 2022-2026 vs up to 2019, visible channels.
# Premieres kept (was_livestream not filtered; nothing in this range is a real stream of over an hour).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
import pandas as pd
from chartstyle import db, fig, save, HIDDEN_SQL, COLORS
con = db()
V = f"FROM videos WHERE NOT is_short AND channel_id NOT IN {HIDDEN_SQL}"
d = con.execute(f"""
SELECT CASE WHEN published_at < '2020-01-01' THEN 'bis 2019' ELSE '2022 bis 2026' END AS zeitraum,
       (duration_s // 10) * 10 AS bin_start_s, count(*) AS videos
{V} AND duration_s BETWEEN 360 AND 719 AND (published_at < '2020-01-01' OR published_at >= '2022-01-01')
GROUP BY 1, 2 ORDER BY 1, 2""").df()
grid = pd.MultiIndex.from_product([["bis 2019", "2022 bis 2026"], range(360, 720, 10)], names=["zeitraum", "bin_start_s"])
d = d.set_index(["zeitraum", "bin_start_s"]).reindex(grid, fill_value=0).reset_index()
c = con.execute(f"""
SELECT CASE WHEN published_at < '2020-01-01' THEN 'bis 2019' WHEN published_at < '2022-01-01' THEN '2020-2021' ELSE '2022 bis 2026' END AS p,
       count(*) FILTER (WHERE duration_s BETWEEN 450 AND 479) AS unter_8, count(*) FILTER (WHERE duration_s BETWEEN 480 AND 509) AS ueber_8
{V} GROUP BY 1 ORDER BY 1""").df()
ch = con.execute(f"""
WITH x AS (SELECT channel_id, count(*) FILTER (WHERE duration_s BETWEEN 450 AND 479) AS b, count(*) FILTER (WHERE duration_s BETWEEN 480 AND 509) AS a
           {V} AND published_at >= '2022-01-01' GROUP BY 1)
SELECT count(*) AS kanaele, count(*) FILTER (WHERE a > b) AS mehr_drueber, count(*) FILTER (WHERE a < b) AS mehr_drunter FROM x WHERE a + b >= 4""").fetchone()
print(c); print("channels (>=4 in window):", ch)
new = c[c.p == "2022 bis 2026"].iloc[0]


def mmss(s):
    return f"{int(s) // 60}:{int(s) % 60:02d}"


f, ax = fig()
for per, col in (("bis 2019", COLORS["muted"]), ("2022 bis 2026", COLORS["accent"])):
    x = d[d.zeitraum == per]
    ax.step(list(x.bin_start_s) + [720], list(x.videos) + [x.videos.iloc[-1]], where="post", color=col, lw=2.2)
ax.set_xticks(range(360, 721, 60), [mmss(t) for t in range(360, 721, 60)])
ax.set_xlim(360, 720)
ax.set_xlabel("Videolänge (Minuten:Sekunden)")
ax.set_ylabel("lange Videos je 10 Sekunden")
top = d.videos.max()
ax.set_ylim(0, top * 1.25)
ax.text(366, 44, "2022 bis 2026", color=COLORS["accent"], ha="left", fontsize=14)
ax.text(366, 6, "bis 2019", color=COLORS["muted"], ha="left", fontsize=14)


def ann(f_):
    ax.axvline(480, color=COLORS["fg"], lw=1, ls="--")
    ax.text(484, top * 1.2, "8:00, ab hier Werbung mitten im Video", va="top", fontsize=13)
    ax.text(484, top * 1.1, f"seit 2022: {int(new.unter_8)} Videos mit 7:30 bis 7:59, {int(new.ueber_8)} mit 8:00 bis 8:29", va="top", fontsize=13, color=COLORS["accent"])


save(f, "H-durations", "acht-minuten-grenze", "Knapp über acht Minuten",
     "Lange Videos (ohne Shorts, Premieren mitgezählt) je 10-Sekunden-Abschnitt zwischen 6:00 und 12:00, 2022 bis 2026 gegen bis 2019.",
     annotate=ann, data=d)
