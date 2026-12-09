# C075: mean words on long-form thumbnails per visible channel (>= 30 long-form), plus the share without any text
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_num, fmt_pct, short_channel, COLORS, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter

con = db()
d = con.sql(f"""
select c.title as ch, count(*) as n, avg((t.data->>'$.textWords')::int) as woerter,
       avg(((t.data->>'$.textWords')::int = 0)::int) as ohne_text
from thumbnail_features t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
where not v.is_short and v.channel_id not in {HIDDEN_SQL}
group by 1 having count(*) >= 30 order by woerter""").df()
print(d.to_string())

f, ax = fig(12, 10)
d["label"] = d.ch.map(short_channel)
col = [COLORS["accent"] if c == "Aber Einfach" else COLORS["second"] if c == "SmarthomeAssistent" else COLORS["muted"] for c in d.ch]
ax.barh(d.label, d.woerter, color=col, height=0.7)
ax.set_xlabel("Wörter pro Thumbnail (Mittel, lange Videos)")
ax.set_xticks(range(0, 21, 5)); ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.tick_params(axis="y", length=0, labelsize=12)
ax.margins(y=0.01); ax.set_axisbelow(True)

def note(f_):
    for c, colr in (("Aber Einfach", COLORS["accent"]), ("SmarthomeAssistent", COLORS["second"])):
        i = list(d.ch).index(c); r = d.iloc[i]
        ax.text(r.woerter + 0.2, i, f"{fmt_num(r.woerter, 1)} Wörter, {fmt_pct(r.ohne_text * 100)} ohne Text",
                va="center", fontsize=13, color=colr)

save(f, "C-thumbnails", "woerter-je-kanal", "Viel Text, kein Text",
     "Mittlere Zahl der erkannten Wörter auf den langen Thumbnails je Kanal (ab 30 langen Videos). Aber Einfach 18,2 Wörter, SmarthomeAssistent 1,1 Wörter und zwei Drittel ganz ohne Text.",
     annotate=note, data=d[["ch", "n", "woerter", "ohne_text"]])
