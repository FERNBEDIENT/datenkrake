"""F145, kiosk edition. Second-highest point of a long-form curve (premieres under one hour
kept): the highest marker more than 5 markers away from the main peak (score-1 marker, first
on ties). Drawn: distribution of that second-peak score, 0,05 bins; the share at 0,9 or more
is the 'two near-equal hotspots' group. Gap in seconds = markers apart * duration_s / 100."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/F-replayed/scripts")
from _common import *

c = db()
Q = f"""
with pk as (select video_id, arg_max(idx, score) pidx from heatmap_markers group by 1)
select h.video_id, h.idx sidx, h.score s2, pk.pidx, v.duration_s, (v.channel_id in {HIDDEN_SQL}) hidden
from heatmap_markers h join pk using (video_id) join videos v on v.id = h.video_id
where {LONGFORM} and abs(h.idx - pk.pidx) > 5
qualify row_number() over (partition by h.video_id order by h.score desc, h.idx) = 1"""
d = c.execute(Q).df()
d["gap"] = (d.sidx - d.pidx).abs(); d["gap_s"] = d.gap * d.duration_s / 100
for nm, q in [("all 47", d), ("kiosk 39", d[~d.hidden])]:
    hi = q[q.s2 >= 0.9]
    print(nm, "n", len(q), "median gap", q.gap.median(), "markers", round(q.gap_s.median()), "s | s2>=0.9:",
          len(hi), round(100 * len(hi) / len(q), 1), "% gap among them", round(hi.gap_s.median()), "s | before main",
          round(100 * (q.sidx < q.pidx).mean(), 1))
v = d[~d.hidden]
bins = np.round(np.arange(0, 1.0001, 0.05), 2)
cnt, _ = np.histogram(v.s2, bins=bins)
share = 100 * (v.s2 >= 0.9).mean()
gap_hi = v[v.s2 >= 0.9].gap_s.median()

f, ax = fig()
ax.stairs(cnt, bins, color=COLORS["muted"], lw=2.5, baseline=None)
hi = bins[:-1] >= 0.9
ax.stairs(cnt[hi], bins[np.r_[hi, False] | np.r_[False, hi]], color=COLORS["accent"], lw=2.5, baseline=0, fill=False)
ax.set_xlim(0, 1); ax.set_ylim(0, cnt.max() * 1.2)
ax.xaxis.set_major_formatter(mt.FuncFormatter(lambda x, _: fmt_num(x, 1)))
num_axis(ax.yaxis)
ax.set_xlabel("Wert der zweithöchsten Stelle (1 = so beliebt wie die Spitze)")
ax.set_ylabel("Videos")


def annotate(fig_):
    ax.text(0.885, cnt.max() * 1.08, f"{fmt_pct(share, 0)} der Videos: zwei fast gleich\nbeliebte Stellen, im Mittel "
            f"{int(gap_hi // 60)}:{int(gap_hi % 60):02d} min auseinander", ha="right", va="top", fontsize=14)


out = pd.DataFrame({"ab": bins[:-1], "bis": bins[1:], "videos": cnt})
save(f, THEME, "zweite-spitze", "Zwei fast gleich beliebte Stellen",
     f"Wie hoch die zweithöchste Stelle der Heatmap ist (mindestens 6 % der Laufzeit von der Spitze entfernt), "
     f"{fmt_num(len(v))} lange Videos. Bei {fmt_pct(share, 0)} erreicht sie 0,9 oder mehr; diese beiden Stellen liegen "
     f"im Median {int(gap_hi // 60)}:{int(gap_hi % 60):02d} min auseinander.",
     annotate=annotate, data=out)
