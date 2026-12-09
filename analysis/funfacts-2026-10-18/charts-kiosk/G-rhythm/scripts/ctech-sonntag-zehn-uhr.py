# G040: CTech&Media, share of uploads at exactly 16:30 and at exactly 10:00 (Berlin) per year.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from matplotlib.ticker import FuncFormatter
from chartstyle import db, fig, save, fmt_pct, COLORS
con = db()
CH = "UCoOZ8x60iJYz8aqpKZJ5Mkw"  # CTech&Media (visible in the kiosk)
d = con.execute(f"""
WITH v AS (SELECT timezone('Europe/Berlin', published_at::TIMESTAMPTZ) AS b FROM videos WHERE channel_id = '{CH}')
SELECT year(b) AS jahr, count(*) AS videos,
       100 * avg((strftime(b, '%H:%M') = '16:30')::INT) AS um_1630_pct,
       100 * avg((strftime(b, '%H:%M') = '10:00')::INT) AS um_1000_pct,
       100 * avg((isodow(b) = 7)::INT) AS sonntag_pct
FROM v GROUP BY 1 HAVING count(*) >= 10 ORDER BY 1""").df()
tot = con.execute(f"""
WITH v AS (SELECT timezone('Europe/Berlin', published_at::TIMESTAMPTZ) AS b FROM videos WHERE channel_id = '{CH}')
SELECT sum((year(b) BETWEEN 2013 AND 2023)::INT), sum((year(b) BETWEEN 2013 AND 2023 AND strftime(b, '%H:%M') = '16:30')::INT),
       sum((year(b) = 2026)::INT), sum((year(b) = 2026 AND strftime(b, '%H:%M') = '10:00')::INT), sum((year(b) = 2026 AND isodow(b) = 7)::INT)
FROM v""").fetchone()
print(d); print(tot)
f, ax = fig()
ax.plot(d.jahr, d.um_1630_pct, color=COLORS["second"], lw=2.2, marker="o")
ax.plot(d.jahr, d.um_1000_pct, color=COLORS["accent"], lw=2.2, marker="o")
ax.set_xticks(d.jahr); ax.set_xticklabels([str(y) for y in d.jahr], fontsize=12)
ax.yaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))
ax.set_ylim(0, 100); ax.set_ylabel("Anteil der Videos des Jahres")
r16 = d.loc[d.um_1630_pct.idxmax()]
ax.text(r16.jahr, r16.um_1630_pct + 3, "um 16:30 Uhr", color=COLORS["second"], fontsize=15, ha="center", va="bottom")
ax.text(d.jahr.iloc[-1] - 0.3, d.um_1000_pct.iloc[-1], "um 10:00 Uhr", color=COLORS["accent"], fontsize=15, ha="right", va="center")


def ann(f_):
    ax.text(0.01, 0.98, f"2013 bis 2023: {tot[1]} von {tot[0]} Videos um Punkt 16:30", transform=ax.transAxes, va="top", fontsize=13, color=COLORS["second"])
    ax.text(0.01, 0.91, f"2026: {tot[3]} von {tot[2]} um Punkt 10:00, {tot[4]} an einem Sonntag", transform=ax.transAxes, va="top", fontsize=13, color=COLORS["accent"])


save(f, "G-rhythm", "ctech-sonntag-zehn-uhr", "CTech&Media wechselt die Uhrzeit",
     "Anteil der Videos von CTech&Media, die auf die Minute genau um 16:30 bzw. 10:00 Uhr (Berliner Zeit) online gingen, je Jahr (Jahre mit mindestens 10 Videos). 2026 bis 18.10.",
     annotate=ann, data=d)
