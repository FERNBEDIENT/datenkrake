# L120: storyboard (scrubber preview) frame interval against video length, visible channels.
# sheet_count = 0 rows are 'no storyboard' sentinels and are left out; Shorts are never fetched.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_num, COLORS, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter, FixedLocator
import numpy as np

con = db()
d = con.sql(f"""
SELECT s.video_id, v.duration_s, s.interval_ms / 1000.0 AS interval_s, s.total_frames
FROM video_storyboard s JOIN videos v ON v.id = s.video_id
WHERE s.sheet_count > 0 AND v.channel_id NOT IN {HIDDEN_SQL} AND v.duration_s IS NOT NULL""").df()
g = d.groupby("interval_s").agg(videos=("video_id", "size"), min_s=("duration_s", "min"), max_s=("duration_s", "max"), frames=("total_frames", "sum"))
print(g); print("videos", len(d), "frames", d.total_frames.sum())

rng = np.random.default_rng(1)
f, ax = fig()
ax.scatter(d.duration_s / 60, d.interval_s * np.exp(rng.normal(0, 0.035, len(d))), s=10, color=COLORS["accent"], alpha=0.5, lw=0)
ax.set_xscale("log"); ax.set_yscale("log")
ax.xaxis.set_major_locator(FixedLocator([1, 2, 5, 15, 30, 60, 120]))
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: f"{fmt_num(x)} Min." if x < 60 else f"{fmt_num(x / 60)} Std."))
ax.xaxis.set_minor_formatter(FuncFormatter(lambda x, _: ""))
ax.yaxis.set_major_locator(FixedLocator([1, 2, 5, 10]))
ax.yaxis.set_major_formatter(FuncFormatter(lambda x, _: "jede Sek." if x == 1 else f"alle {fmt_num(x)} Sek."))
ax.yaxis.set_minor_formatter(FuncFormatter(lambda x, _: ""))
ax.set_ylim(0.75, 14)
ax.set_xlabel("Videolänge (logarithmische Achse)")
ax.set_ylabel("ein Vorschaubild")
ax.grid(axis="both"); ax.set_axisbelow(True)

def note(f_):
    for lim, lab in ((2, "2 Min."), (15, "15 Min.")):
        ax.axvline(lim, color=COLORS["fg"], lw=0.8, ls="--")
        ax.text(lim * 1.03, 0.85, lab, fontsize=13, color=COLORS["fg"])

save(f, "L-music-posts", "vorschaubilder-takt", "Der Takt der Vorschaubilder",
     f"Abstand der Vorschaubilder in der Zeitleiste (Storyboard) gegen die Videolänge, {len(d)} lange Videos: jede Sekunde bis 2 Minuten, alle 2 Sekunden bis knapp 5 Minuten, alle 5 Sekunden bis 15 Minuten, darüber alle 10 Sekunden.",
     annotate=note, data=d)
