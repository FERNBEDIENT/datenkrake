# G088: share of a channel's uploads on Sunday (Berlin), visible channels with >= 100 videos.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from matplotlib.ticker import FuncFormatter
from chartstyle import db, fig, save, fmt_pct, short_channel, HIDDEN_SQL, COLORS
con = db()
d = con.execute(f"""
SELECT c.title AS kanal, count(*) AS videos,
       sum((isodow(timezone('Europe/Berlin', v.published_at::TIMESTAMPTZ)) = 7)::INT) AS sonntag,
       100 * avg((isodow(timezone('Europe/Berlin', v.published_at::TIMESTAMPTZ)) = 7)::INT) AS sonntag_pct
FROM videos v JOIN channels c ON c.id = v.channel_id
WHERE v.channel_id NOT IN {HIDDEN_SQL}
GROUP BY 1 HAVING count(*) >= 100 ORDER BY sonntag_pct""").df()
print(d.iloc[[0, 1, -2, -1]]); print(len(d), "channels")
top, low = d.kanal.iloc[-1], d.kanal.iloc[0]
f, ax = fig(12, 11)
cols = [COLORS["accent"] if k == top else COLORS["second"] if k == low else COLORS["muted"] for k in d.kanal]
ax.barh([short_channel(k) for k in d.kanal], d.sonntag_pct, color=cols, height=0.72)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))
ax.grid(axis="x", visible=True); ax.grid(axis="y", visible=False)
ax.tick_params(axis="y", labelsize=12)
ax.set_ylim(-0.6, len(d) - 0.4)
ax.set_xlabel("Anteil der Videos, die an einem Sonntag erschienen")


def ann(f_):
    ax.axvline(100 / 7, color=COLORS["fg"], lw=1, ls="--")
    ax.text(100 / 7 + 0.5, 1.5, "gleich verteilt", fontsize=12, va="center")
    r = d.iloc[-1]; ax.text(r.sonntag_pct + 0.6, len(d) - 1, f"{fmt_pct(r.sonntag_pct, 0)} ({int(r.sonntag)} von {int(r.videos)})", va="center", fontsize=13)
    r = d.iloc[0]; ax.text(r.sonntag_pct + 0.6, 0, f"{fmt_pct(r.sonntag_pct, 1)} ({int(r.sonntag)} von {int(r.videos)})", va="center", fontsize=13)


save(f, "G-rhythm", "sonntagskanaele", "Sonntagskanäle und Werktagskanäle",
     f"Anteil der Videos (lange und Shorts) je Kanal, die an einem Sonntag (Berliner Zeit) erschienen; {len(d)} Kanäle mit mindestens 100 Videos, alle Jahre.",
     annotate=ann, data=d.iloc[::-1])
