# D034: share of haus:automation long-form videos per year that open with "hallo und herzlich willkommen".
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/D-language/scripts")
from _lang import *
from chartstyle import fig, save

con = db()
df = con.execute(f"""
with o as (
  select year(v.published_at) as jahr,
         list_filter(string_split_regex(trim(regexp_replace(lower(a.data->>'$.opener'), '[^a-zäöüß0-9 ]', '', 'g')), '\s+'),
                     x -> x not in ('musik', 'applaus', 'gelächter', '')) as w
  from analysis_video a join videos v on v.id = a.video_id join channels c on c.id = v.channel_id
  where not v.is_short and (a.data->>'$.tokenCount')::int >= 300 and c.title = 'haus:automation'
    and v.channel_id not in {HIDDEN_SQL})
select jahr, count(*) as videos,
       count(*) filter (where array_to_string(w[1:4], ' ') = 'hallo und herzlich willkommen') as mit_begruessung
from o where jahr >= 2017 group by 1 order by 1""").df()
df["anteil_pct"] = 100 * df.mit_begruessung / df.videos
f, ax = fig()
ax.set_axisbelow(True)
cols = [COLORS["accent"] if j >= 2025 else COLORS["muted"] for j in df.jahr]
ax.bar(df.jahr, df.anteil_pct, color=cols, width=0.7)
ax.set_ylim(0, 115)
ax.set_xticks(df.jahr)
ax.set_xticklabels([str(j) for j in df.jahr])
ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: fmt_pct(v, 0)))
ax.set_ylabel("Videos mit „Hallo und herzlich willkommen“")

old = df[df.jahr <= 2024]; new = df[df.jahr >= 2025]
def annotate(f_):
    ax.text(2020.5, 105, f"2017–2024: {fmt_num(int(old.mit_begruessung.sum()))} von {fmt_num(int(old.videos.sum()))}",
            ha="center", fontsize=14, color=COLORS["fg"])
    ax.text(2025.5, 14, f"seit 2025:\n{int(new.mit_begruessung.sum())} von {int(new.videos.sum())}",
            ha="center", fontsize=14, fontweight="bold", color=COLORS["accent"])

save(f, "D-language", "hallo-und-herzlich-willkommen-weg", "haus:automation sagt nicht mehr Hallo",
     "Anteil der langen Videos von haus:automation je Jahr, deren Transkript mit „Hallo und herzlich willkommen“ beginnt (automatische Untertitel).",
     annotate=annotate, data=df.round(1))
print(df.to_string())
