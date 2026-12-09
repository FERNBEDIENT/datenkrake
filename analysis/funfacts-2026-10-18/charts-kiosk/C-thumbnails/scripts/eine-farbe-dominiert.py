# C133: thumbnails where one colour covers more than half the image (dominant[0].frac > 0.5), long-form, per visible channel
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_pct, fmt_num, short_channel, COLORS, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter

con = db()
base = f"""from thumbnail_features t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
where v.channel_id not in {HIDDEN_SQL}"""
mono = "((t.data->'$.dominant'->0->>'$.frac')::double > 0.5)"
d = con.sql(f"""select c.title as ch, count(*) as n, count(*) filter (where {mono}) as eine_farbe, avg({mono}::int) as anteil
{base} and not v.is_short group by 1 having count(*) >= 30 order by anteil""").df()
tot = con.sql(f"select count(*), count(*) filter (where {mono}), avg({mono}::int), avg({mono}::int) filter (where not v.is_short) {base}").fetchone()
print(d.to_string()); print("all", tot)

f, ax = fig(12, 10)
d["label"] = d.ch.map(short_channel)
ax.barh(d.label, d.anteil * 100, color=[COLORS["accent"] if c == "Meine smarte Welt" else COLORS["muted"] for c in d.ch], height=0.7)
ax.set_xlim(0, 60)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x)))
ax.set_xlabel("Lange Thumbnails, auf denen eine Farbe mehr als die Hälfte bedeckt")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.tick_params(axis="y", length=0, labelsize=12)
ax.margins(y=0.01); ax.set_axisbelow(True)

def note(f_):
    i = list(d.ch).index("Meine smarte Welt"); r = d.iloc[i]
    ax.text(r.anteil * 100 + 0.6, i, f"{fmt_pct(r.anteil * 100)} ({r.eine_farbe} von {r.n})", va="center", fontsize=13, color=COLORS["accent"])
    ax.axvline(tot[2] * 100, color=COLORS["fg"], lw=0.9, ls="--")
    ax.text(tot[2] * 100 + 0.6, 3, f"alle Thumbnails, auch Shorts: {fmt_pct(tot[2] * 100)}", fontsize=13, va="center",
            bbox=dict(facecolor=COLORS["bg"], edgecolor="none", pad=2))

save(f, "C-thumbnails", "eine-farbe-dominiert", "Eine Farbe für das halbe Bild",
     f"Anteil der langen Thumbnails je Kanal (ab 30 langen Videos), auf denen eine einzige Farbe mehr als die Hälfte der Fläche bedeckt. Über alle Thumbnails {fmt_pct(tot[2] * 100)}, Meine smarte Welt 55 %.",
     annotate=note, data=d[["ch", "n", "eine_farbe", "anteil"]])
