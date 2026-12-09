# Brand names in titles by year: mean over channels (>= 10 uploads that year) of the share of
# that channel's titles naming the brand. Writes the figure CSV and two PNG variants.
import sys, warnings; warnings.filterwarnings("ignore")
sys.path.insert(0, "analysis/funfacts-2026-10-18/I-history/sql")
from brands import *
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
OUT = "analysis/funfacts-2026-10-18/I-history/figures/"
df = flag(load())
g = df.groupby(["yr", "channel_id"]); n = g.size(); keep = n[n >= 10].index
sel = ["Home Assistant", "Matter", "KI", "Alexa", "HomeKit", "Philips Hue", "Homematic", "FHEM", "ioBroker", "Shelly", "Zigbee", "Thread"]
sh = (g[sel].mean().loc[keep] * 100).groupby("yr").mean()
sh["channels"] = pd.Series(keep.get_level_values(0)).value_counts().sort_index().values
sh = sh.loc[2015:]
sh.round(2).to_csv(OUT + "brand_rise_and_fall.csv")
print(sh.round(1).to_string())
for b in sel:
    print(b, "peak", sh[b].idxmax(), round(sh[b].max(), 1), "2026", round(sh.loc[2026, b], 1))
def de(x): return f"{x:.0f}" if x >= 10 else f"{x:.1f}".replace(".", ",")
for variant in ["mit-hinweisen", "ohne-hinweise"]:
    plt.rcParams.update({"font.size": 11, "text.color": "#ddd", "axes.labelcolor": "#ddd", "xtick.color": "#aaa", "ytick.color": "#aaa"})
    fig, axs = plt.subplots(3, 4, figsize=(12, 6.75), dpi=200, sharex=True, facecolor="#111")
    for ax, b in zip(axs.flat, sel):
        ax.set_facecolor("#111")
        for s in ax.spines.values(): s.set_color("#444")
        ax.plot(sh.index, sh[b], color="#6aa6d8", lw=2)
        ax.set_ylim(0, max(1, sh[b].max() * 1.5))
        ax.text(0.03, 0.88, b, transform=ax.transAxes, color="#eee", fontsize=11)
        ax.grid(axis="y", color="#2a2a2a", lw=0.8)
        ax.set_xticks([2015, 2020, 2025]); ax.tick_params(labelsize=9)
        ax.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, p: (f"{v:.0f} %" if float(v).is_integer() else f"{v:.1f} %".replace(".", ","))))
        if variant == "mit-hinweisen":
            y = sh[b].idxmax(); v = sh[b].max()
            ax.plot([y], [v], "o", color="#6aa6d8", ms=5)
            ax.text(0.03, 0.74, f"Spitze {de(v)} % ({y})", transform=ax.transAxes, fontsize=9, color="#bbb")
    fig.supylabel("Anteil der Titel, Mittel über die Kanäle", fontsize=10, color="#bbb")
    fig.tight_layout()
    fig.savefig(OUT + f"{variant}/brand_rise_and_fall.png", facecolor="#111", metadata={
        "Title": "Marken in Videotiteln, 2015 bis 2026",
        "Description": "Anteil der Videotitel eines Kanals, die die Marke nennen, gemittelt über alle Kanäle mit mindestens 10 Uploads im Jahr. 2026 bis 18. Okt.",
        "Source": "Datenkrake, Snapshot 2026-10-18, Tabelle videos"})
    plt.close(fig)
