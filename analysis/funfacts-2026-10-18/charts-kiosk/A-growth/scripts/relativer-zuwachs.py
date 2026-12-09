"""A067: SmartHomeFox crossed 100.000 subscribers (11 Jul 2026) and has the biggest relative gain of any
visible channel that started above 10.000. Daily maxima from 2026-06-20; crossing time from raw rows."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/A-growth/scripts")
from _subs_upload import *

c = db()
g = subs_and_uploads(c)
g = g[g.start >= 10000].sort_values("zuwachs_pct", ascending=False)
print(g[["title", "start", "ende", "zuwachs_pct"]].head(5).to_string())
cross = c.execute("""select min(observed_at) from channel_stats cs join channels c on c.id = cs.channel_id
   where c.title = 'SmartHomeFox' and subscribers >= 100000""").fetchone()[0]
print("100k first read:", cross)
p = g.iloc[::-1]
f, ax = fig(12, 8)
cols = [COLORS["accent"] if t == "SmartHomeFox" else COLORS["muted"] for t in p.title]
ax.barh([short_channel(t) for t in p.title], p.zuwachs_pct, color=cols)
from matplotlib.ticker import FuncFormatter
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))
ax.set_xlabel("Zuwachs an Abonnenten seit 20. Juni")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.set_axisbelow(True)
ax.tick_params(axis="y", labelsize=11)
ax.axvline(0, color=COLORS["muted"], lw=1)

def annotate(fig_):
    r = g.iloc[0]
    ax.text(r.zuwachs_pct + 1, len(p) - 1, f"{fmt_num(r.start)} → {fmt_num(r.ende)}, 100.000 am {pd.Timestamp(cross):%d.%m.%Y}",
            va="center", fontsize=12)
    ax.set_xlim(right=r.zuwachs_pct * 1.6)

save(f, THEME, "relativer-zuwachs", "SmartHomeFox wächst am stärksten",
     "Zuwachs an Abonnenten in Prozent vom 20. Juni bis 18. Okt. 2026 (Tagesmaxima, von YouTube auf 3 Stellen gerundet), "
     "Kanäle mit mindestens 10.000 Abonnenten am 20. Juni. SmartHomeFox überschritt am 11. Juli die 100.000.",
     annotate=annotate, data=g.assign(hunderttausend_am=str(cross)))
