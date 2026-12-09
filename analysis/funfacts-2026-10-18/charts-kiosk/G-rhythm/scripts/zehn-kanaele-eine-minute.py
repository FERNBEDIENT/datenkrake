# G039: Home Assistant Community Showcase, 9 Sep 2024: seconds after 17:00 Berlin (15:00 UTC) per channel.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, short_channel, HIDDEN_SQL, COLORS
con = db()
d = con.execute(f"""
SELECT c.title AS kanal, v.id AS video_id,
       strftime(timezone('Europe/Berlin', v.published_at::TIMESTAMPTZ), '%H:%M:%S') AS uhrzeit_berlin,
       date_diff('second', TIMESTAMP '2024-09-09 15:00:00', v.published_at) AS sekunden_nach_17_uhr
FROM videos v JOIN channels c ON c.id = v.channel_id
WHERE v.channel_id NOT IN {HIDDEN_SQL} AND NOT v.is_short
  AND v.published_at BETWEEN TIMESTAMP '2024-09-09 15:00:00' AND TIMESTAMP '2024-09-09 15:01:59'
ORDER BY v.published_at""").df()
print(d)
in_min = d[d.sekunden_nach_17_uhr < 60]
lo, hi = int(in_min.sekunden_nach_17_uhr.min()), int(in_min.sekunden_nach_17_uhr.max())
print("channels in minute:", in_min.kanal.nunique(), "span s:", hi - lo)
p = d.iloc[::-1].reset_index(drop=True)
f, ax = fig(12, 7.5)
y = list(range(len(p)))
cols = [COLORS["accent"] if s < 60 else COLORS["muted"] for s in p.sekunden_nach_17_uhr]
ax.hlines(y, 0, p.sekunden_nach_17_uhr, color=COLORS["grid"], lw=1.5)
ax.scatter(p.sekunden_nach_17_uhr, y, color=cols, s=110, zorder=3)
ax.set_yticks(y); ax.set_yticklabels([short_channel(t) for t in p.kanal])
ticks = list(range(0, 71, 10))
ax.set_xticks(ticks); ax.set_xticklabels([f"17:00:{s:02d}" if s < 60 else f"17:01:{s - 60:02d}" for s in ticks])
ax.set_xlim(-2, 72); ax.set_ylim(-0.6, len(p) + 0.4)
ax.grid(axis="x", visible=True); ax.grid(axis="y", visible=False)
ax.set_xlabel("Veröffentlicht am 9. Sept. 2024 (Berliner Zeit)")


def ann(f_):
    ax.axvspan(lo, hi, color=COLORS["accent"], alpha=0.12, lw=0)
    ax.text((lo + hi) / 2, len(p) - 0.45, f"{in_min.kanal.nunique()} Kanäle in {hi - lo} Sekunden", ha="center", va="bottom", color=COLORS["accent"])


save(f, "G-rhythm", "zehn-kanaele-eine-minute", "Zehn Kanäle, eine Minute",
     "Lange Videos, die am 9. Sept. 2024 zwischen 17:00 und 17:02 Uhr (Berliner Zeit) online gingen, alle Beiträge zum Home Assistant Community Showcase Sommer 2024.",
     annotate=ann, data=d)
