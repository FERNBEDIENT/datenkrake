# For each channel with >= 80 long-form thumbnails: the upload at which the face share
# of the next 60 uploads differs most from the previous 60 (min 30 on each side).
import duckdb, pandas as pd
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
f = con.sql("""
select c.title ch, v.published_at, ((t.data->>'$.faces')::int > 0)::int face
from thumbnail_features t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
where not v.is_short order by v.published_at""").df()
res = []
for ch, x in f.groupby("ch"):
    x = x.sort_values("published_at").reset_index(drop=True)
    if len(x) < 80: continue
    v = x.face.values; best = None
    for k in range(30, len(x) - 30):
        a = v[max(0, k - 60):k].mean(); b = v[k:k + 60].mean()
        if best is None or abs(b - a) > abs(best[0]): best = (b - a, k, a, b)
    d, k, a, b = best
    res.append((ch, len(x), x.published_at[k].date(), round(a, 3), round(b, 3), round(d, 3)))
r = pd.DataFrame(res, columns=["ch", "n", "split", "before60", "after60", "diff"])
print(r.sort_values("diff", key=abs, ascending=False).head(8).to_string())
