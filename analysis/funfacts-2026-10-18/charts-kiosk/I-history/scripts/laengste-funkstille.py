# I101: the longest gap between two consecutive public uploads, per channel (top 12). Kiosk channels.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/I-history/scripts")
from _i import *

con = db()
q = """with d as (select channel_id, id, published_at,
         lag(published_at) over (partition by channel_id order by published_at) prev from videos {w})
       select c.title as channel, max(date_diff('day', prev, published_at)) as tage
       from d join channels c on c.id = d.channel_id where prev is not null group by 1 order by 2 desc"""
a = con.execute(q.format(w="")).df()
g = con.execute(q.format(w=f"where channel_id not in {HIDDEN_SQL}")).df()
print("all 47 top3:", a.head(3).values.tolist()); print("kiosk top3:", g.head(3).values.tolist(), "channels", len(g))
g = g.head(12).iloc[::-1].reset_index(drop=True)
g["jahre"] = (g.tage / 365.25).round(1)

f, ax = fig(12, 7.5); ax.set_axisbelow(True)
col = [COLORS["accent"] if c == "Tristans Smartes Heim" else COLORS["muted"] for c in g.channel]
ax.barh(range(len(g)), g.tage, color=col, height=0.7)
ax.set_yticks(range(len(g))); ax.set_yticklabels([short_channel(c) for c in g.channel], fontsize=13)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
num_axis(ax.xaxis); ax.set_xlim(0, g.tage.max() * 1.12)
ax.set_xlabel("Längste Pause zwischen zwei Uploads, in Tagen")


def annotate(f_):
    i = len(g) - 1
    ax.text(g.tage[i] * 0.98, i, f"{fmt_num(g.tage[i])} Tage, fast 13 Jahre", ha="right", va="center", color=COLORS["bg"], fontsize=14)


out = g.assign(channel=g.channel.map(short_channel))
save(f, THEME, "laengste-funkstille", "Fast 13 Jahre zwischen erstem und zweitem Video",
     "Längste Pause zwischen zwei aufeinanderfolgenden öffentlichen Uploads je Kanal, die zwölf längsten, in Tagen. "
     "Bei Tristans Smartes Heim liegt sie zwischen dem ersten Video (2008) und dem zweiten (2021).", annotate=annotate, data=out)
