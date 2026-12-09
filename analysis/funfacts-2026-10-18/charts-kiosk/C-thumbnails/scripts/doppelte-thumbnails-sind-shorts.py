# C028: exact phash duplicates (current thumbnail shared with another visible video) are mostly Shorts
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_pct, fmt_num, COLORS, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter

con = db()
con.execute(f"""create temp view f as select v.id, v.channel_id, v.is_short, t.source_phash
from thumbnail_features t join videos v on v.id = t.video_id where v.channel_id not in {HIDDEN_SQL}""")
d = con.sql("""
select 'alle Thumbnails' as gruppe, count(*) as n, count(*) filter (where is_short) as shorts from f
union all
select 'Thumbnails mit exaktem Doppelgänger', count(*), count(*) filter (where is_short) from f
where source_phash in (select source_phash from f group by 1 having count(*) > 1)""").df()
d["shorts_share"] = d.shorts / d.n
print(d)
print(con.sql("select source_phash, count(*) n, count(distinct channel_id) ch, count(*) filter (where is_short) sh from f group by 1 order by n desc limit 1").df())

f, ax = fig(12, 4.5)
ax.barh(d.gruppe, d.shorts_share * 100, color=[COLORS["muted"], COLORS["accent"]], height=0.55)
ax.set_xlim(0, 100)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x)))
ax.set_xlabel("Anteil Shorts")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.tick_params(axis="y", length=0)
ax.set_axisbelow(True)

def note(f_):
    for i, r in d.iterrows():
        ax.text(r.shorts_share * 100 + 1, i, f"{fmt_pct(r.shorts_share * 100)}  ({fmt_num(r.shorts, 0)} von {fmt_num(r.n, 0)})",
                va="center", fontsize=13, color=COLORS["accent"] if i == 1 else COLORS["fg"])

save(f, "C-thumbnails", "doppelte-thumbnails-sind-shorts", "Doppelte Thumbnails sind meist Shorts",
     "Anteil Shorts unter allen Thumbnails und unter den Thumbnails, deren Bild-Hash (phash) exakt mit einem anderen Video übereinstimmt. Bei Shorts sieht der Hash oft nur den hellen Streifen zwischen zwei schwarzen Balken.",
     annotate=note, data=d)
