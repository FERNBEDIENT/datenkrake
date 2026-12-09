# D077: verbal tics. "halt" and "natürlich" per 1 000 words per channel (>= 20 000 words), top 12 each.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/D-language/scripts")
from _lang import *
from chartstyle import fig, save
import matplotlib.pyplot as plt
import pandas as pd

con = db()
df = word_counts(con, {"halt": ["halt"], "natuerlich": ["natürlich"]})
W = df.words.sum()
big = df[df.words >= 20000].copy()
from chartstyle import setup
setup()
f, axes = plt.subplots(1, 2, figsize=(12, 8.5), dpi=200)
panels = [("halt", "„halt“", "verdrahtet"), ("natuerlich", "„natürlich“", "smartrev")]
refs = {}
out = []
for ax, (col, word, subj) in zip(axes, panels):
    big[f"{col}_pro_1000"] = 1000 * big[col] / big.words
    d = big.sort_values(f"{col}_pro_1000", ascending=False).head(12)
    s = d[d.channel == subj].iloc[0]
    rest = 1000 * (df[col].sum() - s[col]) / (W - s.words)
    labels = [short_channel(c) for c in d.channel]
    colors = [COLORS["accent"] if c == subj else COLORS["muted"] for c in d.channel]
    pos = rank_bars(ax, labels, list(d[f"{col}_pro_1000"]), colors, xlabel=f"{word} pro 1.000 Wörter")
    label_color(ax, {subj: COLORS["accent"]})
    ax.set_xlim(0, 15)
    ax.set_xticks([0, 5, 10, 15])
    refs[col] = (s, rest, pos, ax)
    out.append(d.assign(wort=word)[["wort", "channel", "words", col, f"{col}_pro_1000"]]
               .rename(columns={col: "anzahl", f"{col}_pro_1000": "pro_1000_woerter"}))
f.subplots_adjust(wspace=0.75)

def annotate(f_):
    for col, (s, rest, pos, ax) in refs.items():
        ax.axvline(rest, color=COLORS["fg"], lw=1, ls=":")
        ax.text(rest + 0.3, -0.5, f"übrige Kanäle\n{fmt_num(rest)}", fontsize=12, color=COLORS["fg"], va="bottom")
        ax.text(s[f"{col}_pro_1000"] - 0.3, pos[s.channel], f"jedes {fmt_num(round(1000 / s[f'{col}_pro_1000']))}. Wort",
                ha="right", va="center", fontsize=13, fontweight="bold", color=COLORS["bg"])

save(f, "D-language", "halt-und-natuerlich", "Halt und natürlich",
     "Wie oft „halt“ und „natürlich“ pro 1.000 gesprochenen Wörtern vorkommen, die zwölf Kanäle mit der höchsten Rate (Kanäle ab 20.000 Wörtern, automatische Untertitel).",
     annotate=annotate, data=pd.concat(out).round(2))
for col, (s, rest, pos, ax) in refs.items():
    print(col, s.channel, s[col], round(s[f"{col}_pro_1000"], 2), round(rest, 2), round(1000 / s[f"{col}_pro_1000"]))
