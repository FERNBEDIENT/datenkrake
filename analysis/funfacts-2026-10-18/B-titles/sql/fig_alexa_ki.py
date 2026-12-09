# Figure: share of long-form titles naming Alexa, KI/AI or Home Assistant, by year (from 11_alexa_vs_ki.py's CSV).
import pandas as pd, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
base = "analysis/funfacts-2026-10-18/B-titles/figures"
d = pd.read_csv(f"{base}/alexa-ki.csv")
d = d[d.year >= 2016]
meta = {"Title": "KI hat Alexa in den Titeln abgelöst",
        "Description": "Anteil langer Videos (keine Shorts) je Erscheinungsjahr, deren aktueller Titel Alexa, KI/AI (auch ChatGPT, Claude, Gemini, OpenAI, LLM) oder Home Assistant nennt. 2026 bis 18.10.",
        "Source": "Datenkrake, Snapshot 18.10.2026 22:08 UTC, Tabelle videos"}
fmt = lambda x: f"{x:.1f}".replace(".", ",") + " %"
for variant in ["mit-hinweisen", "ohne-hinweise"]:
    plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 13})
    fig, axes = plt.subplots(1, 2, figsize=(12, 6.75), dpi=200, facecolor="#111", gridspec_kw={"width_ratios": [1, 1]})
    for ax in axes:
        ax.set_facecolor("#111"); ax.tick_params(colors="#bbb")
        for s in ax.spines.values(): s.set_color("#444")
        ax.spines["top"].set_visible(False); ax.spines["right"].set_visible(False)
        ax.set_xticks([2016, 2018, 2020, 2022, 2024, 2026])
        ax.yaxis.set_major_formatter(plt.FuncFormatter(lambda y, _: f"{y:.0f} %"))
    a = axes[0]
    a.plot(d.year, d.alexa_pct, color="#5aa0d8", lw=2.5, marker="o", label="Alexa")
    a.plot(d.year, d.ki_pct, color="#d08a3a", lw=2.5, marker="o", label="KI / AI")
    a.set_ylabel("Anteil der Titel", color="#ddd"); a.legend(frameon=False, labelcolor="#ddd", loc="upper left")
    b = axes[1]
    b.plot(d.year, d.ha_pct, color="#7fbf7f", lw=2.5, marker="o", label="Home Assistant")
    b.legend(frameon=False, labelcolor="#ddd", loc="lower right")
    if variant == "mit-hinweisen":
        r = d[d.year == 2026].iloc[0]
        a.annotate(f"2026: KI {int(r.ki_n)}, Alexa {int(r.alexa_n)} Titel", xy=(2026, r.ki_pct), xytext=(2018.3, r.ki_pct + 1.2), color="#eee",
                   arrowprops=dict(arrowstyle="-", color="#888"))
        pk = d.loc[d.ha_pct.idxmax()]
        b.annotate(f"{int(pk.year)}: {fmt(pk.ha_pct)}", xy=(pk.year, pk.ha_pct), xytext=(pk.year - 6, pk.ha_pct - 1), color="#eee",
                   arrowprops=dict(arrowstyle="-", color="#888"))
    fig.tight_layout()
    fig.savefig(f"{base}/{variant}/alexa-ki.png", facecolor="#111", metadata=meta)
    plt.close(fig)
