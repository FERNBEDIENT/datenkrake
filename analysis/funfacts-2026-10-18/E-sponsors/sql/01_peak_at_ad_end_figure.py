# Figure for candidate 01: "most replayed" score around the end of SponsorBlock sponsor segments.
# x = seconds relative to the segment end (marker midpoint - end_ms), 5 s bins, median over segments.
import duckdb, numpy as np, pandas as pd, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
OUT = "analysis/funfacts-2026-10-18/E-sponsors/figures"
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d = con.execute("""
with sp as (select video_id, idx sid, start_ms, end_ms from ad_segments where source='sponsorblock' and category='sponsor')
select sp.video_id, sp.sid, sp.start_ms, sp.end_ms, h.start_ms + h.marker_duration_ms/2 mid, h.marker_duration_ms md, h.score
from sp join heatmap_markers h using(video_id)""").df()
d = d[(d.end_ms - d.start_ms) >= 2 * d.md]
d['rel'] = (d.mid - d.end_ms) / 1000
d = d[(d.rel >= -150) & (d.rel <= 60)]
d['bin'] = (np.floor(d.rel / 5) * 5 + 2.5)
# one value per segment and bin, then median across segments
g = d.groupby(['video_id', 'sid', 'bin']).score.mean().reset_index()
c = g.groupby('bin').score.agg(['median', 'count']).reset_index()
nseg = g.groupby(['video_id', 'sid']).ngroups
c.to_csv(f"{OUT}/werbung-ende-replay.csv", index=False)
med_len = float(((d.drop_duplicates(['video_id', 'sid']).end_ms - d.drop_duplicates(['video_id', 'sid']).start_ms) / 1000).median())
for variant in ["mit-hinweisen", "ohne-hinweise"]:
    plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 13})
    fig, ax = plt.subplots(figsize=(12, 6.75), dpi=200)
    fig.patch.set_facecolor("#111"); ax.set_facecolor("#111")
    ax.axvspan(-med_len, 0, color="#333", lw=0)
    ax.plot(c['bin'], c['median'], color="#e0a030", lw=2.2)
    ax.axvline(0, color="#888", lw=1, ls="--")
    ax.set_xlabel("Sekunden relativ zum Ende der Werbung", color="#ddd")
    ax.set_ylabel("Wiederholungs-Score (Median, 1 = meistwiederholt)", color="#ddd")
    ax.tick_params(colors="#bbb")
    for s in ax.spines.values(): s.set_color("#555")
    ax.set_xlim(-150, 60); ax.set_ylim(0, max(c['median']) * 1.15)
    ax.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: f"{v:.1f}".replace(".", ",")))
    ax.xaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: f"{int(v)}".replace("-", "−")))
    if variant == "mit-hinweisen":
        ax.text(-med_len / 2, max(c['median']) * 1.05, f"Werbeblock (Median {med_len:.0f} s)".replace(".", ","), color="#bbb", ha="center")
        ax.annotate("Hier landen die Leute\nnach dem Vorspulen", xy=(2.5, c.loc[c['bin'] == 2.5, 'median'].iloc[0]),
                    xytext=(12, max(c['median']) * 0.95), color="#ddd", arrowprops=dict(arrowstyle="->", color="#ddd"))
    fig.tight_layout()
    fig.savefig(f"{OUT}/{variant}/werbung-ende-replay.png", facecolor=fig.get_facecolor(), metadata={
        "Title": "Das Ende der Werbung ist die meistwiederholte Stelle",
        "Description": f"Median des Wiederholungs-Scores um das Ende von {nseg} SponsorBlock-Werbeblöcken, 5-Sekunden-Schritte",
        "Source": "Datenkrake, Stand 18.10.2026, ad_segments + heatmap_markers"})
    plt.close(fig)
print("segments", nseg, "median length", med_len)
print(c.to_string())
