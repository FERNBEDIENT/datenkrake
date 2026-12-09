"""F012, kiosk edition. Average 'most replayed' curve of long-form videos (premieres under one
hour kept) on visible channels, 20 bins of 5 % runtime; the last 5 % against the video mean;
share of videos whose peak (score-1 marker, first on ties) sits in the last 10 %."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/F-replayed/scripts")
from _common import *

c = db()
for nm, f_ in [("all 47", ""), ("kiosk 39", f"and {VIS}")]:
    r = c.execute(f"""
    select count(distinct h.video_id) n, avg(score) m, avg(case when idx between 45 and 54 then score end) mid,
           avg(case when idx >= 95 then score end) l5
    from heatmap_markers h join videos v on v.id = h.video_id where {LONGFORM} {f_}""").fetchone()
    p = c.execute(f"""
    with pk as (select video_id, arg_max(idx, score) pidx from heatmap_markers group by 1)
    select count(*), sum((pidx >= 90)::int) from pk join videos v on v.id = pk.video_id where {LONGFORM} {f_}""").fetchone()
    print(nm, "n", r[0], "mean", round(r[1], 3), "middle", round(r[2], 3), "last5", round(r[3], 3), "ratio", round(r[3] / r[1], 2),
          "| peak in last 10 %:", p[1], "of", p[0], round(100 * p[1] / p[0], 1))
curve = c.execute(f"""
select h.idx // 5 bin, count(distinct h.video_id) videos, avg(h.score) mean_score
from heatmap_markers h join videos v on v.id = h.video_id where {LONGFORM} and {VIS} group by 1 order by 1""").df()
mean_all = c.execute(f"select avg(score) from heatmap_markers h join videos v on v.id = h.video_id where {LONGFORM} and {VIS}").fetchone()[0]
n = int(curve.videos.max())
curve["von_pct"] = curve.bin * 5

f, ax = fig()
x = curve.bin * 5 + 2.5
ax.plot(x, curve.mean_score, color=COLORS["accent"], lw=2.5, marker="o", ms=6)
ax.set_xlim(0, 100); ax.set_ylim(0, 0.32)
ax.set_xticks(range(0, 101, 10)); pct_axis(ax.xaxis)
ax.set_yticks([0, 0.1, 0.2, 0.3]); num_axis(ax.yaxis, 1)
ax.set_xlabel("Position im Video (Anteil der Laufzeit)")
ax.set_ylabel("mittlerer Wert „Meistgesehen“ (1 = Spitze)")
last = curve.iloc[-1]


def annotate(fig_):
    ax.axhline(mean_all, color=COLORS["muted"], lw=1, ls="--")
    ax.text(1, mean_all + 0.006, f"Durchschnitt: {fmt_num(mean_all, 2)}", fontsize=13)
    ax.annotate(f"letzte 5 %: {fmt_num(last.mean_score, 2)}", (97.5, last.mean_score), (74, 0.04), fontsize=14,
                arrowprops=dict(arrowstyle="-", color=COLORS["muted"]))


save(f, THEME, "durchschnittskurve", "Die letzten fünf Prozent will keiner sehen",
     f"Mittlerer Heatmap-Wert „Meistgesehen“ in 20 Abschnitten der Laufzeit, {fmt_num(n)} lange Videos (ohne Shorts und "
     f"Livestreams über eine Stunde). Die letzten 5 % liegen bei einem Drittel des Durchschnitts.",
     annotate=annotate, data=curve[["von_pct", "videos", "mean_score"]].round(4))
