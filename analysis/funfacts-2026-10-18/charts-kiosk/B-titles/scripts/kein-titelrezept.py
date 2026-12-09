# B021: in decided title A/B tests, no title trait wins. For each winner-loser pair where exactly one
# title has the trait, count how often the audience picked the version with it vs without it.
# Test definition from the explorer's common.ab_tests (published before 2026-10-03). Kiosk channels.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/B-titles/scripts")
sys.path.insert(0, "analysis/funfacts-2026-10-18/B-titles/sql")
from _b import *
from common import ab_tests, features

con = db()
hidden_titles = set(con.execute("select title from kiosk_hidden_channels").df().title)
t0 = ab_tests(con)
TRAITS = [("question", "Fragezeichen"), ("digit", "Zahl"), ("exclaim", "Ausrufezeichen")]
rows = []
for label, t in [("all 47", t0), ("kiosk", t0[~t0.channel.isin(hidden_titles)])]:
    t = t.copy(); F = pd.DataFrame([features(s) for s in t.nt], index=t.index); t = pd.concat([t, F], axis=1)
    w = t[t.win].set_index("video_id"); l = t[~t.win]; pairs = l.join(w, on="video_id", rsuffix="_w")
    print(label, "tests", t.video_id.nunique(), "pairs", len(pairs), "channels", t.channel.nunique())
    for f_, name in TRAITS:
        mit = int((pairs[f_ + "_w"] & ~pairs[f_]).sum()); ohne = int((~pairs[f_ + "_w"] & pairs[f_]).sum())
        print(f"  {name}: mit {mit} ohne {ohne}")
        if label == "kiosk":
            rows.append(dict(merkmal=name, version_mit_gewann=mit, version_ohne_gewann=ohne))
d = pd.DataFrame(rows)

f, ax = fig(12, 5.5); ax.set_axisbelow(True)
y = range(len(d))[::-1]
h = 0.36
ax.barh([i + h / 2 for i in y], d.version_mit_gewann, height=h, color=COLORS["accent"])
ax.barh([i - h / 2 for i in y], d.version_ohne_gewann, height=h, color=COLORS["second"])
ax.set_yticks(list(y)); ax.set_yticklabels(d.merkmal, fontsize=15)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
for i, r in zip(y, d.itertuples()):
    ax.text(r.version_mit_gewann + 0.8, i + h / 2, f"mit: {r.version_mit_gewann}", va="center", color=COLORS["accent"], fontsize=14)
    ax.text(r.version_ohne_gewann + 0.8, i - h / 2, f"ohne: {r.version_ohne_gewann}", va="center", color=COLORS["second"], fontsize=14)
ax.set_xlim(0, d[["version_mit_gewann", "version_ohne_gewann"]].values.max() * 1.25)
ax.set_xlabel("Titel-Duelle, die diese Version gewonnen hat")


def annotate(f_):
    q = d.iloc[0]
    ax.text(ax.get_xlim()[1] * 0.98, y[0] + 0.62, f"{q.version_mit_gewann} zu {q.version_ohne_gewann}: Zufall",
            ha="right", va="center", color=COLORS["fg"], fontsize=14)


save(f, THEME, "kein-titelrezept", "Kein Titelrezept gewinnt die Titeltests",
     "Entschiedene Titel-A/B-Tests (Videos bis 2.10.2026): Paare aus Gewinner- und Verlierertitel, bei denen nur einer "
     "das Merkmal hat. Gezählt, wie oft das Publikum die Version mit bzw. ohne Fragezeichen, Zahl oder Ausrufezeichen gewählt hat.",
     annotate=annotate, data=d)
