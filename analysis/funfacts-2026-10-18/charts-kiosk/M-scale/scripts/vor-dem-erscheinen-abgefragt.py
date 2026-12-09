"""M121: videos found more than 1 h before published_at, by days seen early; record marked.
Kiosk channels only. Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, COLORS, fmt_num, HIDDEN_SQL
import numpy as np
from matplotlib.ticker import FuncFormatter, MaxNLocator

c = db()
df = c.execute(f"""
  select v.id as video_id, ch.title as channel, v.title, v.published_at,
         epoch(v.published_at - v.first_seen_at)/86400.0 as lead_days,
         count(s.video_id) as pre_polls, max(s.views) as max_pre_views
  from videos v join channels ch on ch.id = v.channel_id
  join video_stats s on s.video_id = v.id and s.observed_at < v.published_at
  where v.first_seen_at < v.published_at - interval 1 hour and v.channel_id not in {HIDDEN_SQL}
  group by all order by lead_days desc""").df()
z = df[df.max_pre_views == 0]
print(len(df), "seen early;", len(z), "at zero views;", int(z.pre_polls.sum()), "polls at zero")
print(df.head(3)[["video_id", "channel", "lead_days", "pre_polls"]])
print("median lead days", round(df.lead_days.median(), 2))
top = df.iloc[0]

f, ax = fig()
ax.hist(df.lead_days, bins=np.arange(0, 60, 2), histtype="step", lw=2.2, color=COLORS["second"])
ax.set_xlabel("Tage zwischen erster Abfrage und Veröffentlichung (2-Tage-Klassen)")
ax.set_ylabel("Videos")
ax.set_xlim(0, 60)
ax.yaxis.set_major_locator(MaxNLocator(integer=True))
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
ax.yaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
ax.plot([top.lead_days], [0], "o", color=COLORS["accent"], ms=11, zorder=5, clip_on=False)


def note(fg):
    ax.annotate(f"{fmt_num(round(top.lead_days))} Tage vorher gefunden,\n{fmt_num(top.pre_polls)} Abfragen bei null Aufrufen",
                (top.lead_days, 0), xytext=(top.lead_days - 1, ax.get_ylim()[1] * 0.4), ha="right",
                color=COLORS["accent"], fontsize=13, arrowprops=dict(arrowstyle="-", color=COLORS["accent"], lw=1))


save(f, "M-scale", "vor-dem-erscheinen-abgefragt",
     "Abgefragt, bevor es das Video gab",
     f"{len(df)} Videos, die der Sammler mehr als eine Stunde vor der Veröffentlichung gefunden hat, nach Tagen Vorlauf. "
     f"Punkt: Rekord ({top.channel}, {top.video_id}). Ohne die im Kiosk ausgeblendeten Kanäle, 25.05.–18.10.2026.",
     annotate=note, data=df.round({"lead_days": 2}))
