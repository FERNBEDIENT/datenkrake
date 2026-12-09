"""A002, kiosk edition. The original fact (a hidden channel overtakes Spiel und Zeug) does not
exist among the visible channels: Spiel und Zeug is the biggest visible channel on every day.
What is true instead: the biggest channel gained little, simon42 took a third of all new
subscribers. Gain = last minus first daily maximum of displayed subscribers from 2026-06-20,
summed net over all 39 visible channels."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/A-growth/scripts")
from _common import *

c = db()
d = daily_subs(c)
g = d.sort_values("tag").groupby("title").agg(start=("subs", "first"), ende=("subs", "last")).reset_index()
g["zuwachs"] = g.ende - g.start
tot = g.zuwachs.sum()
g["anteil_pct"] = 100 * g.zuwachs / tot
g = g.sort_values("zuwachs", ascending=False)
# biggest visible channel on every day?
top = d.loc[d.groupby("tag").subs.idxmax()].title.unique()
print("biggest each day:", top, " total net gain:", tot)
print(g.head(6).to_string())

top10 = g.head(10).iloc[::-1]
f, ax = fig()
cols = [COLORS["accent"] if t == "simon42" else (COLORS["second"] if t == "Spiel und Zeug" else COLORS["muted"]) for t in top10.title]
ax.barh([short_channel(t) for t in top10.title], top10.zuwachs, color=cols)
num_axis(ax.xaxis); ax.set_xlabel("neue Abonnenten seit 20. Juni")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.set_axisbelow(True)

def annotate(fig_):
    for i, (t, z, p) in enumerate(zip(top10.title, top10.zuwachs, top10.anteil_pct)):
        if t in ("simon42", "Spiel und Zeug", "SmartHomeFox"):
            extra = ", größter Kanal" if t == "Spiel und Zeug" else ""
            ax.text(z + 600, i, f"{fmt_num(z)} ({fmt_pct(p, 0)} aller neuen{extra})", va="center", fontsize=13)
    ax.set_xlim(0, g.zuwachs.max() * 1.45)

save(f, THEME, "wer-die-abonnenten-bekommt", "Wer die neuen Abonnenten bekommt",
     f"Netto-Zuwachs an Abonnenten vom 20. Juni bis 18. Okt. 2026 (Tagesmaxima, von YouTube auf 3 Stellen gerundet), "
     f"die zehn Kanäle mit dem größten Zuwachs. Alle 39 Kanäle zusammen: {fmt_num(tot)}. Spiel und Zeug ist der größte Kanal, "
     f"simon42 bekam ein Drittel des Zuwachses.", annotate=annotate, data=g)
