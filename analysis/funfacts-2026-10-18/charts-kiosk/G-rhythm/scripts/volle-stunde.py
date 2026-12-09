# G015: share of long-form uploads published at minute :00 per year (years with >= 100 visible long videos).
# Minute is the same in UTC and Berlin (whole-hour offset).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from matplotlib.ticker import FuncFormatter
from chartstyle import db, fig, save, fmt_pct, HIDDEN_SQL, COLORS
con = db()
d = con.execute(f"""
SELECT year(published_at) AS jahr, count(*) AS lange_videos, 100 * avg((minute(published_at) = 0)::INT) AS anteil_volle_stunde_pct
FROM videos WHERE NOT is_short AND channel_id NOT IN {HIDDEN_SQL}
GROUP BY 1 HAVING count(*) >= 100 ORDER BY 1""").df()
ch = con.execute(f"""
WITH cy AS (SELECT channel_id, year(published_at) AS y, avg((minute(published_at) = 0)::INT) AS s
            FROM videos WHERE NOT is_short AND channel_id NOT IN {HIDDEN_SQL} GROUP BY 1, 2 HAVING count(*) >= 20)
SELECT y AS jahr, count(*) AS kanaele_ab_20, 100 * avg(s) AS mittel_kanaele_pct FROM cy GROUP BY 1""").df()
d = d.merge(ch, on="jahr", how="left")
print(d)
first = int(d.jahr.min())
f, ax = fig()
cols = [COLORS["accent"] if y in (first, 2024) else COLORS["muted"] for y in d.jahr]
ax.bar(d.jahr, d.anteil_volle_stunde_pct, color=cols, width=0.72)
ax.set_xticks(d.jahr); ax.set_xticklabels([str(y) for y in d.jahr])
ax.yaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))
ax.set_ylabel("Anteil langer Videos zur vollen Stunde")
ax.set_ylim(0, 55)


def ann(f_):
    for y in (first, 2024):
        r = d[d.jahr == y].iloc[0]
        ax.text(y, r.anteil_volle_stunde_pct + 1, fmt_pct(round(r.anteil_volle_stunde_pct), 0), ha="center", va="bottom", fontsize=15)
    r = d[d.jahr == 2026].iloc[0]
    ax.text(2026, r.anteil_volle_stunde_pct + 1, "bis 18.10.", ha="center", va="bottom", fontsize=12, color=COLORS["muted"])


save(f, "G-rhythm", "volle-stunde", "Hochgeladen zur vollen Stunde",
     "Anteil der langen Videos (keine Shorts), die in Minute :00 online gingen, je Jahr; nur Jahre mit mindestens 100 langen Videos. 2026 bis 18.10.",
     annotate=ann, data=d)
