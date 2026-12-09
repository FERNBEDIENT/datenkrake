# D009: "in the end" words that belong to one channel: share of all uses said by the top channel vs its share of all words.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/D-language/scripts")
from _lang import *
from chartstyle import fig, save
import pandas as pd

con = db()
words = ["letztendlich", "letztlich", "offenbar"]
df = word_counts(con, {w: [w] for w in words})
W = df.words.sum()
rows = []
for w in words:
    top = df.sort_values(w, ascending=False).iloc[0]
    rows.append(dict(wort=w, channel=top.channel, n_kanal=int(top[w]), n_gesamt=int(df[w].sum()),
                     anteil_wort_pct=100 * top[w] / df[w].sum(), anteil_alle_woerter_pct=100 * top.words / W))
out = pd.DataFrame(rows)
f, ax = fig(12, 6.75)
ax.set_axisbelow(True)
n = len(out); y = [2 * (n - 1 - i) for i in range(n)]
h = 0.7
ax.barh([v + h / 2 for v in y], out.anteil_wort_pct, height=h, color=COLORS["accent"], label="Anteil an allen Verwendungen des Worts")
ax.barh([v - h / 2 for v in y], out.anteil_alle_woerter_pct, height=h, color=COLORS["muted"], label="Anteil an allen gesprochenen Wörtern")
ax.set_yticks(y)
ax.set_yticklabels([f"„{r.wort}“\n{short_channel(r.channel)}" for r in out.itertuples()])
ax.tick_params(axis="y", length=0)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
ax.set_xlim(0, 100)
ax.xaxis.set_major_formatter(FuncFormatter(lambda v, _: fmt_pct(v, 0)))
ax.legend(loc="lower center", bbox_to_anchor=(0.5, 1.0), ncol=2)

def annotate(f_):
    for yi, r in zip(y, out.itertuples()):
        ax.text(r.anteil_wort_pct + 1, yi + h / 2, fmt_pct(r.anteil_wort_pct, 0), va="center",
                fontsize=14, fontweight="bold", color=COLORS["accent"])
        ax.text(r.anteil_alle_woerter_pct + 1, yi - h / 2, fmt_pct(r.anteil_alle_woerter_pct, 0), va="center", fontsize=13, color=COLORS["fg"])

save(f, "D-language", "ein-wort-ein-besitzer", "Ein Wort, ein Besitzer",
     "Für drei Wörter: welcher Anteil aller Verwendungen auf den Kanal entfällt, der es am häufigsten sagt, verglichen mit seinem Anteil an allen gesprochenen Wörtern (automatische Untertitel).",
     annotate=annotate, data=out.round(2))
print(out.round(1).to_string())
