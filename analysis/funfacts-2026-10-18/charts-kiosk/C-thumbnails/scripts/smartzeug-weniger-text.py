# C030: words on Smartzeug's long-form thumbnails per year, 2022 to 2026 (OCR textWords)
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_num, COLORS, HIDDEN_SQL

con = db()
d = con.sql(f"""
select extract(year from v.published_at)::int as jahr, count(*) as n,
       avg((t.data->>'$.textWords')::int) as woerter,
       avg((t.data->>'$.textWords')::int) filter (where (t.data->>'$.width')::int = 360) as woerter_360,
       count(*) filter (where (t.data->>'$.width')::int = 360) as n_360
from thumbnail_features t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
where c.title = 'Smartzeug' and not v.is_short and v.channel_id not in {HIDDEN_SQL}
group by 1 order by 1""").df()
print(d)

f, ax = fig()
ax.plot(d.jahr, d.woerter, color=COLORS["accent"], lw=2.5, marker="o", ms=8)
ax.set_ylim(0, 25); ax.set_xticks(d.jahr); ax.set_xticklabels([str(x) for x in d.jahr])
ax.set_ylabel("Wörter pro Thumbnail (Mittel, lange Videos)")
ax.set_axisbelow(True)

def note(f_):
    for _, r in d.iterrows():
        ax.text(r.jahr, r.woerter + 1.2, fmt_num(r.woerter, 1), ha="center", fontsize=14, color=COLORS["accent"])

save(f, "C-thumbnails", "smartzeug-weniger-text", "Smartzeug schreibt weniger aufs Thumbnail",
     f"Mittlere Zahl der erkannten Wörter auf den langen Thumbnails von Smartzeug je Jahr: {fmt_num(d.woerter.iloc[0], 1)} (2022) bis {fmt_num(d.woerter.iloc[-1], 1)} (2026).",
     annotate=note, data=d)
