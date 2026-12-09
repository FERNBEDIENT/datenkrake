"""E036, kiosk edition. The original contrast (a hidden channel runs the ad in the first minute
and a half, Spiel und Zeug in the middle) loses its first half. What is still true: on the
visible channels the SponsorBlock sponsor read starts in the middle of the video, median at
about six minutes, 30 % into the runtime; Spiel und Zeug holds 133 of the 156 segments.
Drawn: where the read starts, as a share of runtime, 5 % bins."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/E-sponsors/scripts")
from _common import *

c = db()
d = c.execute(f"""
select a.video_id, ch.title channel, a.start_ms / 1000.0 start_s, 100.0 * a.start_ms / a.duration_ms start_pct
from ad_segments a join videos v on v.id = a.video_id join channels ch on ch.id = v.channel_id
where a.source = 'sponsorblock' and a.category = 'sponsor' and {VIS}""").df()
allc = c.execute("""select count(*), round(100*avg((start_ms < 0.1*duration_ms)::int),1), median(start_ms/1000.0)
 from ad_segments where source='sponsorblock' and category='sponsor'""").fetchone()
print("all 47: segments, % in first 10 %, median start s:", allc)
suz = d[d.channel == "Spiel und Zeug"]
print("kiosk 39: segments", len(d), "videos", d.video_id.nunique(), "first10", round(100 * (d.start_pct < 10).mean(), 1),
      "median s", round(d.start_s.median()), "median pct", round(d.start_pct.median(), 1))
print("Spiel und Zeug:", len(suz), round(100 * (suz.start_pct < 10).mean(), 1), round(suz.start_s.median()), round(suz.start_pct.median(), 1))
print(d.groupby("channel").agg(n=("start_s", "size"), med_s=("start_s", "median"), med_pct=("start_pct", "median")))

bins = np.arange(0, 105, 5)
cnt, _ = np.histogram(d.start_pct, bins=bins)
out = pd.DataFrame({"ab_pct": bins[:-1], "bis_pct": bins[1:], "werbebloecke": cnt})
f, ax = fig()
ax.stairs(cnt, bins, color=COLORS["accent"], lw=2.5, baseline=None)
ax.set_xlim(0, 100); ax.set_ylim(0, cnt.max() * 1.25)
ax.set_xticks(range(0, 101, 10)); pct_axis(ax.xaxis)
num_axis(ax.yaxis)
ax.set_xlabel("Beginn der Werbung (Anteil der Laufzeit)")
ax.set_ylabel("Werbeblöcke")
med = d.start_pct.median(); med_s = d.start_s.median()

def annotate(fig_):
    ax.axvline(med, color=COLORS["muted"], lw=1, ls="--")
    ax.text(med + 1.5, cnt.max() * 1.15, f"Median: nach {fmt_pct(med, 0)} der Laufzeit, {int(med_s // 60)}:{int(med_s % 60):02d} min",
            fontsize=14)

save(f, THEME, "werbung-mitten-im-video", "Die Werbung kommt in der Mitte",
     f"Wo im Video die mit SponsorBlock markierte Werbung beginnt, {len(d)} Werbeblöcke in {d.video_id.nunique()} Videos, "
     f"in 5-%-Schritten der Laufzeit. {len(suz)} davon sind von Spiel und Zeug. Nur {fmt_pct(100 * (d.start_pct < 10).mean(), 0)} "
     f"beginnen in den ersten 10 % des Videos.", annotate=annotate, data=out)
