"""A001: Alex Kly, kiu5DGCIEBw: views went from 2.254 (24 Aug) to 724.629 (last poll 24 Sep), likes 92 -> 97.
Daily maxima of views and likes, zero-view rows dropped. Two panels with a shared time axis
(the fact is the pairing of the two series). The video is in the cool tier: last poll 24 Sep."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/A-growth/scripts")
from _common import *
import matplotlib.pyplot as plt, matplotlib.dates as mdates

c = db()
d = c.execute(f"""select s.observed_at::date as tag, max(s.views) as aufrufe, max(s.likes) as likes
  from video_stats s join videos v on v.id = s.video_id
  where s.video_id = 'kiu5DGCIEBw' and s.views > 0 and v.channel_id not in {HIDDEN_SQL}
  group by 1 order by 1""").df()
d["tag"] = pd.to_datetime(d.tag)
r0 = d[d.tag == "2026-08-24"].iloc[0]; r1 = d.iloc[-1]
print("24 Aug:", r0.aufrufe, r0.likes, " last:", r1.tag.date(), r1.aufrufe, r1.likes)

# NaN row inside the collector blackout so the lines break there
p = pd.concat([d, pd.DataFrame({"tag": [pd.Timestamp("2026-08-10")]})]).sort_values("tag")

__import__("chartstyle").setup()
f, (ax1, ax2) = plt.subplots(2, 1, figsize=(12, 7.5), dpi=200, sharex=True, gridspec_kw={"height_ratios": [2, 1], "hspace": 0.12})
ax1.plot(p.tag, p.aufrufe, color=COLORS["accent"], lw=2.4)
ax2.plot(p.tag, p.likes, color=COLORS["second"], lw=2.4)
ax1.set_ylabel("Aufrufe"); ax2.set_ylabel("Likes")
num_axis(ax1.yaxis); num_axis(ax2.yaxis)
ax1.set_ylim(0, 800000); ax2.set_ylim(0, 120)
ax2.xaxis.set_major_locator(mdates.MonthLocator(bymonthday=[1, 15]))
from matplotlib.ticker import FuncFormatter
ax2.xaxis.set_major_formatter(FuncFormatter(lambda x, _: de_date(mdates.num2date(x).replace(tzinfo=None))))
for ax in (ax1, ax2):
    ax.axvline(SPLIT, color=COLORS["muted"], lw=1, ls="--")

def annotate(fig_):
    ax1.annotate(f"24. Aug.: {r0.aufrufe:,} Aufrufe".replace(",", "."), (r0.tag, r0.aufrufe), xytext=(-260, 90),
                 textcoords="offset points", arrowprops=dict(color=COLORS["muted"], arrowstyle="->"))
    ax1.annotate(f"{de_date(r1.tag)}: {r1.aufrufe:,} Aufrufe".replace(",", "."), (r1.tag, r1.aufrufe), xytext=(pd.Timestamp("2026-07-27"), 640000),
                 textcoords="data", va="center", arrowprops=dict(color=COLORS["muted"], arrowstyle="->"))
    ax2.annotate(f"{int(r0.likes)} Likes", (r0.tag, r0.likes), xytext=(-110, -38), textcoords="offset points",
                 arrowprops=dict(color=COLORS["muted"], arrowstyle="->"))
    ax2.annotate(f"{int(r1.likes)} Likes", (r1.tag, r1.likes), xytext=(-110, -38), textcoords="offset points",
                 arrowprops=dict(color=COLORS["muted"], arrowstyle="->"))
    ax1.text(SPLIT, 790000, " neue Zählweise ab 24. Aug.", color=COLORS["muted"], fontsize=12, va="top")

save(f, THEME, "aufrufe-ohne-likes", "Aufrufe ohne Likes",
     "Alex Kly, 'Schaffe ich EXTREM Stromkosten mit dynamischen Stromtarif zu sparen?' (kiu5DGCIEBw): "
     "Aufrufe und Likes pro Tag (Tagesmaximum). Vom 24. Aug. (2.254 Aufrufe, 92 Likes) bis zur letzten Abfrage "
     "am 24. Sept. (724.629 Aufrufe, 97 Likes). Lücke 7.–15. Aug. = Ausfall des Sammlers.",
     annotate=annotate, data=d.assign(tag=d.tag.dt.date))
