# B072: the YouTube cliche "Ich habe X getestet" barely exists here; "im Test" is the norm.
# Current titles of all videos (long-form and Shorts). Kiosk channels.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/B-titles/scripts")
from _b import *

con = db()
P = [("„im Test“", r"\bim test\b"), ("„Review“", r"review"), ("„getestet“", r"getestet"),
     ("„Ich habe … getestet“", r"\bich habe\b.*\bgetestet\b")]
rows = []
for hidden in (True, False):
    v = videos(con, hidden)
    for name, pat in P:
        m = v.t.str.contains(pat, case=False, regex=True)
        print("all 47" if hidden else "kiosk", name, int(m.sum()), "titles,", v[m].channel_id.nunique(), "channels")
        if not hidden:
            rows.append(dict(muster=name, titel=int(m.sum()), kanaele=int(v[m].channel_id.nunique())))
    print("  videos", len(v))
d = pd.DataFrame(rows)

f, ax = fig(12, 5); ax.set_axisbelow(True)
y = list(range(len(d)))[::-1]
col = [COLORS["accent"] if "Ich habe" in m else COLORS["muted"] for m in d.muster]
ax.barh(y, d.titel, color=col, height=0.62)
ax.set_yticks(y); ax.set_yticklabels(d.muster, fontsize=15)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
num_axis(ax.xaxis); ax.set_xlim(0, d.titel.max() * 1.18)
ax.set_xlabel("Titel")
for i, r in zip(y, d.itertuples()):
    ax.text(r.titel + d.titel.max() * 0.01, i, fmt_num(r.titel), va="center", color=COLORS["fg"], fontsize=14)


def annotate(f_):
    ax.text(d.titel.max() * 0.06, y[-1], f"in {fmt_num(len(videos(con)))} Videos", va="center", color=COLORS["accent"], fontsize=14)


save(f, THEME, "ich-habe-getestet", "„Ich habe X getestet“ gibt es hier kaum",
     "Anzahl der aktuellen Videotitel (lange Videos und Shorts) mit dem jeweiligen Muster, ohne Groß-/Kleinschreibung.",
     annotate=annotate, data=d)
