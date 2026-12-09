"""Shared helpers for the B-titles kiosk charts. Run the chart scripts from the repo root.
Every query leaves out the channels in kiosk_hidden_channels. Titles are the current titles
(videos.title) of videos that still exist, NFC-normalised as in the explorer's common.py."""
import sys, re, unicodedata as ud
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
import pandas as pd
from matplotlib.ticker import FuncFormatter, MaxNLocator
from chartstyle import db, fig, save, fmt_num, fmt_pct, short_channel, HIDDEN_SQL, COLORS

THEME = "B-titles"


def videos(con, hidden=False):
    """Videos with NFC title and year. hidden=True gives all 47 channels (for the comparison number only)."""
    w = "" if hidden else f"where v.channel_id not in {HIDDEN_SQL}"
    v = con.execute(f"""select v.id, v.title, v.published_at, v.is_short, v.channel_id, c.title as channel
                        from videos v join channels c on c.id = v.channel_id {w}""").df()
    v["t"] = v.title.map(lambda s: ud.normalize("NFC", s).strip())
    v["year"] = v.published_at.dt.year
    return v


def balanced(d, cols, min_n=5):
    """Channel-balanced share/mean per year: mean over channels with >= min_n videos that year
    of each channel's own mean, so one prolific channel cannot carry a year."""
    pc = d.groupby(["year", "channel"])[cols].mean().join(d.groupby(["year", "channel"]).size().rename("n"))
    pc = pc[pc.n >= min_n].reset_index()
    out = pc.groupby("year")[cols].mean()
    out["channels"] = pc.groupby("year").size()
    out["videos"] = d.groupby("year").size()
    return out


def year_axis(ax):
    ax.xaxis.set_major_locator(MaxNLocator(integer=True))
    ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: f"{int(x)}"))


def pct_axis(axis):
    axis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))


def num_axis(axis):
    axis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
