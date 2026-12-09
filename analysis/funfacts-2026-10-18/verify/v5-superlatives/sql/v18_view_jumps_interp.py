# Exact-length windows: from every clean poll, views exactly 60 min / 24 h later,
# linearly interpolated between the two polls that bracket the end point.
# The bracketing polls may be at most 15 min (hour) / 3 h (day) apart.
# Same cleaning as v17 (views > 0, from 2026-06-08, drop < 90 % of running max,
# no window touching the blackout 2026-08-07 00:00 .. 08-15 14:00).
import duckdb, numpy as np, pandas as pd
c = duckdb.connect('data/csv-2026-10-18/datenkrake.duckdb', read_only=True)
c.execute("SET memory_limit='3GB'")
df = c.execute("""select video_id, epoch(observed_at) t, views from video_stats
  where views > 0 and observed_at >= '2026-06-08' order by video_id, observed_at""").df()
meta = c.execute("select v.id video_id, c.title ch, v.published_at from videos v join channels c on c.id=v.channel_id").df().set_index('video_id')
B0 = pd.Timestamp('2026-08-07 00:00').timestamp(); B1 = pd.Timestamp('2026-08-15 14:00').timestamp()
res = {3600: [], 86400: []}; maxgap = {3600: 900, 86400: 3 * 3600}
for vid, g in df.groupby('video_id', sort=False):
    t = g.t.to_numpy(float); v = g.views.to_numpy(float)
    keep = v >= 0.9 * np.maximum.accumulate(v); t, v = t[keep], v[keep]
    _, ix = np.unique(t, return_index=True); t, v = t[ix], v[ix]
    if len(t) < 3: continue
    for L in (3600, 86400):
        te = t + L; j = np.searchsorted(t, te, 'left')
        ok = (j < len(t)) & (j > 0)
        j = np.clip(j, 1, len(t) - 1)
        gap = t[j] - t[j - 1]
        ok &= (gap <= maxgap[L]) & ~((t < B1) & (te > B0))
        if not ok.any(): continue
        ve = v[j - 1] + (v[j] - v[j - 1]) * (te - t[j - 1]) / np.where(gap > 0, gap, 1)
        gain = np.where(ok, ve - v, -1); k = gain.argmax()
        res[L].append((vid, round(gain[k]), pd.to_datetime(t[k], unit='s').strftime('%m-%d %H:%M'), v[k], round(ve[k])))
for L, name in ((3600, 'exact 60 min'), (86400, 'exact 24 h')):
    x = pd.DataFrame(res[L], columns=['video_id', 'gain', 't0', 'v0', 'v_end']).sort_values('gain', ascending=False).join(meta, on='video_id')
    print('=====', name); print(x.head(5).to_string(index=False))
    print(x[pd.to_datetime(x.published_at) < pd.Timestamp('2026-08-24')].head(2).to_string(index=False)); print()
