"""Shared helpers for the I-history kiosk charts. Run the chart scripts from the repo root.
Every query leaves out the channels in kiosk_hidden_channels."""
import sys
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
import pandas as pd
from matplotlib.ticker import FuncFormatter, MaxNLocator
from chartstyle import db, fig, save, fmt_num, fmt_pct, short_channel, HIDDEN_SQL, COLORS

THEME = "I-history"
MONTHS = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."]


def de_date(t, year=True):
    t = pd.Timestamp(t)
    return f"{t.day}. {MONTHS[t.month - 1]}" + (f" {t.year}" if year else "")


def year_axis(ax):
    ax.xaxis.set_major_locator(MaxNLocator(integer=True))
    ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: f"{int(x)}"))


def pct_axis(axis):
    axis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))


def num_axis(axis):
    axis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))


def where_visible(alias="v"):
    return f"{alias}.channel_id not in {HIDDEN_SQL}"
