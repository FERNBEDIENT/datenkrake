# C008 (kiosk edition): the face switch of SmartHome yourself in March 2020, long-form thumbnails.
# Split date from C-thumbnails/sql/02_face_switch_scan.py (largest jump in a 60-upload window),
# rerun on the visible channels only: SmartHome yourself is the largest switch there.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_pct, COLORS, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter
import matplotlib.dates as mdates, pandas as pd

con = db()
d = con.sql(f"""
select v.id as video_id, v.published_at, ((t.data->>'$.faces')::int > 0)::int as face
from thumbnail_features t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
where c.title = 'SmartHome yourself' and not v.is_short and v.channel_id not in {HIDDEN_SQL}
order by v.published_at""").df()
SPLIT = pd.Timestamp("2020-03-08")
d["after"] = d.published_at >= SPLIT
d["share_last_20"] = d.face.rolling(20, min_periods=10).mean()
s = d.groupby("after").face.agg(["size", "mean"]); print(s)
b, a = s.loc[False, "mean"] * 100, s.loc[True, "mean"] * 100

f, ax = fig()
ax.plot(d.published_at, d.share_last_20 * 100, color=COLORS["accent"], lw=2.2, drawstyle="steps-post")
ax.scatter(d.published_at, d.face * 104 - 2, s=7, color=COLORS["muted"], alpha=0.6, lw=0, clip_on=False)
ax.set_ylim(-5, 108)
ax.yaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x)))
ax.set_yticks([0, 25, 50, 75, 100])
ax.set_ylabel("Thumbnails mit Gesicht (letzte 20 Uploads)")
ax.xaxis.set_major_locator(mdates.YearLocator(2)); ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
ax.set_axisbelow(True)

def note(f_):
    ax.axvline(SPLIT, color=COLORS["fg"], lw=0.8, ls="--")
    ax.text(SPLIT, 50, "  8. März 2020", color=COLORS["fg"], fontsize=13, va="center")
    ax.text(pd.Timestamp("2016-01-01"), 45, f"vorher {fmt_pct(b)}", color=COLORS["accent"], fontsize=14)
    ax.text(pd.Timestamp("2021-06-01"), 70, f"danach {fmt_pct(a)}", color=COLORS["accent"], fontsize=14)

save(f, "C-thumbnails", "gesicht-ab-maerz-2020", "SmartHome yourself zeigt ab 2020 Gesicht",
     f"Anteil der langen Videos von SmartHome yourself mit erkanntem Gesicht im Thumbnail, gleitend über 20 Uploads; Punkte oben/unten = einzelnes Thumbnail mit/ohne Gesicht. Vor dem 8. März 2020 {fmt_pct(b)}, danach {fmt_pct(a)}.",
     annotate=note, data=d[["video_id", "published_at", "face", "share_last_20"]])
