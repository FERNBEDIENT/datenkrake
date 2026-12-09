"""M126: videos by publish year; archive (published before the first channel_stats row,
2026-05-25 20:06 UTC) vs published while we watched. Kiosk channels only. Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, COLORS, fmt_num, fmt_pct, short_channel, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter

c = db()
df = c.execute(f"""
  with s as (select min(observed_at) as t0 from channel_stats)
  select year(published_at) as year,
         count(*) filter (where published_at <  s.t0) as archive,
         count(*) filter (where published_at >= s.t0) as in_window
  from videos, s where channel_id not in {HIDDEN_SQL} group by 1 order by 1""").df()
oldest = c.execute(f"""select v.id, ch.title as channel, v.title, v.published_at from videos v join channels ch on ch.id = v.channel_id
  where v.channel_id not in {HIDDEN_SQL} order by v.published_at limit 1""").df().iloc[0]
a, w = int(df.archive.sum()), int(df.in_window.sum()); share = 100 * a / (a + w)
print(a, w, round(share, 1)); print(oldest.to_dict())

f, ax = fig()
ax.bar(df.year, df.archive, color=COLORS["accent"], width=0.75)
ax.bar(df.year, df.in_window, bottom=df.archive, color=COLORS["second"], width=0.75)
ax.set_axisbelow(True)
ax.set_ylabel("Videos nach Jahr der Veröffentlichung")
ax.yaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
ax.set_xticks(range(2008, 2027, 2))
ax.set_xlim(2007.3, 2026.7)
ax.text(2008, ax.get_ylim()[1] * 0.95, "vor dem Projektstart", color=COLORS["accent"], fontsize=14, va="top")
ax.text(2008, ax.get_ylim()[1] * 0.88, "seit dem Projektstart am 25.05.2026", color=COLORS["second"], fontsize=14, va="top")


def note(fg):
    ax.text(2008, ax.get_ylim()[1] * 0.62, f"{fmt_pct(share, 0)} der Videos sind älter als das Projekt\n"
            f"({fmt_num(a, 0)} von {fmt_num(a + w, 0)})", color=COLORS["accent"], fontsize=15)
    ax.annotate(f"ältestes Video: {oldest.published_at:%d.%m.%Y}", (oldest.published_at.year, 1),
                xytext=(2008.5, ax.get_ylim()[1] * 0.3), color=COLORS["fg"], fontsize=13,
                arrowprops=dict(arrowstyle="-", color=COLORS["fg"], lw=1))


save(f, "M-scale", "aelter-als-das-projekt",
     "Fast neun von zehn Videos sind älter als das Projekt",
     f"Videos je Jahr der Veröffentlichung, orange vor dem Start der Datenkrake am 25.05.2026, blau danach. "
     f"Ohne die im Kiosk ausgeblendeten Kanäle ({fmt_num(a + w, 0)} Videos, 39 Kanäle). Ältestes Video: {oldest.id}.",
     annotate=note, data=df)
