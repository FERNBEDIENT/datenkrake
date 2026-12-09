"""J108: share of collected comments containing a question mark, per channel.
Channels with at least 1000 collected comments, kiosk-hidden channels removed."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from _bars import hbar, label
from chartstyle import db, save, fmt_num, fmt_pct, COLORS, HIDDEN_SQL

con = db()
df = con.sql(f"""
select ch.title, (a.data->>'$.totalComments')::int total,
  round((a.data->>'$.questionRate')::double, 1) question_pct,
  round((a.data->>'$.intentsRatePer100.howToQuestion')::double, 2) howto_per_100
from analysis_comments_channel a join channels ch on ch.id=a.channel_id
where a.channel_id not in {HIDDEN_SQL} and (a.data->>'$.totalComments')::int >= 1000
order by question_pct desc""").df()
print(df.to_string())
print("median how-to per 100:", df.howto_per_100.median(), "median question pct:", df.question_pct.median())
top = df.iloc[0]
med = df.question_pct.median()
f, ax, pos = hbar(df, "question_pct", accent=[top.title], xlabel="Anteil der gesammelten Kommentare mit Fragezeichen",
                  fmt=lambda x, *_: fmt_pct(x, 0), ref=med, xpad=1.3)


def ann(f):
    label(ax, pos[top.title], top.question_pct, fmt_pct(top.question_pct, 1) + ", jeder dritte")
    ax.text(med + 0.4, 1.5, f"Median {fmt_pct(med, 1)}", color=COLORS["fg"], fontsize=12, alpha=0.8)


save(f, "J-comments", "fragen-anteil", "Fragen in den Kommentaren",
     f"Anteil der gesammelten Kommentare mit Fragezeichen. {top.title} {fmt_pct(top.question_pct, 1)}, Median der Kanäle {fmt_pct(med, 1)}. "
     f"Kanäle mit mindestens 1.000 gesammelten Kommentaren; die Antworten der Creator zählen im Nenner mit.",
     annotate=ann, data=df)
