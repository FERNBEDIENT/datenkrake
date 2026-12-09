"""F144, kiosk edition. Share of long-form videos (premieres under one hour kept) whose replay
peak (score-1 marker, first on ties) starts in the first 30 seconds, per visible channel with
at least 10 heatmap videos; how many of those peaks are marker 0, the opening seconds."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/F-replayed/scripts")
from _common import *

c = db()
Q = """
with pk as (select video_id, arg_max(idx, score) pidx from heatmap_markers group by 1),
p as (select pk.*, h.start_ms ps from pk join heatmap_markers h on h.video_id = pk.video_id and h.idx = pk.pidx)
select {sel} from p join videos v on v.id = p.video_id join channels ch on ch.id = v.channel_id where {lf} {f} {grp}"""
SEL = "count(*) videos, sum((ps < 30000)::int) peak_first30s, avg((ps < 30000)::int) share_first30s, sum((pidx = 0)::int) peak_marker0"
for nm, f_ in [("all 47", ""), ("kiosk 39", f"and {VIS}")]:
    print(nm, c.execute(Q.format(sel=SEL, lf=LONGFORM, f=f_, grp="")).df().to_dict("records"))
g = c.execute(Q.format(sel="ch.title channel, " + SEL, lf=LONGFORM, f=f"and {VIS}",
                       grp="group by 1 having count(*) >= 10 order by share_first30s desc, videos desc")).df()
tot = c.execute(Q.format(sel=SEL, lf=LONGFORM, f=f"and {VIS}", grp="")).df().iloc[0]
print(g.to_string())

t = g.iloc[::-1].reset_index(drop=True)
SUBJ, CMP = "Spiel und Zeug", "simon42"
f, ax = fig()
cols = [COLORS["accent"] if ch == SUBJ else COLORS["second"] if ch == CMP else COLORS["muted"] for ch in t.channel]
ax.barh([f"{short_channel(ch)} ({v})" for ch, v in zip(t.channel, t.videos)], t.share_first30s * 100, color=cols)
ax.set_xlim(0, 100); pct_axis(ax.xaxis)
ax.set_xlabel("Videos, deren meistgesehene Stelle in den ersten 30 Sekunden liegt")
hbar_style(ax)


def annotate(fig_):
    ax.axvline(tot.share_first30s * 100, color=COLORS["muted"], lw=1, ls="--")
    ax.text(tot.share_first30s * 100 + 1, -0.5, f"alle: {fmt_pct(tot.share_first30s * 100, 0)}", fontsize=13, va="center")
    for ch in (SUBJ, CMP):
        i = list(t.channel).index(ch)
        ax.text(t.share_first30s[i] * 100 + 1, i, f"{int(t.peak_first30s[i])} von {int(t.videos[i])}", va="center", fontsize=13)


save(f, THEME, "anfang-als-spitze", "Der Anfang als meistgesehene Stelle",
     f"Anteil der langen Videos mit Heatmap, bei denen die meistgesehene Stelle in den ersten 30 Sekunden beginnt, je Kanal mit "
     f"mindestens 10 Videos (Zahl in Klammern). Über alle {fmt_num(int(tot.videos))} Videos: {fmt_pct(tot.share_first30s * 100, 0)}, "
     f"davon {fmt_num(int(tot.peak_marker0))} von {fmt_num(int(tot.peak_first30s))} genau der erste Abschnitt, also die ersten Sekunden.",
     annotate=annotate, data=g.round(4))
