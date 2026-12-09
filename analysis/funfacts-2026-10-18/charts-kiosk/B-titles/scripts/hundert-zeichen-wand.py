# B005: the most common long-form title length is exactly YouTube's maximum of 100 characters.
# Kiosk channels only. Titles with "@" left out (the API renders @handles as display names).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/B-titles/scripts")
from _b import *

con = db()
def lengths(hidden):
    w = "" if hidden else f"and v.channel_id not in {HIDDEN_SQL}"
    return con.execute(f"""select length(v.title) as chars, count(*) as videos,
        count(*) filter (where c.title = 'smartrev') as smartrev, count(distinct v.channel_id) as channels
        from videos v join channels c on c.id = v.channel_id
        where v.title not like '%@%' and not v.is_short {w} group by 1 order by 1""").df()
a, d = lengths(True), lengths(False)
print("all 47 top:", a.nlargest(3, "videos")[["chars", "videos"]].values.tolist())
print("kiosk top:", d.nlargest(4, "videos")[["chars", "videos"]].values.tolist())
ch100 = con.execute(f"""select count(distinct channel_id) from videos where title not like '%@%' and not is_short
    and length(title) = 100 and channel_id not in {HIDDEN_SQL}""").fetchone()[0]
print("kiosk channels with a long-form title at 100:", ch100, "| smartrev at 100:", int(d.loc[d.chars == 100, "smartrev"].iloc[0]))
d = d.set_index("chars").reindex(range(1, 101), fill_value=0).reset_index()[["chars", "videos", "smartrev"]]

f, ax = fig()
col = [COLORS["accent"] if c == 100 else COLORS["muted"] for c in d.chars]
ax.bar(d.chars, d.videos, width=0.85, color=col)
ax.set_xlim(0, 104); ax.set_xlabel("Titellänge in Zeichen"); ax.set_ylabel("Lange Videos")
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: f"{int(x)}"))
num_axis(ax.yaxis)
top = int(d.loc[d.chars == 100, "videos"].iloc[0]); nxt = d[d.chars < 100].nlargest(1, "videos").iloc[0]

def annotate(f_):
    ax.annotate(f"100 Zeichen, das Maximum: {fmt_num(top)} Videos", xy=(100, top), xytext=(62, top * 1.12),
                color=COLORS["fg"], fontsize=14, arrowprops=dict(arrowstyle="-", color=COLORS["muted"]))
    ax.annotate(f"{int(nxt.chars)} Zeichen: {fmt_num(int(nxt.videos))}", xy=(nxt.chars, nxt.videos), xytext=(28, nxt.videos * 1.05),
                color=COLORS["muted"], fontsize=13, arrowprops=dict(arrowstyle="-", color=COLORS["muted"]))
    ax.set_ylim(0, top * 1.25)

ax.set_ylim(0, top * 1.25)
save(f, THEME, "hundert-zeichen-wand", "Die häufigste Titellänge ist genau das Maximum",
     "Anzahl langer Videos (keine Shorts) je exakter Titellänge in Zeichen, 1 bis 100; die Säule bei 100 Zeichen, "
     "dem Maximum von YouTube, ist die höchste. Titel mit @-Erwähnung ausgelassen. Aktuelle Titel.",
     annotate=annotate, data=d)
