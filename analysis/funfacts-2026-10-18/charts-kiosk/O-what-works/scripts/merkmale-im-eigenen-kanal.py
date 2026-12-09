"""O017 / O170 / O173 (and O061 as one row): per-channel Spearman rho between each
feature and the views percentile at 72 h within channel and side, one dot per channel.
Kiosk sample: theme-O 72 h sample without the hidden channels (8 channels, 252 videos).
Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/O-what-works/scripts")
from o_sample import sample, per_channel, pooled_within
from chartstyle import fig, save, COLORS, fmt_num
import numpy as np, pandas as pd
from scipy import stats
from matplotlib.ticker import FuncFormatter

LAB = {"title_len": "Titellänge", "has_number": "Zahl im Titel", "has_question": "Fragezeichen",
       "has_exclam": "Ausrufezeichen", "has_caps_word": "Wort in Großbuchstaben",
       "text_words": "Wörter im Thumbnail", "brightness": "Helligkeit Thumbnail",
       "saturation": "Sättigung Thumbnail", "colorfulness": "Farbigkeit Thumbnail",
       "face_frac": "Gesichtsgröße Thumbnail", "n_desc72": "Beschreibungsversionen",
       "gap_prev_days": "Pause seit letztem Upload", "uploads_next72": "weitere Uploads in 72 h",
       "hour_berlin": "Uhrzeit (später)", "fri_sun": "Freitag bis Sonntag"}

b = sample()
b["fri_sun"] = (b.weekday >= 4).astype(int)
pc = per_channel(b, "views_pct")
pc = pc[pc.feature.isin(LAB)][["channel", "feature", "n", "rho"]]
fr = [dict(channel=ch, feature="fri_sun", n=len(g), rho=stats.spearmanr(g.fri_sun, g.views_pct)[0])
      for ch, g in b.groupby("channel") if 3 <= g.fri_sun.sum() <= len(g) - 3]
pc = pd.concat([pc, pd.DataFrame(fr)], ignore_index=True)
pc["label"] = pc.feature.map(LAB)
summ = pc.groupby("feature").rho.agg(channels="size", pos=lambda r: int((r > 0).sum()),
                                     neg=lambda r: int((r < 0).sum()), median="median").reset_index()
summ["pooled_rho"] = [pooled_within(b, f)["rho"] if f != "fri_sun" else np.nan for f in summ.feature]
print(f"{len(b)} videos, {b.channel_id.nunique()} channels"); print(summ.round(3).to_string(index=False))
order = pc.groupby("label").rho.median().sort_values().index.tolist()

f, ax = fig(12, 7.5)
rng = np.random.default_rng(0)
for i, lab in enumerate(order):
    r = pc[pc.label == lab].rho.values
    col = COLORS["accent"] if lab == "Freitag bis Sonntag" else COLORS["second"]
    ax.scatter(r, i + rng.uniform(-0.18, 0.18, len(r)), s=34, color=col, alpha=0.9, lw=0, zorder=3)
    ax.plot([np.median(r)] * 2, [i - 0.32, i + 0.32], color=COLORS["fg"], lw=2.2, zorder=4)
ax.axvline(0, color=COLORS["muted"], lw=1.2)
ax.set_yticks(range(len(order))); ax.set_yticklabels(order)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
ax.set_xlim(-0.8, 0.8); ax.set_ylim(-0.6, len(order) - 0.4)
ax.set_xticks([-0.6, -0.3, 0, 0.3, 0.6])
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x, 1) if x else "0"))
ax.set_xlabel("Rangkorrelation mit den Aufrufen nach 72 h im eigenen Kanal (ein Punkt je Kanal, Strich = Median)")

def note(fg):
    i = order.index("Freitag bis Sonntag")
    ax.text(0.36, i, "in allen 8 Kanälen rechts der Null", color=COLORS["accent"], fontsize=13, va="center")
    j = order.index("Uhrzeit (später)")
    ax.text(0.30, j, "früher besser in 5, später in 3 Kanälen", color=COLORS["fg"], fontsize=12, va="center")

save(f, "O-what-works", "merkmale-im-eigenen-kanal",
     "Was im eigenen Kanal mit mehr Aufrufen einhergeht",
     "Je Merkmal ein Punkt pro Kanal (8 Kanäle mit mindestens 20 langen Uploads, 252 Videos, 25.05.–18.10.2026): "
     "Spearman-Korrelation zwischen Merkmal und Aufruf-Perzentil nach 72 h innerhalb von Kanal und Seite des 24.08.2026. Strich = Median.",
     annotate=note, data=pc.sort_values(["feature", "channel"]))
