"""M060: video_stats rows per polled video per day. Fact about the collector, so the full
corpus (all 47 channels) is kept; the kiosk-only numbers are printed for comparison.
Clean days: 2026-06-09 to 2026-10-17 without the blackout 2026-08-07..15. Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, COLORS, fmt_num, HIDDEN_SQL
import pandas as pd, matplotlib.dates as mdates
from matplotlib.ticker import FuncFormatter

MONTHS = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."]
c = db()


def daily(kiosk=False):
    join = "join videos v on v.id = s.video_id" if kiosk else ""
    cond = f"and v.channel_id not in {HIDDEN_SQL}" if kiosk else ""
    d = c.execute(f"""
      select date_trunc('day', s.observed_at)::date as day, count(*) as polls, count(distinct s.video_id) as videos
      from video_stats s {join}
      where s.observed_at >= '2026-06-09' and s.observed_at < '2026-10-18'
        and not (s.observed_at >= '2026-08-07' and s.observed_at < '2026-08-16') {cond}
      group by 1 order by 1""").df()
    d["day"] = pd.to_datetime(d.day)
    d["polls_per_video"] = d.polls / d.videos
    m = d.groupby(d.day.dt.month).agg(polls=("polls", "mean"), videos=("videos", "mean"))
    m["ppv"] = m.polls / m.videos
    return d, m


df, mon = daily()
print("all channels:\n", mon.round(1))
print("kiosk channels:\n", daily(True)[1].round(1))

full = pd.DataFrame({"day": pd.date_range("2026-06-09", "2026-10-17")}).merge(df, on="day", how="left")
f, ax = fig()
ax.plot(full.day, full.polls_per_video, color=COLORS["accent"], lw=2.2)
ax.set_ylim(0, 10)
ax.set_ylabel("Abfragen je Video und Tag")
ax.yaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
ax.xaxis.set_major_locator(mdates.MonthLocator())
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: MONTHS[mdates.num2date(x).month - 1]))


def note(fg):
    for m, x0, x1 in [(7, "2026-07-01", "2026-07-31"), (10, "2026-10-01", "2026-10-17")]:
        v = mon.loc[m, "ppv"]
        ax.plot([pd.Timestamp(x0), pd.Timestamp(x1)], [v, v], color=COLORS["fg"], lw=1.2, ls="--")
        lab = ("Juli: " if m == 7 else "Oktober: ") + fmt_num(round(v, 1), 1) + " je Video"
        ax.text(pd.Timestamp(x0), 9.0 if m == 7 else 2.2, lab, color=COLORS["fg"], fontsize=13)
    ax.text(pd.Timestamp("2026-08-11"), 0.4, "Ausfall", color=COLORS["muted"], ha="center", fontsize=12)


save(f, "M-scale", "abfragen-pro-video",
     "Pro Video fragen wir nur noch halb so oft",
     "Zeilen in video_stats je abgefragtem Video und Tag, alle 47 Kanäle (Kennzahl des Sammlers), 09.06.–17.10.2026; Lücke: Ausfall 07.–15.08.2026.",
     annotate=note, data=df.assign(day=df.day.dt.date))
