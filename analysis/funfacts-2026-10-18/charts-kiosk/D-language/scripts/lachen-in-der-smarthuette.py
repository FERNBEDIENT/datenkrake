# D079: "[Gelächter]" tags in the auto captions per channel; SmartHütte holds about half of them.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/D-language/scripts")
from _lang import *
from chartstyle import fig, save

con = db()
df = con.execute(f"""
with per_video as (
  select s.video_id, sum(len(regexp_extract_all(lower(s.text), '\[gelächter\]'))) as lach
  from transcript_segments s join videos v on v.id = s.video_id
  where v.channel_id not in {HIDDEN_SQL} group by 1)
select c.title as channel, count(*) as videos_mit_transkript, sum(lach)::int as gelaechter,
       count(*) filter (where lach > 0) as videos_mit_gelaechter,
       sum((a.data->>'$.durationSeconds')::double) / 3600 as stunden
from per_video p join videos v on v.id = p.video_id join channels c on c.id = v.channel_id
join analysis_video a on a.video_id = p.video_id
group by 1 order by gelaechter desc""").df()
total = df.gelaechter.sum()
df["anteil_pct"] = 100 * df.gelaechter / total
df["pro_stunde"] = df.gelaechter / df.stunden
top = df.head(12).copy()
top["label"] = top.channel.map(short_channel)
subj = "SmartHütte"
colors = [COLORS["accent"] if c == subj else COLORS["muted"] for c in top.channel]
f, ax = fig()
pos = rank_bars(ax, list(top.label), list(top.gelaechter), colors, xlabel="„[Gelächter]“ in den automatischen Untertiteln")
label_color(ax, {subj: COLORS["accent"]})

def annotate(f_):
    r = df.iloc[0]
    ax.text(r.gelaechter * 0.98, pos[subj], f"{fmt_pct(r.anteil_pct, 0)} aller Markierungen, aus {int(r.videos_mit_transkript)} Folgen",
            ha="right", va="center", fontsize=14, fontweight="bold", color=COLORS["bg"])

save(f, "D-language", "lachen-in-der-smarthuette", "Gelächter in der SmartHütte",
     "Wie oft YouTubes automatische Untertitel „[Gelächter]“ setzen, die zwölf Kanäle mit den meisten Markierungen.",
     annotate=annotate, data=df[["channel", "videos_mit_transkript", "videos_mit_gelaechter", "gelaechter", "anteil_pct", "pro_stunde"]].round(1))
print(total, df.head(3).to_string())
