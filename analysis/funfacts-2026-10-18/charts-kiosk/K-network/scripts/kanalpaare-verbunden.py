"""K115: which pairs of visible channels share at least one commenter (analysis_network scope channels).
Matrix of shared commenters per channel pair, channels sorted by number of commenters; empty cells = no shared commenter.
Hidden channels dropped as nodes and on both edge ends."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
import numpy as np
from matplotlib.colors import LogNorm, ListedColormap
from matplotlib.ticker import FuncFormatter
from _bars import visible_channel_graph
from chartstyle import db, save, fig, fmt_num, fmt_pct, short_channel, COLORS

con = db()
n, e, b = visible_channel_graph(con)
k = len(n)
pairs = k * (k - 1) // 2
small = n.nsmallest(2, "commenters")
e2 = e[~e.source.isin(small.id) & ~e.target.isin(small.id)]
pairs2 = (k - 2) * (k - 3) // 2
print(f"{k} channels, {len(e)} of {pairs} pairs share a commenter ({100 * len(e) / pairs:.1f} %)")
print(f"without {list(small.title)}: {len(e2)} of {pairs2} ({100 * len(e2) / pairs2:.1f} %); pairs with >= 10 shared: {(e.weight >= 10).sum()}")

order = n.sort_values("commenters", ascending=False).reset_index(drop=True)
idx = {c: i for i, c in enumerate(order.id)}
m = np.full((k, k), np.nan)
for r in e.itertuples():
    i, j = idx[r.source], idx[r.target]
    m[max(i, j), min(i, j)] = r.weight  # lower triangle only
data = e.assign(source_title=e.source.map(dict(zip(n.id, n.title))), target_title=e.target.map(dict(zip(n.id, n.title))))[
    ["source_title", "target_title", "weight", "jaccard"]].rename(columns={"weight": "shared_commenters"})

f, ax = fig(12, 11)
ax.grid(False)
ax.set_facecolor(COLORS["bg"])
# empty pairs: draw a red frame cell so the gaps are visible
miss = np.where(np.isnan(m) & np.tri(k, k, -1, dtype=bool))
ax.scatter(miss[1], miss[0], marker="s", s=60, facecolor="none", edgecolor=COLORS["neg"], linewidth=1.2, zorder=3)
cmap = ListedColormap(["#1f2b38", "#24476b", "#2e6aa0", COLORS["second"], "#8fbbe8"])
im = ax.imshow(m, cmap=cmap, norm=LogNorm(vmin=1, vmax=np.nanmax(m)), interpolation="nearest")
labels = [short_channel(t) for t in order.title]
ax.set_xticks(range(k)); ax.set_yticks(range(k))
ax.set_xticklabels(labels, rotation=90, fontsize=10); ax.set_yticklabels(labels, fontsize=10)
for s in ax.spines.values():
    s.set_visible(False)
cb = f.colorbar(im, ax=ax, fraction=0.035, pad=0.02)
cb.set_label("gemeinsame Kommentierende")
cb.ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: fmt_num(v)))
cb.ax.yaxis.set_minor_formatter(FuncFormatter(lambda v, _: ""))
ax.set_xlabel("Kanäle, sortiert nach Zahl der Kommentierenden")


def ann(f):
    ax.text(k * 0.45, k * 0.12, f"{fmt_num(len(e))} von {fmt_num(pairs)} Paaren\nteilen Kommentierende ({fmt_pct(100 * len(e) / pairs, 0)})",
            color=COLORS["fg"], fontsize=14, bbox=dict(facecolor=COLORS["bg"], edgecolor=COLORS["muted"], pad=6))
    ax.text(k * 0.45, k * 0.25, "rot umrandet: kein gemeinsamer\nKommentierender",
            color=COLORS["neg"], fontsize=13, bbox=dict(facecolor=COLORS["bg"], edgecolor=COLORS["bg"], pad=4))


save(f, "K-network", "kanalpaare-verbunden", "Fast alle Kanäle teilen Kommentierende",
     f"Gemeinsame Kommentierende für jedes Paar der {k} Kanäle im Kiosk, logarithmische Farbskala. {fmt_num(len(e))} von {fmt_num(pairs)} Paaren "
     f"({fmt_pct(100 * len(e) / pairs, 1)}) teilen mindestens einen Kommentierenden; die Lücken liegen fast alle bei den zwei Kanälen mit den wenigsten Kommentierenden.",
     annotate=ann, data=data)
