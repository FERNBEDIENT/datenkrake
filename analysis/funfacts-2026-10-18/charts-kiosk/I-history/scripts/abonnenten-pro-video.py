# I104: subscribers per video (latest channel_stats row): SmartHuette has more videos than
# subscribers, simon42 the most subscribers per video. Kiosk channels, log scale.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/I-history/scripts")
from _i import *
from matplotlib.ticker import FixedLocator

con = db()
q = """with l as (select channel_id, arg_max(subscribers, observed_at) subs, arg_max(video_count, observed_at) vc
                  from channel_stats {w} group by 1),
       h as (select channel_id, round(sum(duration_s) / 3600.0, 1) stunden from videos group by 1)
       select c.title as channel, subs as abonnenten, vc as videos, subs / vc as abos_pro_video, stunden
       from l join h using (channel_id) join channels c on c.id = l.channel_id order by abos_pro_video"""
a = con.execute(q.format(w="")).df()
d = con.execute(q.format(w=f"where channel_id not in {HIDDEN_SQL}")).df()
print("all 47 ends:", a.iloc[[0, -1]].values.tolist()); print("kiosk ends:", d.iloc[[0, -1]].values.tolist(), "channels", len(d))

f, ax = fig(12, 12); ax.set_axisbelow(True)
col = [COLORS["accent"] if c == "SmartHütte" else COLORS["second"] if c == "simon42" else COLORS["muted"] for c in d.channel]
ax.barh(range(len(d)), d.abos_pro_video, color=col, height=0.72)
ax.set_xscale("log"); ax.set_xlim(0.3, 1500)
ax.xaxis.set_major_locator(FixedLocator([0.5, 1, 10, 100, 1000]))
ax.xaxis.set_minor_locator(FixedLocator([]))
num_axis(ax.xaxis)
ax.set_yticks(range(len(d))); ax.set_yticklabels([short_channel(c) for c in d.channel], fontsize=11)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
ax.set_xlabel("Abonnenten pro Video (logarithmisch)")
ax.set_ylim(-0.7, len(d) - 0.3)


def annotate(f_):
    s, t = d.iloc[0], d.iloc[-1]
    ax.text(s.abos_pro_video * 1.25, 0, f"{fmt_num(s.abonnenten)} Abonnenten, {fmt_num(s.videos)} Videos", va="center", color=COLORS["accent"], fontsize=13)
    ax.text(t.abos_pro_video * 1.1, len(d) - 1, fmt_num(t.abos_pro_video, 0), va="center", color=COLORS["second"], fontsize=13)


out = d.assign(channel=d.channel.map(short_channel)).round(1)
save(f, THEME, "abonnenten-pro-video", "SmartHütte hat mehr Videos als Abonnenten",
     "Abonnenten (von YouTube gerundet) geteilt durch die Zahl der Videos je Kanal, letzter Stand 18.10.2026, logarithmische Achse.",
     annotate=annotate, data=out)
