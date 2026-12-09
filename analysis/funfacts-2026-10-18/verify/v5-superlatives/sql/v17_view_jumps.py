# Biggest view jumps: consecutive-poll rate, one-hour gain, 24-hour gain.
# Cleaning: views > 0 only (zero = missing), polls from 2026-06-08 on, drop polls
# below 90 % of the running maximum (stale replicas / dips), windows must not
# touch the blackout 2026-08-07 00:00 .. 2026-08-15 14:00.
# Hour gain: pairs of polls 55..65 min apart, gain scaled to 60 min.
# Day gain: pairs 23..25 h apart, gain scaled to 24 h. Also unscaled, N-style.
# usage (repo root): .venv-analysis/Scripts/python.exe <this file>
import duckdb, numpy as np, pandas as pd
c = duckdb.connect('data/csv-2026-10-18/datenkrake.duckdb', read_only=True)
c.execute("SET memory_limit='3GB'")
df = c.execute("""select video_id, epoch(observed_at) t, views from video_stats
  where views > 0 and observed_at >= '2026-06-08' order by video_id, observed_at""").df()
meta = c.execute("select v.id video_id, c.title ch, v.is_short, v.published_at from videos v join channels c on c.id=v.channel_id").df().set_index('video_id')
B0 = pd.Timestamp('2026-08-07 00:00').timestamp(); B1 = pd.Timestamp('2026-08-15 14:00').timestamp()
SPLIT = pd.Timestamp('2026-08-24').timestamp()
rows_c, rows_h, rows_d = [], [], []
def best_window(t, v, lo, hi, scale):
    j_lo = np.searchsorted(t, t + lo, 'left'); j_hi = np.searchsorted(t, t + hi, 'right') - 1
    out = None
    for i in np.nonzero(j_hi >= j_lo)[0]:
        js = np.arange(j_lo[i], j_hi[i] + 1)
        js = js[~((t[i] < B1) & (t[js] > B0))]
        if len(js) == 0: continue
        dt = t[js] - t[i]; g = v[js] - v[i]
        k = np.argmax(g / dt)
        cand = (g[k] / dt[k] * scale, g[k], dt[k], t[i], t[js[k]], v[i], v[js[k]])
        if out is None or cand[0] > out[0]: out = cand
    return out
for vid, g in df.groupby('video_id', sort=False):
    t = g.t.to_numpy(float); v = g.views.to_numpy(float)
    keep = v >= 0.9 * np.maximum.accumulate(v)
    t, v = t[keep], v[keep]
    if len(t) < 2: continue
    _, ix = np.unique(t, return_index=True); t, v = t[ix], v[ix]
    dt = np.diff(t); dv = np.diff(v)
    ok = (dt >= 240) & (dt <= 7200) & ~((t[:-1] < B1) & (t[1:] > B0))
    if ok.any():
        r = np.where(ok, dv / dt * 3600, -1); k = r.argmax()
        rows_c.append((vid, r[k], dv[k], dt[k] / 60, t[k], v[k], v[k + 1]))
    h = best_window(t, v, 55 * 60, 65 * 60, 3600)
    if h: rows_h.append((vid,) + h)
    d = best_window(t, v, 23 * 3600, 25 * 3600, 86400)
    if d: rows_d.append((vid,) + d)
def show(rows, cols, name):
    x = pd.DataFrame(rows, columns=cols).sort_values(cols[1], ascending=False)
    x = x.join(meta, on='video_id')
    for col in ('t0', 't1'):
        if col in x: x[col] = pd.to_datetime(x[col], unit='s').dt.strftime('%m-%d %H:%M')
    print('=====', name); print(x.head(6).to_string(index=False))
    pre = x[pd.to_datetime(x.published_at) < pd.Timestamp('2026-08-24')]
    print('-- best for a video published before 24 Aug:'); print(pre.head(2).to_string(index=False)); print()
show(rows_c, ['video_id', 'rate_per_h', 'gain', 'min', 't0', 'v0', 'v1'], 'consecutive polls 4 min..2 h, views/h')
show(rows_h, ['video_id', 'per_60min', 'gain', 'dt_s', 't0', 't1', 'v0', 'v1'], 'one hour (55..65 min, scaled to 60)')
show(rows_d, ['video_id', 'per_24h', 'gain', 'dt_s', 't0', 't1', 'v0', 'v1'], '24 h (23..25 h, scaled to 24 h)')
