# D033: median words per minute per channel (long-form, >= 300 tokens, >= 120 s transcript, channels with >= 20 videos).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/D-language/scripts")
from _lang import *
from chartstyle import fig, save

con = db()
df = con.execute(f"""
with base as (
  select a.video_id, v.channel_id, (a.data->>'$.wordsPerMinute')::double as wpm
  from analysis_video a join videos v on v.id = a.video_id
  where not v.is_short and (a.data->>'$.tokenCount')::int >= 300 and (a.data->>'$.durationSeconds')::double >= 120
    and v.channel_id not in {HIDDEN_SQL})
select c.title as channel, count(*) as videos, median(b.wpm) as median_wpm
from base b join channels c on c.id = b.channel_id
group by 1 having count(*) >= 20 order by median_wpm desc""").df()
df["label"] = df.channel.map(short_channel)
fast, slow = "Techpool", "Meine smarte Welt"
colors = [COLORS["accent"] if c == fast else COLORS["second"] if c == slow else COLORS["muted"] for c in df.channel]
f, ax = fig(12, 13.5)
pos = rank_bars(ax, list(df.label), list(df.median_wpm), colors, xlabel="Wörter pro Minute (Median je Video)")
label_color(ax, {fast: COLORS["accent"], slow: COLORS["second"]})
ax.set_xlim(0, 240)

def annotate(f_):
    for name in (fast, slow):
        v = df.loc[df.channel == name, "median_wpm"].iloc[0]
        ax.text(v + 3, pos[short_channel(name)], fmt_num(round(v)), va="center", fontsize=14, fontweight="bold",
                color=COLORS["accent"] if name == fast else COLORS["second"])

save(f, "D-language", "doppelt-so-schnell", "Doppelt so schnell",
     "Median der gesprochenen Wörter pro Minute je Kanal, lange Videos mit Transkript (meist automatische Untertitel), Kanäle ab 20 Videos.",
     annotate=annotate, data=df[["channel", "videos", "median_wpm"]].round(1))
print(df.head(2).to_string(), df.tail(2).to_string())
