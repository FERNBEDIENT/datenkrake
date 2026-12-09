"""Builds the two figures (data CSV + PNG with and without annotations)."""
import sys, pandas as pd, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt, matplotlib.dates as mdates
from matplotlib.ticker import FuncFormatter
from _common import con

F = "analysis/funfacts-2026-10-18/A-growth/figures"
c = con()

def de(x, _=None):
    return f"{int(round(x)):,}".replace(",", ".")

def style(ax):
    ax.set_facecolor("#111"); ax.figure.set_facecolor("#111")
    for s in ax.spines.values(): s.set_color("#666")
    ax.tick_params(colors="#ccc"); ax.yaxis.label.set_color("#ccc"); ax.xaxis.label.set_color("#ccc")
    ax.grid(color="#333", lw=0.6)
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%d.%m."))

# 1: subscribers TT&N vs Spiel und Zeug
d = c.execute("""select cs.observed_at::date as tag, c.title as kanal, max(cs.subscribers) as abonnenten
  from channel_stats cs join channels c on c.id = cs.channel_id
  where c.title in ('Tipps, Tests & News', 'Spiel und Zeug') and cs.subscribers is not null
    and cs.observed_at >= timestamp '2026-06-19' group by all order by 2, 1""").df()
d.to_csv(f"{F}/abonnenten-ueberholt.csv", index=False)
meta = {"Title": "Tipps, Tests & News überholt Spiel und Zeug",
        "Description": "Angezeigte Abonnenten pro Tag (Tagesmaximum, von YouTube auf 3 Stellen gerundet), 19.06. bis 18.10.2026. Tipps, Tests & News liegt seit dem 1. Oktober vorn.",
        "Source": "Datenkrake, channel_stats, Stand 18.10.2026 22:08 UTC"}
for variant in ("mit-hinweisen", "ohne-hinweise"):
    fig, ax = plt.subplots(figsize=(12, 6.75), dpi=200); style(ax)
    for k, col in (("Spiel und Zeug", "#d0a040"), ("Tipps, Tests & News", "#4aa3df")):
        s = d[d.kanal == k]; ax.plot(pd.to_datetime(s.tag), s.abonnenten, color=col, lw=2.2, label=k)
    ax.yaxis.set_major_formatter(FuncFormatter(de)); ax.set_ylabel("Abonnenten")
    leg = ax.legend(facecolor="#111", edgecolor="#666", labelcolor="#ccc", loc="lower right")
    if variant == "mit-hinweisen":
        x = pd.Timestamp("2026-10-01")
        ax.axvline(x, color="#888", ls="--", lw=1)
        ax.annotate("1.10.: Tipps, Tests & News zieht vorbei", (x, 417000), xytext=(-330, 30),
                    textcoords="offset points", color="#ccc", arrowprops=dict(color="#888", arrowstyle="->"))
        ax.annotate("19.6.: 108.000 Abonnenten Rückstand", (pd.Timestamp("2026-06-19"), 300000), xytext=(20, -10),
                    textcoords="offset points", color="#ccc")
    fig.tight_layout(); fig.savefig(f"{F}/{variant}/abonnenten-ueberholt.png", metadata=meta, facecolor="#111"); plt.close(fig)

# 2: Alex Kly kiu5DGCIEBw views and likes
d = c.execute("""select observed_at::date as tag, max(views) as aufrufe, max(likes) as likes
  from video_stats where video_id = 'kiu5DGCIEBw' and views > 0 group by 1 order by 1""").df()
d.to_csv(f"{F}/aufrufe-ohne-likes.csv", index=False)
meta = {"Title": "Aufrufe ohne Likes",
        "Description": "Alex Kly, 'Schaffe ich EXTREM Stromkosten mit dynamischen Stromtarif zu sparen?' (kiu5DGCIEBw): Aufrufe und Likes pro Tag (Tagesmaximum). Lücke 7.–15.8. = Ausfall des Sammlers.",
        "Source": "Datenkrake, video_stats, Stand 18.10.2026 22:08 UTC"}
for variant in ("mit-hinweisen", "ohne-hinweise"):
    fig, ax = plt.subplots(figsize=(12, 6.75), dpi=200); style(ax)
    t = pd.to_datetime(d.tag)
    ax.plot(t, d.aufrufe, color="#4aa3df", lw=2.2, label="Aufrufe (linke Achse)")
    ax.yaxis.set_major_formatter(FuncFormatter(de)); ax.set_ylabel("Aufrufe")
    ax2 = ax.twinx(); ax2.plot(t, d.likes, color="#d0a040", lw=2.2, label="Likes (rechte Achse)")
    ax2.set_ylim(0, 200); ax2.tick_params(colors="#ccc"); ax2.set_ylabel("Likes", color="#ccc")
    for s in ax2.spines.values(): s.set_color("#666")
    h1, l1 = ax.get_legend_handles_labels(); h2, l2 = ax2.get_legend_handles_labels()
    ax.legend(h1 + h2, l1 + l2, facecolor="#111", edgecolor="#666", labelcolor="#ccc", loc="upper left")
    if variant == "mit-hinweisen":
        r0 = d[pd.to_datetime(d.tag) == pd.Timestamp("2026-08-24")].iloc[0]; r1 = d.iloc[-1]
        ax.annotate(f"24.8.: {de(r0.aufrufe)} Aufrufe, {int(r0.likes)} Likes", (pd.Timestamp("2026-08-24"), r0.aufrufe),
                    xytext=(-250, 120), textcoords="offset points", color="#ccc", arrowprops=dict(color="#888", arrowstyle="->"))
        ax.annotate(f"{pd.Timestamp(r1.tag):%d.%m.}: {de(r1.aufrufe)} Aufrufe, {int(r1.likes)} Likes", (pd.Timestamp(r1.tag), r1.aufrufe),
                    xytext=(-330, -10), textcoords="offset points", color="#ccc", arrowprops=dict(color="#888", arrowstyle="->"))
    fig.tight_layout(); fig.savefig(f"{F}/{variant}/aufrufe-ohne-likes.png", metadata=meta, facecolor="#111"); plt.close(fig)
print("ok")
