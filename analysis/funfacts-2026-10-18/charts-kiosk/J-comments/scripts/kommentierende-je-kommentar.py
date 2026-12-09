"""J154: distinct commenters per 100 audience comments (creator replies removed from the comments,
the creator removed from the commenters). Channels with at least 1000 collected comments, kiosk-hidden channels removed."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from _bars import hbar, label
from chartstyle import db, save, fmt_num, COLORS, HIDDEN_SQL

con = db()
df = con.sql(f"""
select ch.title, (a.data->>'$.totalComments')::int total, (a.data->>'$.creatorReplies')::int creator_replies,
  total - creator_replies audience_comments, (a.data->>'$.uniqueCommenters')::int unique_commenters,
  round(100.0*(unique_commenters-1)/audience_comments, 1) commenters_per_100,
  round(audience_comments/(unique_commenters-1), 2) comments_per_commenter
from analysis_comments_channel a join channels ch on ch.id=a.channel_id
where a.channel_id not in {HIDDEN_SQL} and (a.data->>'$.totalComments')::int >= 1000
order by commenters_per_100 desc""").df()
print(df.to_string())
top, low = df.iloc[0], df.iloc[-1]
f, ax, pos = hbar(df, "commenters_per_100", accent=[low.title], second=[top.title],
                  xlabel="Verschiedene Kommentierende je 100 Kommentare der Zuschauer", xpad=1.45)


def ann(f):
    label(ax, pos[low.title], low.commenters_per_100, f"{fmt_num(low.comments_per_commenter)} Kommentare pro Person")
    label(ax, pos[top.title], top.commenters_per_100, f"{fmt_num(top.comments_per_commenter)} pro Person", COLORS["second"])


save(f, "J-comments", "kommentierende-je-kommentar", "Wer kommentiert wie oft",
     f"Verschiedene Kommentierende je 100 Kommentare der Zuschauer, ohne die Antworten des Creators. Weniger heißt: dieselben Leute kommen wieder. "
     f"{low.title} {fmt_num(low.commenters_per_100)}, {top.title} {fmt_num(top.commenters_per_100)}. "
     f"Kanäle mit mindestens 1.000 gesammelten Kommentaren.",
     annotate=ann, data=df)
