# I044: spoken "KI" / "kuenstliche Intelligenz" per million transcript words, 2024 vs 2026, per
# channel with >= 20.000 transcribed words in both years; plus the pooled rate per year. Kiosk channels.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/I-history/scripts")
from _i import *

con = db()
s = con.execute(f"""
  select year(v.published_at) y, v.channel_id, c.title ch, v.channel_id in {HIDDEN_SQL} hidden,
         sum(len(string_split(trim(t.text), ' '))) w,
         sum(len(regexp_extract_all(t.text, '(?i)\\bki\\b|künstliche intelligenz'))) ki
  from transcript_segments t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
  where trim(t.text) <> '' group by all""").df()
for label, d in [("all 47", s), ("kiosk", s[~s.hidden])]:
    y = d.groupby("y")[["w", "ki"]].sum()
    print(label, {yr: (round(r.ki * 1e6 / r.w), round(r.w / r.ki)) for yr, r in y.loc[2021:].iterrows()}, "(per Mio., words per KI)")
    p = d.pivot_table(index="ch", columns="y", values=["w", "ki"], aggfunc="sum")
    ok = (p["w"][2024] >= 20000) & (p["w"][2026] >= 20000)
    r24 = p["ki"][2024][ok] * 1e6 / p["w"][2024][ok]; r26 = p["ki"][2026][ok] * 1e6 / p["w"][2026][ok]
    print("  channels", int(ok.sum()), "up", int((r26 > r24).sum()), "median", round(r24.median()), "->", round(r26.median()))
r = pd.DataFrame({"kanal": [short_channel(c) for c in r24.index], "pro_mio_2024": r24.values, "pro_mio_2026": r26.values})
r = r.sort_values("pro_mio_2026").reset_index(drop=True)

f, ax = fig(12, 10); ax.set_axisbelow(True)
for i, row in r.iterrows():
    ax.plot([row.pro_mio_2024, row.pro_mio_2026], [i, i], color=COLORS["muted"], lw=2)
ax.scatter(r.pro_mio_2024, r.index, color=COLORS["second"], s=70, zorder=3, label="2024")
ax.scatter(r.pro_mio_2026, r.index, color=COLORS["accent"], s=90, zorder=3, label="2026")
ax.set_yticks(r.index); ax.set_yticklabels(r.kanal, fontsize=12)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
num_axis(ax.xaxis); ax.set_xlim(0, r.pro_mio_2026.max() * 1.1)
ax.set_xlabel("„KI“ pro Million gesprochener Wörter")
ax.legend(loc="lower right", fontsize=14)
ax.set_ylim(-0.7, len(r) - 0.3)


def annotate(f_):
    ax.text(r.pro_mio_2026.max() * 1.07, 1.5, f"{len(r)} von {len(r)} Kanälen\nsagen 2026 öfter KI als 2024",
            ha="right", va="bottom", color=COLORS["fg"], fontsize=14)


save(f, THEME, "ki-in-jedem-kanal", "Jeder Kanal sagt öfter KI",
     "Gesprochenes „KI“ oder „künstliche Intelligenz“ pro Million Transkript-Wörter, 2024 und 2026 (bis 18.10.), "
     "je Kanal mit mindestens 20.000 transkribierten Wörtern in beiden Jahren. Meist automatische Untertitel.",
     annotate=annotate, data=r.round(1))
