"""M167: per channel, videos we hold minus the channel's latest video_count from YouTube.
Kiosk channels only (39). Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, COLORS, fmt_num, short_channel, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter, MaxNLocator

c = db()
df = c.execute(f"""
  with l as (select channel_id, arg_max(video_count, observed_at) as yt_count from channel_stats
             where channel_id not in {HIDDEN_SQL} group by 1),
  h as (select channel_id, count(*) as held from videos where channel_id not in {HIDDEN_SQL} group by 1)
  select ch.title as channel, yt_count, held, held - yt_count as diff
  from l join h using (channel_id) join channels ch on ch.id = l.channel_id""").df()
df["channel"] = df.channel.map(short_channel)
df = df.sort_values(["diff", "held"]).reset_index(drop=True)
ok, exact, short = int((df["diff"] >= 0).sum()), int((df["diff"] == 0).sum()), int((df["diff"] < 0).sum())
print(int(df.yt_count.sum()), "listed,", int(df.held.sum()), "held;", ok, "complete or more,", exact, "exact,", short, "short")
print(df[df["diff"] != 0].to_string(index=False))

f, ax = fig(12, 11)
col = [COLORS["neg"] if d < 0 else COLORS["accent"] if d == 0 else COLORS["second"] for d in df["diff"]]
ax.hlines(range(len(df)), 0, df["diff"], color=COLORS["muted"], lw=1)
ax.scatter(df["diff"], range(len(df)), color=col, s=55, zorder=3)
ax.axvline(0, color=COLORS["muted"], lw=1)
ax.set_yticks(range(len(df))); ax.set_yticklabels(df.channel, fontsize=11)
ax.set_ylim(-0.7, len(df) - 0.3)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
ax.xaxis.set_major_locator(MaxNLocator(integer=True))
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
ax.set_xlabel("Videos bei uns minus Videos laut YouTube")


def note(fg):
    x = ax.get_xlim()[1]
    ax.text(x, len(df) * 0.45, f"{exact} von {len(df)} Kanälen:\nauf das Video genau", ha="right",
            color=COLORS["accent"], fontsize=14)
    ax.text(x, len(df) * 0.3, f"bei {short} Kanal fehlen uns Videos" if short == 1 else f"bei {short} Kanälen fehlen uns Videos",
            ha="right", color=COLORS["neg"], fontsize=14)


save(f, "M-scale", "fast-jedes-video",
     "Wir haben praktisch jedes Video",
     f"Je Kanal ({len(df)} Kanäle, ohne die im Kiosk ausgeblendeten): Zahl der Videos in der Datenkrake minus die zuletzt von YouTube gemeldete Videozahl. "
     "Snapshot 18.10.2026.",
     annotate=note, data=df)
