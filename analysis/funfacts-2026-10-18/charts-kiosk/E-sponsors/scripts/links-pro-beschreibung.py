"""E084, kiosk edition. Median number of http(s) links in the current description of long-form
videos (not is_short), visible channels with at least 30 such videos; record video overall."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/E-sponsors/scripts")
from _common import *

c = db()
c.execute("""create temp table d as select video_id, arg_max(description, last_seen_at) descr from video_descriptions group by 1""")
g = c.execute(f"""
select ch.title channel, count(*) n, median(len(regexp_extract_all(descr, 'https?://\S+'))) median_links
from d join videos v on v.id = d.video_id join channels ch on ch.id = v.channel_id
where not v.is_short and {VIS} group by 1 having count(*) >= 30 order by median_links desc""").df()
for f_ in ["", f"where {VIS}"]:
    print("descriptions, median links:", c.execute(f"""select count(*), median(len(regexp_extract_all(descr, 'https?://\S+')))
        from d join videos v on v.id = d.video_id {f_}""").fetchone())
rec = c.execute(f"""select d.video_id, ch.title channel, v.title video_title, len(regexp_extract_all(descr, 'https?://\S+')) links
 from d join videos v on v.id = d.video_id join channels ch on ch.id = v.channel_id where {VIS} order by links desc limit 3""").df()
print(rec.to_string()); print(g.head(5).to_string())
med_all = c.execute(f"select median(len(regexp_extract_all(descr, 'https?://\S+'))) from d join videos v on v.id = d.video_id where {VIS}").fetchone()[0]

t = g.head(15).iloc[::-1]
JAN = "Jan Pörtner - Smart Home | Heimnetzwerk | Technik"
f, ax = fig()
cols = [COLORS["accent"] if ch == JAN else COLORS["muted"] for ch in t.channel]
ax.barh([short_channel(ch) for ch in t.channel], t.median_links, color=cols)
num_axis(ax.xaxis); ax.set_xlabel("Links pro Videobeschreibung (Median, lange Videos)")
hbar_style(ax)

def annotate(fig_):
    ax.axvline(med_all, color=COLORS["muted"], lw=1, ls="--")
    ax.text(med_all + 0.8, len(t) - 0.15, f"alle Beschreibungen: {fmt_num(med_all)}", fontsize=13, va="center"); ax.set_ylim(-0.6, len(t) + 0.3)
    i = list(t.channel).index(JAN)
    ax.text(t.median_links.iloc[i] + 0.8, i, f"{fmt_num(t.median_links.iloc[i])}, Rekord {fmt_num(rec.links[0])} in einem Video",
            va="center", fontsize=13)
    ax.set_xlim(0, t.median_links.max() * 1.6)

save(f, THEME, "links-pro-beschreibung", "56 Links pro Beschreibung",
     f"Median der Links in der aktuellen Beschreibung langer Videos, die 15 Kanäle mit den meisten Links (Kanäle mit mindestens "
     f"30 langen Videos). Über alle {fmt_num(c.execute(f'select count(*) from d join videos v on v.id = d.video_id where {VIS}').fetchone()[0])} "
     f"Beschreibungen sind es {fmt_num(med_all)}. Rekord: {fmt_num(rec.links[0])} Links in „{rec.video_title[0]}“ ({rec.video_id[0]}).",
     annotate=annotate, data=g)
