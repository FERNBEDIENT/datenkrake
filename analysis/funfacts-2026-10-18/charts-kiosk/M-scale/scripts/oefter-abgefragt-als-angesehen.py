"""M122: per video, number of polls against the highest view count; above the diagonal = more
polls than views. Kiosk channels only, all-zero series dropped. Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, COLORS, fmt_num, fmt_pct, short_channel, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter

c = db()
df = c.execute(f"""
  select s.video_id, ch.title as channel, max(s.views) as max_views, count(*) as polls
  from video_stats s join videos v on v.id = s.video_id join channels ch on ch.id = v.channel_id
  where v.channel_id not in {HIDDEN_SQL} group by all having max(s.views) > 0""").df()
n_all = c.execute(f"select count(*) from videos where channel_id not in {HIDDEN_SQL}").fetchone()[0]
df["more_polls"] = df.polls > df.max_views
k = int(df.more_polls.sum())
print(k, "of", n_all, f"{100*k/n_all:.1f} %")
ex = df[df.video_id == "y2ETEYAS62M"].iloc[0]

f, ax = fig(12, 7.5)
o = df[~df.more_polls]; m = df[df.more_polls]
ax.scatter(o.max_views, o.polls, s=5, color=COLORS["muted"], alpha=0.35, lw=0)
ax.scatter(m.max_views, m.polls, s=8, color=COLORS["accent"], alpha=0.8, lw=0)
ax.set_xscale("log"); ax.set_yscale("log")
ax.plot([1, 1e7], [1, 1e7], color=COLORS["fg"], lw=1)
ax.set_xlim(1, 3e6); ax.set_ylim(1, 2e4)
ax.grid(axis="x", visible=True)
fmt = FuncFormatter(lambda x, _: fmt_num(x))
ax.xaxis.set_major_formatter(fmt); ax.yaxis.set_major_formatter(fmt)
ax.set_xlabel("höchste Aufrufzahl, die YouTube gemeldet hat")
ax.set_ylabel("unsere Abfragen")


def note(fg):
    ax.text(1.5, 6000, f"{fmt_num(k)} Videos ({fmt_pct(100*k/n_all, 1)}): öfter abgefragt als angesehen",
            color=COLORS["accent"], fontsize=14, va="center")
    ax.annotate(f"{fmt_num(ex.polls, 0)} Abfragen, {fmt_num(ex.max_views)} Aufrufe\n({short_channel(ex.channel)})",
                (ex.max_views, ex.polls), xytext=(1.5, 150), color=COLORS["fg"], fontsize=12,
                arrowprops=dict(arrowstyle="-", color=COLORS["fg"], lw=1))


save(f, "M-scale", "oefter-abgefragt-als-angesehen",
     "Öfter nachgeschaut als angesehen",
     f"Ein Punkt je Video ({fmt_num(len(df))} Videos mit Aufrufen, ohne die im Kiosk ausgeblendeten Kanäle): Zahl unserer Abfragen gegen die höchste Aufrufzahl, "
     "beide Achsen logarithmisch. Orange: mehr Abfragen als Aufrufe. 25.05.–18.10.2026.",
     annotate=note, data=df)
