"""F086, kiosk edition. Median position of the replay peak (marker centre (idx + 0.5) / 100,
score-1 marker, first on ties) per visible channel with at least 10 long-form heatmap videos
(premieres under one hour kept)."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/F-replayed/scripts")
from _common import *

c = db()
Q = """
with pk as (select video_id, arg_max(idx, score) pidx from heatmap_markers group by 1)
select {sel} from pk join videos v on v.id = pk.video_id join channels ch on ch.id = v.channel_id
where {lf} {f} {grp}"""
for nm, f_ in [("all 47", ""), ("kiosk 39", f"and {VIS}")]:
    print(nm, c.execute(Q.format(sel="count(*), median((pidx + 0.5) / 100)", lf=LONGFORM, f=f_, grp="")).fetchone())
g = c.execute(Q.format(sel="ch.title channel, count(*) videos, median((pidx + 0.5) / 100) median_peak_pos, avg((pidx = 0)::int) share_marker0",
                       lf=LONGFORM, f=f"and {VIS}", grp="group by 1 having count(*) >= 10 order by median_peak_pos")).df()
n_all, overall = c.execute(Q.format(sel="count(*), median((pidx + 0.5) / 100)", lf=LONGFORM, f=f"and {VIS}", grp="")).fetchone()
print(g.to_string())

t = g.iloc[::-1].reset_index(drop=True)
SUBJ, CMP = "Spiel und Zeug", "Alex Kly"
f, ax = fig()
y = np.arange(len(t))
cols = [COLORS["accent"] if ch == SUBJ else COLORS["second"] if ch == CMP else COLORS["muted"] for ch in t.channel]
ax.hlines(y, 0, t.median_peak_pos * 100, color=COLORS["grid"], lw=1)
ax.scatter(t.median_peak_pos * 100, y, s=110, color=cols, zorder=3)
ax.set_yticks(y); ax.set_yticklabels([f"{short_channel(ch)} ({v})" for ch, v in zip(t.channel, t.videos)])
ax.set_xlim(0, 70); pct_axis(ax.xaxis)
ax.set_xlabel("Lage der meistgesehenen Stelle (Median, Anteil der Laufzeit)")
hbar_style(ax)


def annotate(fig_):
    ax.axvline(overall * 100, color=COLORS["muted"], lw=1, ls="--")
    ax.text(overall * 100 + 0.6, len(t) - 0.6, f"alle Kanäle: {fmt_pct(overall * 100, 0)}", fontsize=13)
    for ch in (SUBJ, CMP):
        i = list(t.channel).index(ch); v = t.median_peak_pos[i] * 100
        ax.text(v + 1.2, i, fmt_pct(v, 0), va="center", fontsize=13)
    i = list(t.channel).index("achNina") if "achNina" in list(t.channel) else None
    if i is not None:
        ax.text(t.median_peak_pos[i] * 100 + 1.2, i, "meist der allererste Abschnitt", va="center", fontsize=12, color=COLORS["muted"])
    ax.set_ylim(-0.7, len(t) + 0.2)


save(f, THEME, "spitze-je-kanal", "Wo die Spitze liegt, hängt vom Kanal ab",
     f"Median der Lage der meistgesehenen Stelle je Kanal, lange Videos mit Heatmap, Kanäle mit mindestens 10 Videos "
     f"(Zahl in Klammern). Über alle {fmt_num(n_all)} langen Videos liegt sie bei {fmt_pct(overall * 100, 0)} der Laufzeit.",
     annotate=annotate, data=g.round(4))
