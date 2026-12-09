"""J004: how often the channel itself replies, per 100 top-level viewer comments (of the comments we collected).
Channels with at least 1000 collected comments, kiosk-hidden channels removed."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from _bars import hbar, label
from chartstyle import db, save, fmt_num, COLORS, HIDDEN_SQL

con = db()
df = con.sql(f"""
select ch.title,
  (a.data->>'$.totalComments')::int total,
  (a.data->>'$.fetchedReplies')::int replies,
  (a.data->>'$.creatorReplies')::int creator_replies,
  total - replies top_level,
  round(100.0*creator_replies/top_level, 1) creator_replies_per_100_top_level
from analysis_comments_channel a join channels ch on ch.id=a.channel_id
where a.channel_id not in {HIDDEN_SQL} and (a.data->>'$.totalComments')::int >= 1000
order by creator_replies_per_100_top_level desc""").df()
print(df.to_string()); print("channels >= 100:", (df.creator_replies_per_100_top_level >= 100).sum(), "of", len(df))

top, low = df.iloc[0], df.iloc[-1]
f, ax, pos = hbar(df, "creator_replies_per_100_top_level", accent=[top.title], second=[low.title],
                  xlabel="Antworten des Kanals je 100 Kommentare der Zuschauer (oberste Ebene)", ref=100, xpad=1.75)

def ann(f):
    label(ax, pos[top.title], top.creator_replies_per_100_top_level,
          f"{fmt_num(top.creator_replies)} Antworten auf {fmt_num(top.top_level)} Kommentare")
    label(ax, pos[low.title], low.creator_replies_per_100_top_level,
          f"{fmt_num(low.creator_replies_per_100_top_level)} je 100", COLORS["second"])
    ax.text(101, 2, "100: so viele Antworten wie Kommentare", color=COLORS["fg"], fontsize=12, alpha=0.8)

save(f, "J-comments", "kanal-antwortet-selbst",
     "Wie oft der Kanal selbst antwortet",
     f"Antworten des Kanals je 100 Kommentare der Zuschauer, von den Kommentaren, die wir gesammelt haben. "
     f"{top.title} antwortet {fmt_num(top.creator_replies_per_100_top_level)} Mal je 100 Kommentare, {low.title} {fmt_num(low.creator_replies_per_100_top_level)} Mal. "
     f"Kanäle mit mindestens 1.000 gesammelten Kommentaren.",
     annotate=ann, data=df)
