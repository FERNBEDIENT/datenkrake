# H149: hours of livestream video per year (was_livestream, includes premieres), visible channels, 2017-2026.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_num, HIDDEN_SQL, COLORS
con = db()
d = con.execute(f"""
SELECT year(published_at) AS jahr, count(*) AS livestreams, sum(duration_s) / 3600.0 AS stunden,
       coalesce(sum(duration_s) FILTER (WHERE duration_s >= 3600), 0) / 3600.0 AS stunden_ueber_1h, median(duration_s) / 60.0 AS median_min
FROM videos WHERE was_livestream AND channel_id NOT IN {HIDDEN_SQL} AND year(published_at) BETWEEN 2017 AND 2026
GROUP BY 1 ORDER BY 1""").df()
print(d)
f, ax = fig()
cols = [COLORS["accent"] if y == 2020 else COLORS["muted"] for y in d.jahr]
ax.bar(d.jahr, d.stunden, color=cols, width=0.72)
ax.set_xticks(d.jahr); ax.set_xticklabels([str(y) for y in d.jahr])
ax.set_ylabel("Stunden Livestream im Jahr")


def ann(f_):
    for y in (2019, 2020, 2021):
        r = d[d.jahr == y].iloc[0]
        ax.text(y, r.stunden + 3, f"{round(r.stunden)} h", ha="center", va="bottom", fontsize=14)
    r = d[d.jahr == 2026].iloc[0]
    ax.text(2026, r.stunden + 3, "bis 18.10.", ha="center", va="bottom", fontsize=12, color=COLORS["muted"])


save(f, "H-durations", "corona-livestreams", "Das Livestream-Jahr 2020",
     "Gesamtlänge der als Livestream markierten Videos je Jahr (der Streams-Tab enthält auch Premieren; ab 2025 sind das viele), 2017 bis 18.10.2026.",
     annotate=ann, data=d)
