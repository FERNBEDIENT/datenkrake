# D080: "jedoch" per 1 000 words per channel (>= 20 000 words), top 12; Smart Home Nerd talks like print.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/D-language/scripts")
from _lang import *
from chartstyle import fig, save

con = db()
df = word_counts(con, {"jedoch": ["jedoch"], "zudem": ["zudem"], "aeh": ["äh", "ähm", "öhm", "äm"]})
W = df.words.sum()
df["jedoch_pro_1000"] = 1000 * df.jedoch / df.words
big = df[df.words >= 20000].sort_values("jedoch_pro_1000", ascending=False)
top = big.head(12)
subj = "Smart Home Nerd"
s = df[df.channel == subj].iloc[0]
rest = 1000 * (df.jedoch.sum() - s.jedoch) / (W - s.words)
colors = [COLORS["accent"] if c == subj else COLORS["muted"] for c in top.channel]
f, ax = fig()
pos = rank_bars(ax, [short_channel(c) for c in top.channel], list(top.jedoch_pro_1000), colors,
                fmt=lambda v: fmt_num(v, 1) if v else "0", xlabel="„jedoch“ pro 1.000 gesprochene Wörter")
label_color(ax, {subj: COLORS["accent"]})
ax.set_xlim(0, 2.6)

def annotate(f_):
    ax.text(s.jedoch_pro_1000 - 0.03, pos[subj], f"{round(s.jedoch_pro_1000 / rest)}-mal so oft wie der Rest, kein einziges „äh“",
            ha="right", va="center", fontsize=13, fontweight="bold", color=COLORS["bg"])

save(f, "D-language", "schriftdeutsch", "Schriftdeutsch gesprochen",
     "„jedoch“ pro 1.000 gesprochenen Wörtern, die zwölf Kanäle mit der höchsten Rate (Kanäle ab 20.000 Wörtern, automatische Untertitel).",
     annotate=annotate, data=big[["channel", "words", "jedoch", "jedoch_pro_1000", "zudem", "aeh"]].round(3))
print(s.jedoch, s.jedoch_pro_1000, rest, s.jedoch_pro_1000 / rest, s.zudem, s.aeh, s.words)
