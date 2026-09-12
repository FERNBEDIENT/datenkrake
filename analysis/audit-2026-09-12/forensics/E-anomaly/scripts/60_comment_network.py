"""Family E / task 2c (network figures) -- cross-channel commenter-overlap graph.

Nodes = 47 tracked channels. Edge weight(A,B) = Jaccard overlap of the two
channels' distinct commenting-author sets (author_channel_id). Four views of
the SAME graph per PLAN.md §4: force-directed, adjacency matrix, chord
diagram, arc diagram -- all built on the same weight matrix and (where
relevant) the same hierarchical-clustering node order, so they are
comparable. Chord and arc diagrams are hand-rolled with matplotlib patches
(no external chord/network-viz package installed).

This complements the coupon-collector null in 60_comment_profile.py: that
script asks "is any *individual author* implausibly widely travelled";
this one asks "which *channel pairs* share more commenters than their sizes
would predict", i.e. it is a channel-level, not author-level, view.

Writes:
  data/channel_overlap_matrix.csv     full 47x47 Jaccard + raw-overlap matrix (long form)
  figures/e_network_force.png
  figures/e_network_matrix.png
  figures/e_network_chord.png
  figures/e_network_arc.png

Usage: .venv-analysis/Scripts/python analysis/audit-2026-09-12/forensics/E-anomaly/scripts/60_comment_network.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import matplotlib.patches as mpatches
import networkx as nx
import numpy as np
import pandas as pd
from scipy.cluster.hierarchy import leaves_list, linkage
from scipy.spatial.distance import squareform

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "data"
OUT.mkdir(parents=True, exist_ok=True)

TOPK_PER_NODE = 3   # edges kept per node for force/chord/arc (matrix shows all)


def main():
    co = dk.load("comments", columns=["video_id", "author_channel_id", "first_seen_at"])
    vids = dk.load("videos", columns=["id", "channel_id"])
    ch = dk.channel_map()[["id", "handle"]]
    date_range = f"{co['first_seen_at'].min().date()}..{co['first_seen_at'].max().date()}"

    co = co.merge(vids, left_on="video_id", right_on="id", how="left")
    co = co.merge(ch, left_on="channel_id", right_on="id", how="left", suffixes=("", "_ch"))

    author_sets = co.groupby("handle")["author_channel_id"].apply(lambda s: set(s.dropna()))
    handles = sorted(author_sets.index.tolist())
    n = len(handles)
    sizes = {h: len(author_sets[h]) for h in handles}

    jac = np.zeros((n, n))
    ovl = np.zeros((n, n))
    for i in range(n):
        si = author_sets[handles[i]]
        for j in range(i + 1, n):
            sj = author_sets[handles[j]]
            inter = len(si & sj)
            union = len(si | sj)
            jac[i, j] = jac[j, i] = inter / union if union else 0.0
            ovl[i, j] = ovl[j, i] = inter

    long_rows = []
    for i in range(n):
        for j in range(i + 1, n):
            long_rows.append({"channel_a": handles[i], "channel_b": handles[j],
                               "jaccard": jac[i, j], "n_shared_authors": int(ovl[i, j]),
                               "n_authors_a": sizes[handles[i]], "n_authors_b": sizes[handles[j]]})
    long_df = pd.DataFrame(long_rows).sort_values("jaccard", ascending=False)
    long_df.to_csv(OUT / "channel_overlap_matrix.csv", index=False)
    print(f"{n} channels, {len(long_df)} pairs; top overlap "
          f"{long_df.iloc[0]['channel_a']}<->{long_df.iloc[0]['channel_b']} "
          f"jaccard={long_df.iloc[0]['jaccard']:.3f} ({long_df.iloc[0]['n_shared_authors']} shared authors)")

    # hierarchical-clustering order shared by matrix / chord / arc
    dist = 1 - jac
    np.fill_diagonal(dist, 0)
    condensed = squareform(dist, checks=False)
    Z = linkage(condensed, method="average")
    order = leaves_list(Z)
    ordered_handles = [handles[i] for i in order]

    # top-k edges per node, for the three sparse views (matrix stays dense)
    edges = []
    seen = set()
    for i in range(n):
        row = jac[i].copy()
        row[i] = -1
        top_idx = np.argsort(row)[::-1][:TOPK_PER_NODE]
        for j in top_idx:
            if row[j] <= 0:
                continue
            key = tuple(sorted((i, j)))
            if key in seen:
                continue
            seen.add(key)
            edges.append((handles[i], handles[j], jac[i, j], ovl[i, j]))
    print(f"sparse graph (top-{TOPK_PER_NODE} edges/node, deduped): {len(edges)} edges")

    # ============================================================ 1. force ===
    G = nx.Graph()
    G.add_nodes_from(handles)
    for a, b, w, o in edges:
        G.add_edge(a, b, weight=w, n_shared=o)
    node_size = np.array([sizes[h] for h in handles])
    node_size_scaled = 60 + 900 * (node_size - node_size.min()) / max(np.ptp(node_size), 1)

    pos = nx.spring_layout(G, weight="weight", seed=0, k=1.6 / np.sqrt(n))
    f, ax = dk.fig(10, 9)
    widths = [1 + 6 * G[a][b]["weight"] / max(jac.max(), 1e-9) for a, b in G.edges()]
    nx.draw_networkx_edges(G, pos, ax=ax, width=widths, edge_color=dk.GRID, alpha=0.7)
    nx.draw_networkx_nodes(G, pos, ax=ax,
                            node_size=[node_size_scaled[handles.index(h)] for h in G.nodes()],
                            node_color=dk.SERIES[0], alpha=0.9, linewidths=0)
    nx.draw_networkx_labels(G, pos, ax=ax, font_size=6.5, font_color=dk.INK2,
                             font_family="monospace")
    ax.set_axis_off()
    ax.set_title(f"Commenter-overlap network, force-directed (top-{TOPK_PER_NODE} edges/channel)")
    f.tight_layout()
    dk.save(f, "e_network_force",
            "Cross-channel commenter-overlap network, force-directed layout "
            "(node size = distinct commenters, edge width = Jaccard overlap, top-3 edges/channel)",
            tables=["comments", "videos"], script="forensics/E-anomaly/scripts/60_comment_network.py",
            n=n, date_range=date_range, level="forensics", svg=True,
            note=f"Sparsified to top-{TOPK_PER_NODE} edges per channel for legibility; full "
                 "47x47 matrix in channel_overlap_matrix.csv and the matrix figure.")

    # ============================================================ 2. matrix ===
    M = jac[np.ix_(order, order)]
    f, ax = dk.fig(9.5, 8.5)
    im = ax.imshow(M, cmap=dk.SEQ, vmin=0, vmax=np.percentile(jac[jac > 0], 99))
    ax.set_xticks(range(n)); ax.set_xticklabels(ordered_handles, rotation=90, fontsize=5.5)
    ax.set_yticks(range(n)); ax.set_yticklabels(ordered_handles, fontsize=5.5)
    ax.grid(False)
    cbar = f.colorbar(im, ax=ax, fraction=0.04, pad=0.02)
    cbar.set_label("Jaccard overlap (shared commenters)")
    ax.set_title("Commenter-overlap adjacency matrix (hierarchically clustered order)")
    f.tight_layout()
    dk.save(f, "e_network_matrix",
            "Cross-channel commenter-overlap adjacency matrix, full 47x47, "
            "rows/cols ordered by average-linkage clustering on 1-Jaccard distance",
            tables=["comments", "videos"], script="forensics/E-anomaly/scripts/60_comment_network.py",
            n=n, date_range=date_range, level="forensics", svg=True,
            note="Colour capped at the 99th percentile of nonzero cells so a handful of very "
                 "high-overlap pairs don't wash out the rest of the matrix.")

    # ============================================================ 3. chord ===
    def chord_positions(labels):
        ang = {h: 2 * np.pi * i / len(labels) for i, h in enumerate(labels)}
        return ang

    ang = chord_positions(ordered_handles)
    f, ax = dk.fig(9.5, 9.5)
    ax.set_xlim(-1.25, 1.25); ax.set_ylim(-1.25, 1.25)
    ax.set_aspect("equal"); ax.set_axis_off()
    R = 1.0
    for h in ordered_handles:
        a = ang[h]
        x, y = R * np.cos(a), R * np.sin(a)
        ax.scatter([x], [y], s=14, color=dk.SERIES[0], zorder=5)
        rot = np.degrees(a)
        ha = "left" if -90 < rot < 90 else "right"
        rot = rot if ha == "left" else rot + 180
        ax.text(x * 1.06, y * 1.06, h, fontsize=5.2, rotation=rot, ha=ha, va="center",
                color=dk.INK2, rotation_mode="anchor")
    max_w = max(w for _, _, w, _ in edges)
    for a_h, b_h, w, o in sorted(edges, key=lambda e: e[2]):
        a1, a2 = ang[a_h], ang[b_h]
        p1 = np.array([R * np.cos(a1), R * np.sin(a1)])
        p2 = np.array([R * np.cos(a2), R * np.sin(a2)])
        ctrl = np.array([0.0, 0.0])  # quadratic Bezier through the centre
        t = np.linspace(0, 1, 40)
        curve = ((1 - t)[:, None] ** 2 * p1 + 2 * (1 - t)[:, None] * t[:, None] * ctrl
                 + t[:, None] ** 2 * p2)
        ax.plot(curve[:, 0], curve[:, 1], color=dk.SERIES[0],
                linewidth=0.4 + 2.6 * w / max_w, alpha=0.25 + 0.55 * w / max_w)
    ax.set_title(f"Commenter-overlap chord diagram (top-{TOPK_PER_NODE} edges/channel, clustered order)")
    f.tight_layout()
    dk.save(f, "e_network_chord",
            "Cross-channel commenter-overlap chord diagram, ribbon width/opacity = Jaccard "
            "overlap, channels placed by clustering order (top-3 edges/channel)",
            tables=["comments", "videos"], script="forensics/E-anomaly/scripts/60_comment_network.py",
            n=n, date_range=date_range, level="forensics", svg=True,
            note=f"Sparsified to top-{TOPK_PER_NODE} edges per channel; dense matrix in the matrix figure.")

    # ============================================================= 4. arc ====
    xpos = {h: i for i, h in enumerate(ordered_handles)}
    f, ax = dk.fig(13, 5.5)
    for h in ordered_handles:
        ax.scatter([xpos[h]], [0], s=18, color=dk.SERIES[0], zorder=5)
    for a_h, b_h, w, o in sorted(edges, key=lambda e: e[2]):
        x1, x2 = xpos[a_h], xpos[b_h]
        xm = (x1 + x2) / 2
        rad = abs(x2 - x1) / 2
        t = np.linspace(0, np.pi, 60)
        xs = xm + rad * np.cos(np.pi - t)
        ys = rad * np.sin(t) * 0.9
        ax.plot(xs, ys, color=dk.SERIES[0], linewidth=0.4 + 2.6 * w / max_w,
                alpha=0.25 + 0.55 * w / max_w)
    ax.set_xticks(range(n))
    ax.set_xticklabels(ordered_handles, rotation=90, fontsize=5.8)
    ax.set_ylim(-0.5, n / 2.6)
    ax.set_yticks([])
    for spine in ["top", "right", "left"]:
        ax.spines[spine].set_visible(False)
    ax.set_title(f"Commenter-overlap arc diagram (top-{TOPK_PER_NODE} edges/channel, clustered order)")
    f.tight_layout()
    dk.save(f, "e_network_arc",
            "Cross-channel commenter-overlap arc diagram, arc height/opacity = Jaccard overlap, "
            "channels ordered by clustering (top-3 edges/channel)",
            tables=["comments", "videos"], script="forensics/E-anomaly/scripts/60_comment_network.py",
            n=n, date_range=date_range, level="forensics", svg=True,
            note=f"Sparsified to top-{TOPK_PER_NODE} edges per channel; dense matrix in the matrix figure.")

    print("wrote e_network_force.png, e_network_matrix.png, e_network_chord.png, e_network_arc.png")


if __name__ == "__main__":
    main()
