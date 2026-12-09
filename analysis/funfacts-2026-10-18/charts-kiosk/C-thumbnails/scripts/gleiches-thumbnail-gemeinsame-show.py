# C026: near-identical long-form thumbnails across two visible channels (phash Hamming <= 2, low-structure
# hashes dropped, as in C-thumbnails/sql/05_cross_channel_twins.sql), grouped by the joint format behind them.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_num, COLORS, HIDDEN_SQL
import re

con = db()
con.execute(f"""
create temp table lf as
select v.id, v.channel_id, c.title as ch, v.title, ('0x' || t.source_phash)::UBIGINT as h
from thumbnail_features t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
where not v.is_short and v.channel_id not in {HIDDEN_SQL}
  and (select count(distinct substr(t.source_phash, 2*i + 1, 2)) from range(8) r(i)) >= 4""")
p = con.sql("""
select a.id as id_a, b.id as id_b, a.ch as ch_a, b.ch as ch_b, a.title as title_a, b.title as title_b, bit_count(xor(a.h, b.h)) as hd
from lf a join lf b on a.id < b.id and a.channel_id <> b.channel_id
where bit_count(xor(a.h, b.h)) <= 2""").df()

def fmt(r):
    t = (r.title_a + " " + r.title_b).lower(); chs = {r.ch_a, r.ch_b}
    if re.search(r"showcase|community vorstellung|youtuber aus der", t): return "Home Assistant Community Showcase"
    if chs <= {"Smartzeug", "Steuer dein Leben", "Tristans Smartes Heim"}: return "Smart Home Squad"
    if chs == {"verdrahtet", "haus:automation"}: return "Smart Home Podcast (2018)"
    if chs == {"verdrahtet", "simon42"}: return "TechTumult"
    return "kein gemeinsames Format"
p["format"] = p.apply(fmt, axis=1)
d = p.groupby("format").size().rename("pairs").reset_index()
order = ["Smart Home Squad", "Smart Home Podcast (2018)", "TechTumult", "Home Assistant Community Showcase", "kein gemeinsames Format"]
d = d.set_index("format").reindex(order).fillna(0).astype(int).reset_index()
print(d, len(p))
# check the 'no joint format' pairs by hand
print(p[p.format == "kein gemeinsames Format"][["ch_a", "title_a", "ch_b", "title_b", "hd"]].to_string())

f, ax = fig(12, 5.5)
y = d.iloc[::-1]
ax.barh(y.format, y.pairs, color=[COLORS["muted"] if x == "kein gemeinsames Format" else COLORS["accent"] for x in y.format], height=0.6)
ax.set_xlabel("Paare fast gleicher Thumbnails aus zwei Kanälen")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.tick_params(axis="y", length=0)
ax.set_axisbelow(True)
joint = int(d.pairs[d.format != "kein gemeinsames Format"].sum())

def note(f_):
    for i, r in enumerate(y.itertuples()):
        ax.text(r.pairs + 0.8, i, fmt_num(r.pairs), va="center", fontsize=13, color=COLORS["fg"])
    ax.text(0.98, 0.08, f"{joint} von {len(p)} Paaren sind eine gemeinsame Sendung", transform=ax.transAxes,
            ha="right", fontsize=14, color=COLORS["accent"])

save(f, "C-thumbnails", "gleiches-thumbnail-gemeinsame-show", "Gleiches Thumbnail, gemeinsame Sendung",
     f"Paare langer Videos aus zwei verschiedenen Kanälen mit fast gleichem Thumbnail (phash, höchstens 2 Bit Abstand), nach dem Format dahinter. {joint} von {len(p)} Paaren gehören zu einem gemeinsamen Podcast oder zum Community-Showcase.",
     annotate=note, data=p.drop(columns=[]))
