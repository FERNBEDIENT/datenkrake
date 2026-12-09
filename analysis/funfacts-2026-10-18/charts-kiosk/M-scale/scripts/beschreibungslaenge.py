"""M128: length of all description versions, with YouTube's 5 000-character limit.
Kiosk channels only. Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, COLORS, fmt_num, HIDDEN_SQL
import numpy as np
from matplotlib.ticker import FuncFormatter

c = db()
df = c.execute(f"""select d.video_id, ch.title as channel, length(d.description) as chars
  from video_descriptions d join videos v on v.id = d.video_id join channels ch on ch.id = v.channel_id
  where v.channel_id not in {HIDDEN_SQL}""").df()
cap = df[df.chars == 5000]
med = df.chars.median()
print(len(df), "versions; median", med, "; at 5000:", len(cap), cap.channel.value_counts().to_dict(), "videos", cap.video_id.nunique())

f, ax = fig()
ax.hist(df.chars, bins=np.arange(0, 5101, 100), histtype="step", lw=2.2, color=COLORS["second"])
ax.axvline(5000, color=COLORS["accent"], lw=2)
ax.text(4950, ax.get_ylim()[1] * 0.95, "Grenze bei YouTube:\n5.000 Zeichen", color=COLORS["accent"], ha="right", va="top", fontsize=13)
ax.set_xlim(0, 5200)
ax.set_xlabel("Länge der Videobeschreibung in Zeichen (100er-Klassen)")
ax.set_ylabel("Beschreibungen")
fmt = FuncFormatter(lambda x, _: fmt_num(x, 0))
ax.xaxis.set_major_formatter(fmt); ax.yaxis.set_major_formatter(fmt)


def note(fg):
    ax.axvline(med, color=COLORS["fg"], lw=1, ls="--")
    ax.text(med + 60, ax.get_ylim()[1] * 0.92, f"Median {fmt_num(med, 0)} Zeichen", color=COLORS["fg"], fontsize=13)
    ax.annotate(f"genau 5.000: {len(cap)} Beschreibungen", (5000, 1), xytext=(4100, ax.get_ylim()[1] * 0.45),
                color=COLORS["accent"], fontsize=13, ha="center", arrowprops=dict(arrowstyle="-", color=COLORS["accent"], lw=1))


save(f, "M-scale", "beschreibungslaenge",
     "Bis an die Grenze beschrieben",
     f"Länge aller {fmt_num(len(df), 0)} Versionen von Videobeschreibungen, ohne die im Kiosk ausgeblendeten Kanäle; Linie: YouTubes Höchstgrenze von 5.000 Zeichen. Snapshot 18.10.2026.",
     annotate=note, data=df)
