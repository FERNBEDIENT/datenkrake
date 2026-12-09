# H096: within-channel Spearman rho between duration and views, visible channels with >= 30 long videos.
# Views = max views per video observed 2026-06-15..2026-06-22 (before the 24 Aug view-count break, last week the
# cold tier was polled). Long-form, no livestreams, published 2023-01-01..2026-03-31. Partial rho controls for log(age).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
import numpy as np, pandas as pd
from scipy.stats import spearmanr, rankdata
from chartstyle import db, fig, save, short_channel, HIDDEN_SQL, COLORS
con = db()
df = con.execute(f"""
WITH s AS (SELECT video_id, max(views) AS mv, max(observed_at) AS mo FROM video_stats
           WHERE observed_at BETWEEN '2026-06-15' AND '2026-06-22 23:59:59' AND views > 0 GROUP BY 1)
SELECT c.title AS ch, v.duration_s AS d, s.mv AS views, date_diff('hour', v.published_at, s.mo) / 24.0 AS age_d
FROM videos v JOIN channels c ON c.id = v.channel_id JOIN s ON s.video_id = v.id
WHERE v.channel_id NOT IN {HIDDEN_SQL} AND NOT v.is_short AND NOT v.was_livestream
  AND v.published_at BETWEEN '2023-01-01' AND '2026-03-31 23:59:59'""").df()


def partial(x, y, z):
    rx, ry, rz = rankdata(x), rankdata(y), rankdata(z)
    r = lambda a, b: np.corrcoef(a, b)[0, 1]
    rxy, rxz, ryz = r(rx, ry), r(rx, rz), r(ry, rz)
    return (rxy - rxz * ryz) / np.sqrt((1 - rxz ** 2) * (1 - ryz ** 2))


rows = []
for ch, g in df.groupby("ch"):
    if len(g) < 30:
        continue
    rho, p = spearmanr(g.d, g.views)
    rows.append(dict(kanal=ch, videos=len(g), rho=rho, p=p, rho_partial_alter=partial(g.d, g.views, np.log(g.age_d))))
d = pd.DataFrame(rows).sort_values("rho").reset_index(drop=True)
pos, sigpos, signeg = int((d.rho > 0).sum()), int(((d.rho > 0) & (d.p < .05)).sum()), int(((d.rho < 0) & (d.p < .05)).sum())
print(d.round(3).to_string()); print("channels", len(d), "rho>0", pos, "sig+", sigpos, "sig-", signeg, "median", d.rho.median(), "partial>0", (d.rho_partial_alter > 0).sum())
f, ax = fig(12, 10)
cols = [COLORS["accent"] if r > 0 else COLORS["neg"] for r in d.rho]
ax.hlines(range(len(d)), 0, d.rho, color=COLORS["grid"], lw=1.5)
ax.scatter(d.rho, range(len(d)), color=cols, s=70, zorder=3)
ax.set_yticks(range(len(d))); ax.set_yticklabels([short_channel(k) for k in d.kanal], fontsize=12)
ax.axvline(0, color=COLORS["fg"], lw=1)
ax.xaxis.set_major_formatter(lambda x, _: f"{x:.1f}".replace(".", ",").replace("-", "−"))
ax.grid(axis="x", visible=True); ax.grid(axis="y", visible=False)
ax.set_ylim(-0.7, len(d) - 0.3)
ax.set_xlabel("Rangkorrelation Videolänge zu Aufrufen innerhalb des Kanals")


def ann(f_):
    ax.text(0.98, 0.04, f"positiv in {pos} von {len(d)} Kanälen", transform=ax.transAxes, ha="right", va="bottom", fontsize=14, color=COLORS["accent"])


save(f, "H-durations", "laenger-mehr-aufrufe", "Längere Videos, mehr Aufrufe",
     f"Spearman-Rangkorrelation zwischen Länge und Aufrufen je Kanal; lange Videos (ohne Livestreams) vom 1.1.2023 bis 31.3.2026, Aufrufe Stand 15. bis 22.6.2026; {len(d)} Kanäle mit mindestens 30 Videos.",
     annotate=ann, data=d)
