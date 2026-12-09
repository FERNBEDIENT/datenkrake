"""Figure for candidates 01/02: per-channel Spearman rho between each feature and
the within-channel-and-side views percentile at 72 h. One dot per channel."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from within import sample, per_channel
import pandas as pd, numpy as np, matplotlib
matplotlib.use("Agg"); import matplotlib.pyplot as plt
from scipy import stats

LAB = {"title_len": "Titellänge", "has_number": "Zahl im Titel", "has_question": "Fragezeichen",
       "has_exclam": "Ausrufezeichen", "has_caps_word": "Wort in Großbuchstaben",
       "text_words": "Wörter im Thumbnail", "brightness": "Helligkeit Thumbnail",
       "saturation": "Sättigung Thumbnail", "colorfulness": "Farbigkeit Thumbnail",
       "face_frac": "Gesichtsgröße Thumbnail", "ab_test72": "Titel-A/B-Test", "n_desc72": "Beschreibungsversionen",
       "gap_prev_days": "Pause seit letztem Upload", "duration_s": "Länge", "hour_berlin": "Uhrzeit (später)",
       "fri_sun": "Freitag bis Sonntag"}
HERE = os.path.dirname(os.path.abspath(__file__)); FIG = os.path.join(HERE, "..", "figures")

if __name__ == "__main__":
    b = sample(False, 20); b["fri_sun"] = (b.weekday >= 4).astype(int)
    pc = per_channel(b, "views_pct")
    pc = pc[pc.feature.isin(LAB)]
    fr = []
    for ch, g in b.groupby("channel"):
        k = g.fri_sun.sum()
        if k >= 3 and len(g) - k >= 3:
            fr.append(dict(channel=ch, feature="fri_sun", n=len(g), rho=stats.spearmanr(g.fri_sun, g.views_pct)[0]))
    pc = pd.concat([pc[["channel", "feature", "n", "rho"]], pd.DataFrame(fr)])
    pc["label"] = pc.feature.map(LAB)
    order = pc.groupby("label").rho.median().sort_values().index.tolist()
    pc.to_csv(os.path.join(FIG, "within-channel-features.csv"), index=False)
    for variant in ["mit-hinweisen", "ohne-hinweise"]:
        plt.rcParams.update({"font.size": 12, "text.color": "#ddd", "axes.labelcolor": "#ddd",
                             "xtick.color": "#bbb", "ytick.color": "#bbb"})
        fig, ax = plt.subplots(figsize=(12, 6.75), dpi=200, facecolor="#111"); ax.set_facecolor("#111")
        rng = np.random.default_rng(0)
        for i, lab in enumerate(order):
            r = pc[pc.label == lab].rho.values
            ax.scatter(r, i + rng.uniform(-0.18, 0.18, len(r)), s=22, color="#8fb3d9", alpha=0.85, lw=0)
            ax.plot([np.median(r)] * 2, [i - 0.3, i + 0.3], color="#f0c060", lw=2)
        ax.axvline(0, color="#666", lw=1)
        ax.set_yticks(range(len(order))); ax.set_yticklabels(order)
        ax.set_xlabel("Rangkorrelation mit den Aufrufen nach 72 h, innerhalb eines Kanals (ein Punkt je Kanal)")
        ax.set_xlim(-0.8, 1.15 if variant == 'mit-hinweisen' else 0.8)
        ax.set_xticks([-0.6, -0.3, 0, 0.3, 0.6]); ax.set_xticklabels(["−0,6", "−0,3", "0", "0,3", "0,6"])
        for s in ax.spines.values(): s.set_color("#444")
        if variant == "mit-hinweisen":
            i = order.index("Freitag bis Sonntag")
            ax.text(0.70, i, "12 von 14 Kanälen rechts der Null", color="#f0c060", va="center", fontsize=11)
            j = order.index("Titellänge")
            ax.text(0.70, j, "9 dafür, 5 dagegen", color="#ddd", va="center", fontsize=11)
        plt.tight_layout()
        plt.savefig(os.path.join(FIG, variant, "within-channel-features.png"), facecolor="#111",
                    metadata={"Title": "Was im eigenen Kanal mit mehr Aufrufen einhergeht",
                              "Description": "Je Merkmal ein Punkt pro Kanal (14 Kanäle mit mindestens 20 langen Uploads, 25.05.–18.10.2026): Spearman-Korrelation zwischen Merkmal und Aufruf-Perzentil nach 72 h innerhalb von Kanal und Seite des 24.08.2026. Gelber Strich = Median.",
                              "Source": "Datenkrake, Snapshot 18.10.2026"})
        plt.close(fig)
    print(pc.groupby("label").rho.agg(["size", "median"]).round(3))
