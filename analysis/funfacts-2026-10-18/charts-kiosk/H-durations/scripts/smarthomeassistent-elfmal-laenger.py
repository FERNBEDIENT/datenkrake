# H042: SmarthomeAssistent, median long-form duration per year (no Shorts, no livestreams),
# plus first-50 vs last-50 medians.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, COLORS
con = db()
W = "FROM videos v JOIN channels c ON c.id = v.channel_id WHERE c.title = 'SmarthomeAssistent' AND NOT is_short AND NOT was_livestream"
d = con.execute(f"SELECT year(published_at) AS jahr, count(*) AS videos, median(duration_s) / 60.0 AS median_min {W} GROUP BY 1 HAVING count(*) >= 10 ORDER BY 1").df()
fl = con.execute(f"""WITH lf AS (SELECT duration_s, row_number() OVER (ORDER BY published_at) AS rn, count(*) OVER () AS cnt {W})
SELECT median(duration_s) FILTER (WHERE rn <= 50) / 60.0, median(duration_s) FILTER (WHERE rn > cnt - 50) / 60.0, max(cnt) FROM lf""").fetchone()
print(d); print("first50, last50, n:", fl)


def mmss(m):
    s = round(m * 60)
    return f"{s // 60}:{s % 60:02d}"


f, ax = fig()
ax.plot(d.jahr, d.median_min, color=COLORS["accent"], lw=2.4, marker="o")
ax.set_xticks(d.jahr); ax.set_xticklabels([str(y) for y in d.jahr])
ax.set_ylim(0, max(d.median_min) * 1.2)
ax.yaxis.set_major_formatter(lambda x, _: f"{int(x)}:00")
ax.set_ylabel("Median-Länge der langen Videos (min)")


def ann(f_):
    for i in (0, len(d) - 1):
        r = d.iloc[i]
        ax.text(r.jahr, r.median_min + 0.8, mmss(r.median_min), ha="center", va="bottom", fontsize=15)
    ax.text(0.02, 0.95, f"erste 50 Videos: {mmss(fl[0])} min, letzte 50: {mmss(fl[1])} min", transform=ax.transAxes, va="top", fontsize=13)


save(f, "H-durations", "smarthomeassistent-elfmal-laenger", "SmarthomeAssistent: elfmal so lang",
     "Median-Länge der langen Videos (ohne Shorts und Livestreams) von SmarthomeAssistent je Jahr (Jahre mit mindestens 10 Videos), 2017 bis 18.10.2026.",
     annotate=ann, data=d)
