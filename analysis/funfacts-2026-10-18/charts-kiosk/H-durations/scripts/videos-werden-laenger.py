# H099: median long-form duration and share >= 10:00 per year, visible channels, years with >= 100 videos.
# Premieres kept, real streams (>= 1 h with the livestream flag) left out.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_pct, HIDDEN_SQL, COLORS
con = db()
LF = "NOT is_short AND (NOT was_livestream OR duration_s < 3600)"
d = con.execute(f"""
SELECT year(published_at) AS jahr, count(*) AS videos, median(duration_s) / 60.0 AS median_min, 100 * avg((duration_s >= 600)::INT) AS ab_10_min_pct
FROM videos WHERE channel_id NOT IN {HIDDEN_SQL} AND {LF} GROUP BY 1 HAVING count(*) >= 100 ORDER BY 1""").df()
w = con.execute(f"""
WITH x AS (SELECT channel_id,
    median(duration_s) FILTER (WHERE year(published_at) BETWEEN 2019 AND 2021) AS a, count(*) FILTER (WHERE year(published_at) BETWEEN 2019 AND 2021) AS na,
    avg((duration_s >= 600)::INT) FILTER (WHERE year(published_at) BETWEEN 2019 AND 2021) AS pa,
    median(duration_s) FILTER (WHERE published_at >= '2025-01-01') AS b, count(*) FILTER (WHERE published_at >= '2025-01-01') AS nb,
    avg((duration_s >= 600)::INT) FILTER (WHERE published_at >= '2025-01-01') AS pb
  FROM videos WHERE channel_id NOT IN {HIDDEN_SQL} AND {LF} GROUP BY 1)
SELECT count(*), count(*) FILTER (WHERE b > a), median(b / a), count(*) FILTER (WHERE pb > pa) FROM x WHERE na >= 20 AND nb >= 20""").fetchone()
print(d); print("within channel: channels, longer, median ratio, 10-min share up:", w)


def mmss(m):
    s = round(m * 60)
    return f"{s // 60}:{s % 60:02d}"


f, ax = fig()
ax.plot(d.jahr, d.median_min, color=COLORS["accent"], lw=2.4, marker="o")
ax.set_xticks(d.jahr); ax.set_xticklabels([str(y) for y in d.jahr])
ax.set_ylim(0, 20); ax.set_yticks(range(0, 21, 5))
ax.yaxis.set_major_formatter(lambda x, _: f"{int(x)}:00")
ax.set_ylabel("Median-Länge der langen Videos (min)")


def ann(f_):
    for i in (0, len(d) - 1):
        r = d.iloc[i]
        ax.text(r.jahr, r.median_min + 0.6, mmss(r.median_min), ha="center", va="bottom", fontsize=15)
    a, b = d.iloc[0], d.iloc[-1]
    ax.text(0.02, 0.95, f"länger als 10 Minuten: {fmt_pct(round(a.ab_10_min_pct))} ({int(a.jahr)}), {fmt_pct(round(b.ab_10_min_pct))} ({int(b.jahr)})",
            transform=ax.transAxes, va="top", fontsize=13)


save(f, "H-durations", "videos-werden-laenger", "Lange Videos werden länger",
     "Median-Länge der langen Videos je Jahr (ohne Shorts, ohne Livestreams über einer Stunde), Jahre mit mindestens 100 Videos; 2026 bis 18.10.",
     annotate=ann, data=d)
