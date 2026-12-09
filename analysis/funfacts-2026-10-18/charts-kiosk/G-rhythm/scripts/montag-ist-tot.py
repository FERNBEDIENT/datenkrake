# G013: weekday (Berlin) of long-form uploads, mean share over visible channels with >= 50 long videos.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from matplotlib.ticker import FuncFormatter
from chartstyle import db, fig, save, fmt_pct, HIDDEN_SQL, COLORS
con = db()
d = con.execute(f"""
WITH v AS (SELECT channel_id, isodow(timezone('Europe/Berlin', published_at::TIMESTAMPTZ)) AS dow
           FROM videos WHERE NOT is_short AND channel_id NOT IN {HIDDEN_SQL}),
big AS (SELECT channel_id FROM v GROUP BY 1 HAVING count(*) >= 50),
per AS (SELECT channel_id, dow, count(*)::DOUBLE / sum(count(*)) OVER (PARTITION BY channel_id) AS share
        FROM v WHERE channel_id IN (SELECT channel_id FROM big) GROUP BY 1, 2),
g AS (SELECT b.channel_id, d.dow, coalesce(p.share, 0) AS share
      FROM big b CROSS JOIN range(1, 8) d(dow) LEFT JOIN per p ON p.channel_id = b.channel_id AND p.dow = d.dow)
SELECT dow, 100 * avg(share) AS mittlerer_anteil_pct, sum((share < 1.0/7)::INT) AS kanaele_unter_einem_siebtel, count(*) AS kanaele
FROM g GROUP BY dow ORDER BY dow""").df()
print(d)
d["wochentag"] = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]
f, ax = fig()
cols = [COLORS["accent"] if w == 1 else COLORS["muted"] for w in d.dow]
ax.bar(d.wochentag, d.mittlerer_anteil_pct, color=cols, width=0.7)
ax.yaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))
ax.set_ylabel("Anteil an den langen Videos eines Kanals")
ax.set_ylim(0, 26)


def ann(f_):
    ax.axhline(100 / 7, color=COLORS["fg"], lw=1, ls="--")
    ax.text(6.45, 100 / 7 + 0.4, "gleich verteilt", ha="right", va="bottom", fontsize=12, color=COLORS["fg"])
    for i in (0, 4, 6):
        r = d.iloc[i]
        ax.text(i, r.mittlerer_anteil_pct + 0.4, fmt_pct(round(r.mittlerer_anteil_pct), 0), ha="center", va="bottom", fontsize=15)


save(f, "G-rhythm", "montag-ist-tot", "Montag ist der tote Tag",
     f"Mittlerer Anteil der langen Videos (keine Shorts) je Wochentag (Berliner Zeit), jeder Kanal gleich gewichtet; {int(d.kanaele[0])} Kanäle mit mindestens 50 langen Videos, alle Jahre.",
     annotate=ann, data=d[["wochentag", "mittlerer_anteil_pct", "kanaele_unter_einem_siebtel", "kanaele"]])
