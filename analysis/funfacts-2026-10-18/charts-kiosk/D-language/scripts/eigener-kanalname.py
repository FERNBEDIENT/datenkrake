# D138: share of long-form videos whose transcript contains the channel's own name (spaces removed; channels whose
# names are not ordinary words, ASR spellings checked by hand in D-language/sql/14_says_own_name.sql).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/D-language/scripts")
from _lang import *
from chartstyle import fig, save

con = db()
df = con.execute(f"""
with names(title, pat) as (values
  ('Alles Automatisch', 'allesautomatisch'), ('Stecker Checker', 'steckerchecker'), ('SmartHütte', 'smarthütte'),
  ('Smartzeug', 'smartzeug'), ('SmartHomeFox', 'smarthomefox'), ('simon42', 'simon42'),
  ('Techpool', 'techpool'), ('Tristans Smartes Heim', 'smartesheim'), ('Spiel und Zeug', 'spielundzeug')),
txt as (
  select v.id, v.channel_id, regexp_replace(lower(string_agg(s.text, ' ')), '[^a-zäöüß0-9]', '', 'g') as t
  from transcript_segments s join videos v on v.id = s.video_id join channels c on c.id = v.channel_id
  where not v.is_short and c.title in (select title from names) and v.channel_id not in {HIDDEN_SQL} group by 1, 2)
select n.title as channel, count(*) as lange_videos, count(*) filter (where regexp_matches(t, n.pat)) as mit_eigenem_namen
from txt join channels c on c.id = txt.channel_id join names n on n.title = c.title group by 1""").df()
df["anteil_pct"] = 100 * df.mit_eigenem_namen / df.lange_videos
df = df.sort_values("anteil_pct", ascending=False).reset_index(drop=True)
subj = "Alles Automatisch"
colors = [COLORS["accent"] if c == subj else COLORS["muted"] for c in df.channel]
f, ax = fig()
pos = rank_bars(ax, list(df.channel), list(df.anteil_pct), colors, fmt=lambda v: fmt_pct(v, 0),
                xlabel="Anteil der langen Videos, in denen der eigene Kanalname fällt")
label_color(ax, {subj: COLORS["accent"]})
ax.set_xlim(0, 112)

def annotate(f_):
    for name in df.channel:
        r = df[df.channel == name].iloc[0]
        ax.text(r.anteil_pct + 1, pos[name], f"{int(r.mit_eigenem_namen)} von {int(r.lange_videos)}", ha="left", va="center",
                fontsize=13, fontweight="bold" if name == subj else "normal", color=COLORS["accent"] if name == subj else COLORS["fg"])

save(f, "D-language", "eigener-kanalname", "Den eigenen Namen sagen",
     "Anteil der langen Videos, in deren Transkript der eigene Kanalname vorkommt; nur Kanäle, deren Name kein Alltagswort ist.",
     annotate=annotate, data=df.round(1))
print(df.to_string())
