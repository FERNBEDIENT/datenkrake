"""E003 (= F011), kiosk edition. Settled definition (verifier 3): the replay peak (score-1 marker,
first on ties) is the marker that contains the end of a SponsorBlock sponsor segment, or the
marker right after it. Recomputed on visible channels only, and the aligned curve redrawn
from the same visible segments: mean marker score from 10 markers before to 10 after the
marker that contains the end of the read."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/E-sponsors/scripts")
from _common import *

c = db()
BASE = """
create temp table pk as select video_id, arg_max(idx, score) pidx from heatmap_markers group by 1;
create temp table spm as
  select a.video_id, a.idx sid, a.start_ms s, a.end_ms e, m.idx eidx
  from ad_segments a join heatmap_markers m on m.video_id = a.video_id
       and a.end_ms >= m.start_ms and a.end_ms < m.start_ms + m.marker_duration_ms
  where a.source = 'sponsorblock' and a.category = 'sponsor'
"""
for s in BASE.split(";"):
    c.execute(s)
hits = c.execute(f"""
with hit as (select pk.video_id, max((pk.pidx between eidx and eidx + 1)::int) h01, count(distinct eidx) k
             from pk join spm using (video_id) group by 1)
select (v.channel_id in {HIDDEN_SQL}) hidden, ch.title channel, count(*) n, sum(h01) hit, sum(k) * 2 / 100.0 expected
from hit join videos v on v.id = hit.video_id join channels ch on ch.id = v.channel_id group by all""").df()
allv = hits.sum(numeric_only=True); vis = hits[~hits.hidden].sum(numeric_only=True)
print(f"all 47: {allv.hit:.0f} of {allv.n:.0f}, expected {allv.expected:.1f}")
print(f"kiosk 39: {vis.hit:.0f} of {vis.n:.0f} = {100*vis.hit/vis.n:.1f} %, expected {vis.expected:.1f}")
print(hits[~hits.hidden].sort_values("n", ascending=False).to_string())

al = c.execute(f"""
select h.idx - spm.eidx rel_marker, count(*) n, avg(h.score) mean_score
from spm join videos v on v.id = spm.video_id
join heatmap_markers h on h.video_id = spm.video_id and h.idx between spm.eidx - 10 and spm.eidx + 10
where {VIS} group by 1 order by 1""").df()
nseg = c.execute(f"select count(*), count(distinct spm.video_id) from spm join videos v on v.id = spm.video_id where {VIS}").fetchone()
print("segments, videos in curve:", nseg); print(al.to_string())

f, ax = fig()
ax.plot(al.rel_marker, al.mean_score, color=COLORS["accent"], lw=2.5, marker="o", ms=6)
ax.set_xlim(-10.5, 10.5); ax.set_ylim(0, 1)
ax.set_xticks(range(-10, 11, 2))
ax.xaxis.set_major_formatter(mt.FuncFormatter(lambda x, _: fmt_num(x)))
num_axis(ax.yaxis, 1)
ax.set_xlabel("Abschnitte vor und nach dem Ende der Werbung (1 Abschnitt = 1 % der Laufzeit)")
ax.set_ylabel("mittlerer Wert „Meistgesehen“ (1 = Spitze)")
pk0 = al.loc[al.rel_marker == 0, "mean_score"].iloc[0]
before = al.loc[al.rel_marker.between(-6, -2), "mean_score"].mean()

def annotate(fig_):
    ax.axvline(0, color=COLORS["muted"], lw=1, ls="--")
    ax.annotate(f"Werbung endet: {fmt_num(pk0, 2)}", (0, pk0), (1.5, 0.9), fontsize=14,
                arrowprops=dict(arrowstyle="-", color=COLORS["muted"]))
    ax.text(-9.8, before + 0.08, f"während der Werbung: {fmt_num(before, 2)}", fontsize=14, color=COLORS["fg"])

save(f, THEME, "werbeende-replay", "Nach der Werbung wird gesprungen",
     f"Mittlerer Heatmap-Wert um das Ende von {nseg[0]} SponsorBlock-Werbeblöcken in {nseg[1]} Videos, ausgerichtet auf den "
     f"Abschnitt, in dem die Werbung endet. Bei {vis.hit:.0f} von {vis.n:.0f} Videos ({fmt_pct(100*vis.hit/vis.n, 0)}) ist dieser "
     f"Abschnitt oder der nächste die meistgesehene Stelle, zufällig wären es {fmt_num(vis.expected, 1)}. "
     f"Fast alle Werbeblöcke mit SponsorBlock-Daten stammen von Spiel und Zeug.",
     annotate=annotate, data=al.round(4))
