# Shannon entropy (bits) of the Berlin upload hour (24 bins, max 4.58) and weekday (7 bins, max 2.81)
# per channel, all time and since 2024-10-18. Run from repo root.
import sys; sys.stdout.reconfigure(encoding="utf-8")
import duckdb, numpy as np, pandas as pd
pd.set_option("display.width", 250)
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df = con.execute("select c.title ch, v.published_at utc from videos v join channels c on c.id=v.channel_id").df()
loc = pd.to_datetime(df.utc).dt.tz_localize("UTC").dt.tz_convert("Europe/Berlin")
df["h"], df["wd"] = loc.dt.hour, loc.dt.dayofweek
def ent(x, k):
    p = np.bincount(x, minlength=k) / len(x); p = p[p > 0]; return float(-(p * np.log2(p)).sum())
rows = []
for ch, g in df.groupby("ch"):
    r = g[g.utc >= "2024-10-18"]
    rows.append(dict(ch=ch, n=len(g), H_hour=ent(g.h.values, 24), H_wd=ent(g.wd.values, 7),
                     n_2y=len(r), H_hour_2y=ent(r.h.values, 24) if len(r) > 1 else np.nan,
                     H_wd_2y=ent(r.wd.values, 7) if len(r) > 1 else np.nan))
t = pd.DataFrame(rows)
big = t[t.n >= 100]
print("channels with >= 100 uploads, all time, by hour entropy:")
print(big.sort_values("H_hour").round(2).to_string())
print("\nsince 2024-10-18, channels with >= 100 uploads in that window:")
print(t[t.n_2y >= 100].sort_values("H_hour_2y").round(2).to_string())
