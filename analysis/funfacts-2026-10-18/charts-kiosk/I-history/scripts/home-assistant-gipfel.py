# I100: Home Assistant in long-form titles peaked in 2024. Channel-balanced share per year (channels
# with >= 5 long-form videos that year), plus the 14-channel check and the spoken rate. Kiosk channels.
import sys, re; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/I-history/scripts")
from _i import *

con = db()
v = con.execute(f"""select v.id, v.title, year(v.published_at) as year, v.is_short, c.title as channel,
    v.channel_id in {HIDDEN_SQL} as hidden from videos v join channels c on c.id = v.channel_id""").df()
v["ha"] = v.title.str.contains(re.compile(r"home ?assistant|#homeassistant", re.I))
for label, d0 in [("all 47", v), ("kiosk", v[~v.hidden])]:
    d = d0[~d0.is_short]
    pooled = (100 * d.groupby("year").ha.mean()).round(1)
    g = d.groupby(["channel", "year"]); n = g.size().unstack(); s = 100 * g.ha.mean().unstack()
    ok = (n[2024] >= 10) & (n[2026] >= 10) & (s[2024] >= 25)
    print(label, "pooled", pooled.loc[2019:].to_dict(), "| channels", int(ok.sum()), "lower in 2026", int((s[2026][ok] < s[2024][ok]).sum()))
sp = con.execute(f"""select year(v.published_at) y, sum(len(string_split(trim(t.text), ' '))) w,
    sum(len(regexp_extract_all(t.text, '(?i)home ?assistant'))) ha
    from transcript_segments t join videos v on v.id = t.video_id
    where trim(t.text) <> '' and v.published_at >= '2024-01-01' and {where_visible()} group by 1 order by 1""").df()
print("kiosk spoken per Mio.", {int(r.y): round(r.ha * 1e6 / r.w) for r in sp.itertuples()})
d = v[~v.hidden & ~v.is_short & (v.year >= 2019)]
pc = d.groupby(["year", "channel"]).agg(n=("id", "size"), ha=("ha", "mean")).reset_index()
pc = pc[pc.n >= 5]
b = pc.groupby("year").agg(ha_pct=("ha", "mean"), kanaele=("channel", "size")).reset_index(); b["ha_pct"] *= 100
print(b.round(1).to_string())

f, ax = fig(); ax.set_axisbelow(True)
ax.plot(b.year, b.ha_pct, color=COLORS["accent"], lw=3, marker="o", ms=7)
ax.set_xlim(2018.6, 2026.6); ax.set_ylim(0, 45); year_axis(ax); pct_axis(ax.yaxis)
ax.set_ylabel("Anteil der Titel langer Videos mit Home Assistant")
peak = b.loc[b.ha_pct.idxmax()]


def annotate(f_):
    ax.annotate(f"{int(peak.year)}: {fmt_pct(peak.ha_pct, 0)}", xy=(peak.year, peak.ha_pct), xytext=(0, 16),
                textcoords="offset points", ha="center", color=COLORS["fg"], fontsize=15)
    last = b.iloc[-1]
    ax.annotate(f"2026: {fmt_pct(last.ha_pct, 0)}", xy=(last.year, last.ha_pct), xytext=(0, -30),
                textcoords="offset points", ha="center", color=COLORS["fg"], fontsize=15)


save(f, THEME, "home-assistant-gipfel", "Home Assistant in Titeln: Gipfel 2024",
     "Anteil der Titel langer Videos, die Home Assistant nennen, je Jahr, 2019 bis 2026 (bis 18.10.), als Mittel über die "
     "Kanäle mit mindestens 5 langen Videos im Jahr. Aktuelle Titel noch vorhandener Videos.", annotate=annotate, data=b.round(2))
