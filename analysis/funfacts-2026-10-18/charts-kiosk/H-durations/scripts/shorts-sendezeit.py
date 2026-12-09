# H041: Shorts share of uploads vs their share of airtime (upper bound: every Short at the maximum length
# allowed when it was published, 60 s before 2024-10-15, 180 s after), visible channels.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
import pandas as pd
from matplotlib.ticker import FuncFormatter
from chartstyle import db, fig, save, fmt_pct, fmt_num, HIDDEN_SQL, COLORS
con = db()
r = con.execute(f"""
WITH b AS (SELECT count(*) FILTER (WHERE is_short) AS shorts, count(*) AS alle,
                  sum(duration_s) FILTER (WHERE NOT is_short) AS lf_s,
                  count(*) FILTER (WHERE is_short AND published_at < '2024-10-15') * 60
                + count(*) FILTER (WHERE is_short AND published_at >= '2024-10-15') * 180 AS shorts_max_s
           FROM videos WHERE channel_id NOT IN {HIDDEN_SQL})
SELECT shorts, alle, 100.0 * shorts / alle AS anteil_uploads, lf_s / 3600.0 AS stunden_lang, shorts_max_s / 3600.0 AS stunden_shorts_max,
       100.0 * shorts_max_s / (shorts_max_s + lf_s) AS anteil_sendezeit_max
FROM b""").df().iloc[0]
print(r)
d = pd.DataFrame({"was": ["Anteil an allen Uploads", "Anteil an der Sendezeit (höchstens)"],
                  "anteil_pct": [r.anteil_uploads, r.anteil_sendezeit_max]})
f, ax = fig(12, 4.8)
ax.barh(d.was[::-1], d.anteil_pct[::-1], color=[COLORS["accent"], COLORS["second"]][::-1], height=0.55)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))
ax.set_xlim(0, 40)
ax.grid(axis="x", visible=True); ax.grid(axis="y", visible=False)
ax.set_xlabel("Shorts")


def ann(f_):
    ax.text(r.anteil_uploads + 0.5, 1, f"{fmt_pct(round(r.anteil_uploads))} ({fmt_num(int(r.shorts), 0)} von {fmt_num(int(r.alle), 0)})", va="center", fontsize=14)
    ax.text(r.anteil_sendezeit_max + 0.5, 0, f"{fmt_pct(round(r.anteil_sendezeit_max, 1))} ({fmt_num(round(r.stunden_shorts_max))} von {fmt_num(round(r.stunden_shorts_max + r.stunden_lang))} Stunden)", va="center", fontsize=14)


save(f, "H-durations", "shorts-sendezeit", "Shorts: viele Uploads, wenig Sendezeit",
     "Anteil der Shorts an allen Uploads und an der gesamten Videolänge; für die Sendezeit hat jeder Short die damals erlaubte Höchstlänge (60 s, ab 15.10.2024 180 s), also eine Obergrenze.",
     annotate=ann, data=d)
