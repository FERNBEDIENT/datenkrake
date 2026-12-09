# D135: first word of long-form videos (analysis_video opener, sound-tag words removed, >= 300 tokens).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/D-language/scripts")
from _lang import *
from chartstyle import fig, save

con = db()
df = con.execute(f"""
with o as (
  select v.channel_id,
         list_filter(string_split_regex(trim(regexp_replace(lower(a.data->>'$.opener'), '[^a-zäöüß0-9 ]', '', 'g')), '\s+'),
                     x -> x not in ('musik', 'applaus', 'gelächter', '')) as w
  from analysis_video a join videos v on v.id = a.video_id
  where not v.is_short and (a.data->>'$.tokenCount')::int >= 300 and v.channel_id not in {HIDDEN_SQL})
select w[1] as erstes_wort, count(*) as videos, 100.0 * count(*) / sum(count(*)) over () as anteil_pct,
       count(distinct channel_id) as kanaele
from o group by 1 order by 2 desc""").df()
total = int(df.videos.sum())
top = df.head(10).copy()
top["label"] = "„" + top.erstes_wort.str.capitalize() + "“"
colors = [COLORS["accent"] if w == "hallo" else COLORS["muted"] for w in top.erstes_wort]
f, ax = fig()
pos = rank_bars(ax, list(top.label), list(top.anteil_pct), colors, fmt=lambda v: fmt_pct(v, 0),
                xlabel="Anteil der langen Videos, die mit diesem Wort beginnen")
label_color(ax, {"„Hallo“": COLORS["accent"]})

def annotate(f_):
    r = top.iloc[0]
    ax.text(r.anteil_pct + 0.4, pos["„Hallo“"], f"jedes vierte Video, {int(r.kanaele)} Kanäle",
            va="center", fontsize=14, fontweight="bold", color=COLORS["accent"])
ax.set_xlim(0, 32)
save(f, "D-language", "hallo-zum-anfang", "Hallo zum Anfang",
     "Das erste gesprochene Wort langer Videos laut Transkript (meist automatische Untertitel), die zehn häufigsten.",
     annotate=annotate, data=df.head(30).round(1))
print(total, top.head(3).to_string())
