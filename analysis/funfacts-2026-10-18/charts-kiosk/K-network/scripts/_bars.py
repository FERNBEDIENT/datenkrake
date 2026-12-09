"""Shared helper for this theme's charts: a sorted horizontal bar ranking."""
import sys
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from matplotlib.ticker import FuncFormatter
from chartstyle import fig, COLORS, fmt_num, short_channel


def hbar(df, value, accent=(), second=(), xlabel="", fmt=fmt_num, ref=None, h=None, xpad=1.35):
    """df has columns 'title' and value; biggest bar on top. Returns fig, ax, y position by title."""
    d = df.sort_values(value, ascending=True).reset_index(drop=True)
    h = h or max(6.75, 0.32 * len(d) + 1.5)
    f, ax = fig(12, h)
    cols = [COLORS["accent"] if t in accent else COLORS["second"] if t in second else COLORS["muted"] for t in d.title]
    ax.barh(range(len(d)), d[value], color=cols, height=0.72)
    ax.set_yticks(range(len(d)))
    ax.set_yticklabels([short_channel(t) for t in d.title])
    ax.set_ylim(-0.7, len(d) - 0.3)
    ax.grid(axis="y", visible=False)
    ax.set_axisbelow(True)
    ax.grid(axis="x", visible=True)
    ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt(x)))
    ax.set_xlabel(xlabel)
    ax.set_xlim(0, d[value].max() * xpad)
    if ref is not None:
        ax.axvline(ref, color=COLORS["fg"], lw=1, ls="--", alpha=0.6)
    pos = {t: i for i, t in enumerate(d.title)}
    return f, ax, pos


def label(ax, y, x, text, color=None, dx=None):
    xmax = ax.get_xlim()[1]
    ax.text(x + (dx if dx is not None else xmax * 0.01), y, text, va="center", ha="left",
            color=color or COLORS["accent"], fontsize=13)


def visible_channel_graph(con):
    """Nodes and edges of analysis_network scope 'channels' with kiosk-hidden channels dropped
    (nodes, and edges on both ends). Returns (nodes_df, edges_df, both_directions_df)."""
    import json
    import pandas as pd
    hidden = {r[0] for r in con.sql("select channel_id from kiosk_hidden_channels").fetchall()}
    g = json.loads(con.sql("select data from analysis_network where scope='channels'").fetchone()[0])
    n = pd.DataFrame(g["nodes"])
    e = pd.DataFrame(g["edges"])
    n = n[~n.id.isin(hidden)].reset_index(drop=True)
    e = e[~e.source.isin(hidden) & ~e.target.isin(hidden)].reset_index(drop=True)
    b = pd.concat([e.rename(columns={"source": "src", "target": "dst"}),
                   e.rename(columns={"source": "dst", "target": "src"})], ignore_index=True)
    return n, e, b
