"""M123: polls in the first 24 h after publishing, long-form vs Shorts, by publish month.
Videos discovered within 1 h of publishing, kiosk channels only. June to October, without
videos published 2026-08-06..15 (blackout). Headline: published 2026-08-16..2026-10-16.
Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, COLORS, fmt_num, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter

c = db()
BASE = f"""
  select s.video_id, v.is_short, s.observed_at, v.published_at,
         epoch(s.observed_at - lag(s.observed_at) over (partition by s.video_id order by s.observed_at)) as gap
  from video_stats s join videos v on v.id = s.video_id
  where v.published_at >= '{{lo}}' and v.published_at < '2026-10-17'
    and not (v.published_at >= '2026-08-06' and v.published_at < '2026-08-16')
    and v.first_seen_at < v.published_at + interval 1 hour and v.channel_id not in {HIDDEN_SQL}"""
df = c.execute(f"""with s as ({BASE.format(lo='2026-06-09')})
  select month(published_at) as month, is_short, count(distinct video_id) as videos,
         median(gap)/60 as median_gap_min, count(*) / count(distinct video_id) as polls_first_24h
  from s where observed_at between published_at and published_at + interval 24 hour and gap is not null
  group by all order by is_short, month""").df()
head = c.execute(f"""with s as ({BASE.format(lo='2026-08-16')})
  select is_short, count(distinct video_id) as videos, median(gap)/60 as median_gap_min,
         count(*) / count(distinct video_id) as polls_first_24h
  from s where observed_at between published_at and published_at + interval 24 hour and gap is not null
  group by all order by is_short""").df()
print(df.round(1).to_string(index=False)); print(head.round(1).to_string(index=False))

MON = {6: "Juni", 7: "Juli", 8: "Aug.", 9: "Sept.", 10: "Okt."}
f, ax = fig()
lg = df[~df.is_short]; sh = df[df.is_short]
ax.plot(lg.month, lg.polls_first_24h, "-o", color=COLORS["accent"], lw=2.4, ms=7)
ax.plot(sh.month, sh.polls_first_24h, "-o", color=COLORS["second"], lw=2.4, ms=7)
ax.text(10.12, lg.polls_first_24h.iloc[-1], "lange Videos", color=COLORS["accent"], va="center")
ax.text(10.12, sh.polls_first_24h.iloc[-1], "Shorts", color=COLORS["second"], va="center")
ax.set_xticks(list(MON)); ax.set_xticklabels([MON[m] for m in MON])
ax.set_xlim(5.8, 10.9); ax.set_ylim(0, max(df.polls_first_24h) * 1.15)
ax.set_xlabel("Monat der Veröffentlichung")
ax.set_ylabel("Abfragen in den ersten 24 Stunden")
ax.yaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
L = head[~head.is_short].iloc[0]; S = head[head.is_short].iloc[0]


def note(fg):
    ax.text(8.6, ax.get_ylim()[1] * 0.9,
            f"seit dem Ausfall: rund {fmt_num(round(L.polls_first_24h))} gegen {fmt_num(round(S.polls_first_24h))} Abfragen",
            color=COLORS["fg"], fontsize=13, ha="center")


save(f, "M-scale", "erster-tag-lang-gegen-short",
     "Der erste Tag: lange Videos gegen Shorts",
     "Mittlere Zahl der Abfragen in den ersten 24 Stunden nach Veröffentlichung, nach Monat; nur Videos, die der Sammler in der ersten Stunde gefunden hat, "
     "ohne Uploads aus dem Ausfall 06.–15.08.2026 und ohne die im Kiosk ausgeblendeten Kanäle.",
     annotate=note, data=df.round(2))
