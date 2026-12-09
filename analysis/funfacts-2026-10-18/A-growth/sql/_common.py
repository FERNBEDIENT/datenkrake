"""Shared helpers for the A-growth scripts. Opens the snapshot read-only."""
import duckdb, numpy as np, pandas as pd

DB = "data/csv-2026-10-18/datenkrake.duckdb"
BL0 = pd.Timestamp("2026-08-07 00:00")   # blackout start
BL1 = pd.Timestamp("2026-08-15 14:00")   # blackout end
RAMP_END = pd.Timestamp("2026-06-08")    # ragged coverage before this
SPLIT = pd.Timestamp("2026-08-24")       # view-count definition change
EXPORT = pd.Timestamp("2026-10-18 22:08")


def con():
    c = duckdb.connect(DB, read_only=True)
    c.execute("SET memory_limit='3GB'")
    return c


def videos(c):
    return c.execute("""select v.*, c.title as channel from videos v
                        join channels c on c.id = v.channel_id""").df()


def series(c, published_from="2026-06-08"):
    """video_stats for videos published from a date; zero views (field missing) dropped."""
    return c.execute(f"""
        select s.video_id, s.observed_at, s.views, s.likes, v.published_at, v.is_short,
               v.channel_id, ch.title as channel
        from video_stats s join videos v on v.id = s.video_id
        join channels ch on ch.id = v.channel_id
        where v.published_at >= timestamp '{published_from}' and s.views > 0
        order by s.video_id, s.observed_at""").df()


def value_at(a, y, t, max_gap):
    """Linear interpolation of y at age t, only if the bracketing polls are <= max_gap apart."""
    k = np.searchsorted(a, t)
    if k == 0 or k >= len(a):
        return np.nan
    if a[k] - a[k - 1] > max_gap:
        return np.nan
    return float(np.interp(t, a, y))


def time_to(a, y, target, max_gap):
    """Age (same unit as a) at which y first reaches target, interpolated; nan if the
    bracketing polls are more than max_gap apart or the target is already met at the first poll."""
    idx = np.nonzero(y >= target)[0]
    if len(idx) == 0 or idx[0] == 0:
        return np.nan
    j = idx[0]
    if a[j] - a[j - 1] > max_gap:
        return np.nan
    return float(np.interp(target, [y[j - 1], y[j]], [a[j - 1], a[j]]))


def clean(y):
    """Boolean mask of polls to keep: drop polls below 90 % of the running maximum
    (stale replicas / field-missing artefacts that dip inside a rising series)."""
    y = np.asarray(y, dtype=float)
    cm = np.maximum.accumulate(y)
    return y >= 0.9 * cm
