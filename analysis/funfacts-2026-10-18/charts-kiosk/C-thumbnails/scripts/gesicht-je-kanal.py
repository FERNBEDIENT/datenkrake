# C029: share of long-form thumbnails with a detected face, per visible channel (>= 30 long-form)
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_pct, short_channel, COLORS, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter

con = db()
q = f"""from thumbnail_features t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
where v.channel_id not in {HIDDEN_SQL}"""
d = con.sql(f"""select c.title as ch, count(*) as n, sum(((t.data->>'$.faces')::int > 0)::int) as with_face,
avg(((t.data->>'$.faces')::int > 0)::int) as face_share {q} and not v.is_short group by 1 having count(*) >= 30 order by face_share""").df()
tot = con.sql(f"select avg(((t.data->>'$.faces')::int > 0)::int) {q}").fetchone()[0]
print(d.to_string()); print("all thumbnails", tot)

f, ax = fig(12, 10)
d["label"] = d.ch.map(short_channel)
col = [COLORS["accent"] if c == "T-Flow Smart Home" else COLORS["second"] if c == "Aber Einfach" else COLORS["muted"] for c in d.ch]
ax.barh(d.label, d.face_share * 100, color=col, height=0.7)
ax.set_xlim(0, 100)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x)))
ax.set_xlabel("Lange Videos mit Gesicht im Thumbnail")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.tick_params(axis="y", length=0, labelsize=12)
ax.margins(y=0.01); ax.set_axisbelow(True)

def note(f_):
    for c in ("T-Flow Smart Home", "Aber Einfach"):
        i = list(d.ch).index(c); r = d.iloc[i]
        ax.text(r.face_share * 100 + 1, i, fmt_pct(r.face_share * 100), va="center", fontsize=13,
                color=COLORS["accent"] if c == "T-Flow Smart Home" else COLORS["second"])
    ax.axvline(tot * 100, color=COLORS["fg"], lw=0.9, ls="--")
    ax.text(tot * 100 + 1, 4, f"alle Thumbnails, auch Shorts: {fmt_pct(tot * 100)}", fontsize=13, color=COLORS["fg"], va="center",
            bbox=dict(facecolor=COLORS["bg"], edgecolor="none", pad=2))

save(f, "C-thumbnails", "gesicht-je-kanal", "Gesicht oder kein Gesicht",
     f"Anteil der langen Videos mit erkanntem Gesicht im Thumbnail, je Kanal (ab 30 langen Videos). T-Flow Smart Home 98 %, Aber Einfach 5,0 %, über alle Thumbnails {fmt_pct(tot * 100)}.",
     annotate=note, data=d[["ch", "n", "with_face", "face_share"]])
