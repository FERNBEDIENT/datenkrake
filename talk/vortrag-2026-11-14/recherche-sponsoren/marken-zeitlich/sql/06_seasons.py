# .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/marken-zeitlich/sql/06_seasons.py data/csv-2026-10-30b
#
# Prime Days, Black Friday, Christmas: share of long videos (no Shorts) of the 39 channels with
# a creator code in a Werbezeile (kind = code), per calendar month 2024-2026, and in the
# sale weeks (Amazon Prime Day / Prime Deal Days, Black Friday week) against the rest.
# Needs werbezeilen.csv (01_brand_reach.py). Codes only, because a code is the clearest
# sales signal; "werbung" lines are shown alongside.
import pathlib, sys

import pandas as pd

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
d = pd.read_csv(HERE / "werbezeilen.csv", parse_dates=["pub_local"])
con = connect()
vids = con.execute("""
SELECT v.id, v.pub_local FROM v
WHERE NOT v.short AND EXISTS (SELECT 1 FROM video_descriptions dd WHERE dd.video_id = v.id)
  AND v.pub_local >= '2024-01-01'""").df()
code_v = set(d[d.kind == "code"].video_id)
paid_v = set(d[d.kind != "testgeraet"].video_id)
vids["code"] = vids.id.isin(code_v)
vids["paid"] = vids.id.isin(paid_v)
vids["month"] = vids.pub_local.dt.to_period("M")
m = vids.groupby("month").agg(videos=("id", "size"), code=("code", "sum"), paid=("paid", "sum"))
m["code_pct"] = (100 * m.code / m.videos).round(1)
m["paid_pct"] = (100 * m.paid / m.videos).round(1)
print(m.to_string())
print()

# sale windows (Berlin dates; the week before the event plus the event days)
windows = {
    "Prime Day 2024 (16.-17.7.)": ("2024-07-09", "2024-07-18"),
    "Prime Deal Days 2024 (8.-9.10.)": ("2024-10-01", "2024-10-10"),
    "Black Friday 2024 (29.11.)": ("2024-11-22", "2024-12-03"),
    "Prime Day 2025 (8.-11.7.)": ("2025-07-01", "2025-07-12"),
    "Prime Deal Days 2025 (7.-8.10.)": ("2025-09-30", "2025-10-09"),
    "Black Friday 2025 (28.11.)": ("2025-11-21", "2025-12-02"),
    "Prime Day 2026 (23.-26.6.)": ("2026-06-16", "2026-06-27"),
    "Prime Deal Days 2026 (6.-7.10.)": ("2026-09-29", "2026-10-08"),
}
inside = pd.Series(False, index=vids.index)
for name, (a, b) in windows.items():
    w = (vids.pub_local >= a) & (vids.pub_local < b)
    inside |= w
    print(f"{name}: {w.sum()} long videos, {vids[w].code.sum()} with code "
          f"({100 * vids[w].code.mean():.1f} %), {vids[w].paid.sum()} code or werbung ({100 * vids[w].paid.mean():.1f} %)")
print(f"all sale windows: {inside.sum()} videos, code {100 * vids[inside].code.mean():.1f} %, "
      f"code or werbung {100 * vids[inside].paid.mean():.1f} %")
print(f"rest 2024-2026: {(~inside).sum()} videos, code {100 * vids[~inside].code.mean():.1f} %, "
      f"code or werbung {100 * vids[~inside].paid.mean():.1f} %")
