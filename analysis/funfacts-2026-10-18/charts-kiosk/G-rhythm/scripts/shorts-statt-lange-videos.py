# G014: uploads per month since 2022, long-form vs Shorts, visible channels; same-window comparison 2025 vs 2026.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
import pandas as pd
import matplotlib.dates as mdates
from matplotlib.ticker import FuncFormatter
from chartstyle import db, fig, save, fmt_num, HIDDEN_SQL, COLORS
con = db()
d = con.execute(f"""
SELECT date_trunc('month', published_at)::DATE AS monat, sum((NOT is_short)::INT) AS lange_videos, sum(is_short::INT) AS shorts
FROM videos WHERE channel_id NOT IN {HIDDEN_SQL} AND published_at >= TIMESTAMP '2022-01-01' AND published_at < TIMESTAMP '2026-10-01'
GROUP BY 1 ORDER BY 1""").df()
w = con.execute(f"""
SELECT year(published_at) AS jahr, count(*) AS alle, sum((NOT is_short)::INT) AS lange, sum(is_short::INT) AS shorts
FROM videos WHERE channel_id NOT IN {HIDDEN_SQL} AND strftime(published_at, '%m-%d') <= '10-18' AND year(published_at) IN (2025, 2026)
GROUP BY 1 ORDER BY 1""").df()
print(w)
a, b = w.iloc[0], w.iloc[1]
print("total %+.1f long %+.1f shorts %+.1f" % (100 * (b.alle / a.alle - 1), 100 * (b.lange / a.lange - 1), 100 * (b.shorts / a.shorts - 1)))
d["monat"] = pd.to_datetime(d.monat)
f, ax = fig()
ax.plot(d.monat, d.shorts, color=COLORS["accent"], lw=2.2)
ax.plot(d.monat, d.lange_videos, color=COLORS["second"], lw=2.2)
end = d.monat.iloc[-1] + pd.Timedelta(days=15)
ax.text(end, d.shorts.iloc[-1], "Shorts", color=COLORS["accent"], va="center")
ax.text(end, d.lange_videos.iloc[-1], "lange Videos", color=COLORS["second"], va="center")
ax.yaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
ax.xaxis.set_major_locator(mdates.YearLocator()); ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
ax.set_ylabel("Uploads je Monat")
ax.set_ylim(0, None)
ax.set_xlim(d.monat.iloc[0], d.monat.iloc[-1] + pd.Timedelta(days=120))


def ann(f_):
    ax.text(0.02, 0.96, f"1. Jan. bis 18. Okt., 2025 → 2026:\nlange Videos {fmt_num(int(a.lange), 0)} → {fmt_num(int(b.lange), 0)}\nShorts {fmt_num(int(a.shorts), 0)} → {fmt_num(int(b.shorts), 0)}",
            transform=ax.transAxes, va="top", fontsize=13, color=COLORS["fg"], linespacing=1.5)


save(f, "G-rhythm", "shorts-statt-lange-videos", "Das Wachstum sind Shorts",
     "Uploads je Monat von Januar 2022 bis September 2026, lange Videos und Shorts getrennt.",
     annotate=ann, data=d.assign(monat=d.monat.dt.date))
