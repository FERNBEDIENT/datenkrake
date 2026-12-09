"""Shared helpers for the F-replayed kiosk charts. Run the chart scripts from the repo root.
Every query leaves out the channels in kiosk_hidden_channels. Long-form = not is_short and not a
Streams-tab entry over one hour (premieres under one hour stay in, as the verifiers did)."""
import sys, json, re
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
import numpy as np, pandas as pd
import matplotlib.ticker as mt
from chartstyle import db, fig, save, fmt_num, fmt_pct, short_channel, HIDDEN_SQL, COLORS

THEME = "F-replayed"
VIS = f"v.channel_id not in {HIDDEN_SQL}"
LONGFORM = "not v.is_short and not (v.was_livestream and coalesce(v.duration_s, 0) > 3600)"


def num_axis(axis, decimals=None):
    axis.set_major_formatter(mt.FuncFormatter(lambda x, _: fmt_num(x, decimals)))


def pct_axis(axis, scale=1):
    axis.set_major_formatter(mt.FuncFormatter(lambda x, _: fmt_pct(x * scale, 0)))


def hbar_style(ax):
    ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.set_axisbelow(True)
