"""J051: share of collected comments (top-level and replies) that carry a creator heart.
Channels with at least 1000 collected comments, kiosk-hidden channels removed."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from _bars import hbar, label
from chartstyle import db, save, fmt_num, fmt_pct, COLORS, HIDDEN_SQL

con = db()
df = con.sql(f"""
select ch.title, (a.data->>'$.totalComments')::int total, (a.data->>'$.heartedCount')::int hearted,
  round(100.0*hearted/total, 1) hearted_pct
from analysis_comments_channel a join channels ch on ch.id=a.channel_id
where a.channel_id not in {HIDDEN_SQL} and (a.data->>'$.totalComments')::int >= 1000
order by hearted_pct desc""").df()
print(df.to_string())
subj = df[df.title == "Smartzeug"].iloc[0]
low = df.iloc[-1]
fl = df[df.title == "Flotomation | Flo"].iloc[0]
f, ax, pos = hbar(df, "hearted_pct", accent=[subj.title, fl.title], second=[low.title],
                  xlabel="Anteil der gesammelten Kommentare mit Herz vom Creator",
                  fmt=lambda x, *_: fmt_pct(x, 0), xpad=1.4)


def ann(f):
    label(ax, pos[subj.title], subj.hearted_pct, fmt_pct(subj.hearted_pct, 1))
    label(ax, pos[fl.title], fl.hearted_pct, fmt_pct(fl.hearted_pct, 1) + ", fast jeder zweite")
    label(ax, pos[low.title], low.hearted_pct,
          f"{fmt_pct(low.hearted_pct, 1)}, etwa jeder {round(low.total / low.hearted)}.", COLORS["second"])


save(f, "J-comments", "herz-vom-creator", "Kommentare mit Herz vom Creator",
     f"Anteil der gesammelten Kommentare, die ein Herz vom Creator tragen. {fl.title} {fmt_pct(fl.hearted_pct, 1)}, {subj.title} {fmt_pct(subj.hearted_pct, 1)}, "
     f"{low.title} {fmt_pct(low.hearted_pct, 1)}. Kanäle mit mindestens 1.000 gesammelten Kommentaren.",
     annotate=ann, data=df)
