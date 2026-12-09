"""J110: share of comment likes held by the 10 % most-liked comments (paretoTopDecilePctOfLikes),
median per channel over videos with >= 50 analysed comments; channels with >= 10 such videos shown.
analysis_comments_video is an older subset (mostly generated May/June 2026). Kiosk-hidden channels removed."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from matplotlib.ticker import FuncFormatter
from chartstyle import db, save, fig, fmt_pct, short_channel, COLORS, HIDDEN_SQL

con = db()
q = f"""from analysis_comments_video a join videos v on v.id=a.video_id join channels ch on ch.id=v.channel_id
where (a.data->>'$.commentCount')::int >= 50 and v.channel_id not in {HIDDEN_SQL}"""
pooled = con.sql(f"select count(*) n, count(distinct v.channel_id) ch, median((a.data->>'$.paretoTopDecilePctOfLikes')::double) med {q}").df()
print(pooled.to_string())
per = con.sql(f"""select ch.title, count(*) videos, round(median((a.data->>'$.paretoTopDecilePctOfLikes')::double), 1) median_pct
{q} group by 1 order by median_pct""").df()
chan_med = per.median_pct.median()
print(per.to_string()); print("median of channel medians:", chan_med, "over", len(per), "channels")
df = per[per.videos >= 10].reset_index(drop=True)

f, ax = fig(12, 6.75)
cols = [COLORS["accent"] if t == "Spiel und Zeug" else COLORS["second"] if t == "Steuer dein Leben" else COLORS["muted"] for t in df.title]
ax.scatter(df.median_pct, range(len(df)), s=140, color=cols, zorder=3)
for i, v in enumerate(df.median_pct):
    ax.plot([0, v], [i, i], color=COLORS["grid"], lw=1.5, zorder=1)
ax.set_yticks(range(len(df)))
ax.set_yticklabels([short_channel(t) for t in df.title])
ax.set_xlim(0, 100)
ax.set_ylim(-0.7, len(df) - 0.3)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))
ax.set_xlabel("Anteil der Kommentar-Likes bei den 10 % meistgelikten Kommentaren (Median der Videos)")


def ann(f):
    ax.axvline(chan_med, color=COLORS["fg"], lw=1, ls="--", alpha=0.6)
    ax.text(chan_med + 1, -0.45, f"typischer Kanal: {fmt_pct(chan_med, 0)}", color=COLORS["fg"], fontsize=12, alpha=0.85)
    for t, c in [("Spiel und Zeug", COLORS["accent"]), ("Steuer dein Leben", COLORS["second"])]:
        r = df[df.title == t].iloc[0]; i = df.index[df.title == t][0]
        ax.text(r.median_pct + 2, i, fmt_pct(r.median_pct, 0), va="center", color=c, fontsize=13)


save(f, "J-comments", "like-konzentration", "Wer die Kommentar-Likes bekommt",
     f"Anteil der Kommentar-Likes, den die 10 % meistgelikten Kommentare eines Videos bekommen, Median je Kanal. "
     f"Videos mit mindestens 50 analysierten Kommentaren, Kanäle mit mindestens 10 solchen Videos; die Analysen stammen überwiegend aus Mai und Juni 2026. "
     f"Typischer Kanal {fmt_pct(chan_med, 0)}, Spiel und Zeug {fmt_pct(df[df.title == 'Spiel und Zeug'].median_pct.iloc[0], 0)}.",
     annotate=ann, data=df)
