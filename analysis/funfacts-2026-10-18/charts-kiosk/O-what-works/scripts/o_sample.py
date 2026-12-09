"""Kiosk edition of the theme-O 72 h sample: the explorer's base.py/within.py sample
(long-form, premieres under 1 h kept, views at 60-72 h, percentile within channel and
side of 24.08.2026, channels with >= 20 videos), minus the kiosk-hidden channels.
Percentiles are within channel, so dropping whole channels leaves them unchanged."""
import sys, pathlib
sys.path.insert(0, "analysis/funfacts-2026-10-18/O-what-works/sql")
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from within import sample as _sample, per_channel, summarise  # noqa: E402
from pooled import pooled_within  # noqa: E402
from chartstyle import db  # noqa: E402

def hidden_ids():
    con = db()
    ids = set(con.execute("select channel_id from kiosk_hidden_channels").df().channel_id)
    con.close()
    return ids

def sample(strict=False, min_n=20, kiosk=True):
    b = _sample(strict, min_n)
    if kiosk:
        b = b[~b.channel_id.isin(hidden_ids())].copy()
    return b
