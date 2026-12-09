"""Shared helpers for the A-growth kiosk charts. Run the chart scripts from the repo root.
Same rules as the explorer's analysis/funfacts-2026-10-18/A-growth/sql/_common.py, plus the
kiosk filter: every query leaves out the channels in kiosk_hidden_channels."""
import sys
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
import numpy as np, pandas as pd
from chartstyle import db, fig, save, fmt_num, fmt_pct, short_channel, HIDDEN_SQL, COLORS

THEME = "A-growth"
BL0 = pd.Timestamp("2026-08-07 00:00")   # collector blackout start
BL1 = pd.Timestamp("2026-08-15 14:00")   # blackout end
SPLIT = pd.Timestamp("2026-08-24")       # view-count definition change
SUB_START = "2026-06-20"                 # common start for subscriber comparisons (daily maxima)
MONTHS = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."]


def de_date(t):
    t = pd.Timestamp(t)
    return f"{t.day}. {MONTHS[t.month - 1]}"


def series(c, published_from="2026-06-08"):
    """video_stats for visible-channel videos published from a date; zero views dropped."""
    return c.execute(f"""
        select s.video_id, s.observed_at, s.views, s.likes, v.published_at, v.is_short,
               v.was_livestream, v.duration_s, v.channel_id, ch.title as channel
        from video_stats s join videos v on v.id = s.video_id
        join channels ch on ch.id = v.channel_id
        where v.published_at >= timestamp '{published_from}' and s.views > 0
          and v.channel_id not in {HIDDEN_SQL}
        order by s.video_id, s.observed_at""").df()


def daily_subs(c):
    """Daily maximum of displayed subscribers per visible channel from SUB_START."""
    return c.execute(f"""select cs.channel_id, c.title, cs.observed_at::date as tag, max(cs.subscribers) as subs
        from channel_stats cs join channels c on c.id = cs.channel_id
        where cs.subscribers is not null and cs.observed_at >= timestamp '{SUB_START}'
          and cs.channel_id not in {HIDDEN_SQL}
        group by all order by 1, 3""").df()


def value_at(a, y, t, max_gap):
    k = np.searchsorted(a, t)
    if k == 0 or k >= len(a) or a[k] - a[k - 1] > max_gap:
        return np.nan
    return float(np.interp(t, a, y))


def time_to(a, y, target, max_gap):
    idx = np.nonzero(y >= target)[0]
    if len(idx) == 0 or idx[0] == 0:
        return np.nan
    j = idx[0]
    if a[j] - a[j - 1] > max_gap:
        return np.nan
    return float(np.interp(target, [y[j - 1], y[j]], [a[j - 1], a[j]]))


def clean(y):
    y = np.asarray(y, dtype=float)
    return y >= 0.9 * np.maximum.accumulate(y)


def num_axis(axis, decimals=None):
    from matplotlib.ticker import FuncFormatter
    axis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x, decimals)))


def half_life_table(c):
    """Hours until half of the 30-day views (explorer's 01_half_life_by_channel.py, visible channels)."""
    d = series(c, "2026-06-08")
    rows = []
    for vid, g in d.groupby("video_id", sort=False):
        pub = g.published_at.iloc[0]
        if pub > pd.Timestamp("2026-09-18 22:00"):
            continue
        a = ((g.observed_at - pub).dt.total_seconds() / 3600).values
        y = g.views.values.astype(float)
        m = clean(y); a, y = a[m], y[m]
        if a.min() > 3:
            continue
        y30 = value_at(a, y, 720, 24)
        if np.isnan(y30):
            continue
        h = time_to(a, y, y30 / 2, 6)
        if np.isnan(h):
            continue
        side = "post" if pub >= SPLIT else ("pre" if pub <= SPLIT - pd.Timedelta(days=30) else "mixed")
        rows.append(dict(video_id=vid, channel=g.channel.iloc[0], is_short=bool(g.is_short.iloc[0]),
                         published_at=pub, side=side, views30=y30, half_h=h))
    return pd.DataFrame(rows)
