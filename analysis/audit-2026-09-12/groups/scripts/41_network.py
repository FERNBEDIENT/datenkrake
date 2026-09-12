"""Part 3 -- the shared-audience network (PLAN.md §5.3).

Two channels are linked when the same YouTube account (`comments.author_
channel_id`) comments on both. Channel sizes differ ~4,000x (min ~9 tracked
commenters vs. hundreds of thousands), so raw shared-commenter counts would
just rank channels by size; both a size-normalised measure (Jaccard, matching
the cached `analysis_network` scope='channels' formula) and cosine similarity
are computed. Community detection (networkx Louvain), and four views of the
same graph: force-directed, adjacency matrix ordered by community, chord
diagram (hand-rolled -- no chord-diagram library is installed), dendrogram.

Also produces channel-level network summary features (weighted degree, own
community) that 42_cluster.py folds into the clustering feature vector, so
this script must run before 42_cluster.py.

Writes:
  groups/data/network_edges.csv            every unordered channel pair
  groups/data/network_nodes.csv            per-channel node stats + community
  groups/data/network_cached_compare.csv   ours vs. cached analysis_network
  groups/data/channel_network_features.csv per-channel summary for clustering
  figures/g4_network_force.png
  figures/g4_network_matrix.png
  figures/g4_network_chord.png
  figures/g4_network_dendrogram.png
  figures/g4_network_cached_compare.png
  figures/g4_network_community_vs_apriori.png

Run: .venv-analysis/Scripts/python analysis/audit-2026-09-12/groups/scripts/41_network.py
"""
from __future__ import annotations

import json
import sys
from itertools import combinations
from pathlib import Path

import numpy as np
import pandas as pd
import networkx as nx
from scipy.cluster.hierarchy import dendrogram, linkage
from scipy.sparse import csr_matrix
from sklearn.metrics import normalized_mutual_info_score

sys.path.insert(0, str(Path(__file__).resolve().parent))
import grouplib as gl  # noqa: E402
dk = gl.dk

SCRIPT = "analysis/audit-2026-09-12/groups/scripts/41_network.py"
DATE_RANGE = "2026-05-25..2026-09-12"
SEED = gl.RNG_SEED


def build_bipartite():
    c = dk.load("comments", columns=["video_id", "author_channel_id"])
    vids = dk.load("videos", columns=["id", "channel_id"])
    cc = c.merge(vids, left_on="video_id", right_on="id", how="left")
    cc = cc.dropna(subset=["channel_id", "author_channel_id"])
    cc = cc[["author_channel_id", "channel_id"]].drop_duplicates()
    return cc


def similarity_matrices(cc: pd.DataFrame, ch: pd.DataFrame):
    channels = ch["id"].tolist()
    ch_idx = {c: i for i, c in enumerate(channels)}
    authors = cc["author_channel_id"].astype("category")
    a_idx = authors.cat.codes.values
    c_idx = cc["channel_id"].map(ch_idx).values
    n_ch, n_auth = len(channels), authors.cat.categories.size
    M = csr_matrix((np.ones(len(cc), dtype=np.int32), (c_idx, a_idx)),
                    shape=(n_ch, n_auth))
    shared = (M @ M.T).toarray()
    sizes = np.diag(shared).astype(float)
    with np.errstate(divide="ignore", invalid="ignore"):
        union = sizes[:, None] + sizes[None, :] - shared
        jaccard = np.where(union > 0, shared / union, 0.0)
        cosine = np.where((sizes[:, None] * sizes[None, :]) > 0,
                           shared / np.sqrt(sizes[:, None] * sizes[None, :] + 1e-12), 0.0)
    np.fill_diagonal(jaccard, 0)
    np.fill_diagonal(cosine, 0)
    return channels, sizes, shared, jaccard, cosine


def edges_df(channels, ch_map, shared, jaccard, cosine):
    rows = []
    n = len(channels)
    for i, j in combinations(range(n), 2):
        if shared[i, j] == 0:
            continue
        rows.append({
            "channel_a": channels[i], "channel_b": channels[j],
            "slug_a": ch_map[channels[i]], "slug_b": ch_map[channels[j]],
            "shared_commenters": int(shared[i, j]),
            "jaccard": float(jaccard[i, j]), "cosine": float(cosine[i, j]),
        })
    return pd.DataFrame(rows)


def community_detection(channels, jaccard, ch_map):
    G = nx.Graph()
    G.add_nodes_from(channels)
    n = len(channels)
    for i, j in combinations(range(n), 2):
        w = jaccard[i, j]
        if w > 0:
            G.add_edge(channels[i], channels[j], weight=w)
    comms = nx.community.louvain_communities(G, weight="weight", seed=SEED, resolution=1.0)
    modularity = nx.community.modularity(G, comms, weight="weight")
    comm_of = {}
    for k, s in enumerate(comms):
        for node in s:
            comm_of[node] = k
    return G, comms, modularity, comm_of


def compare_to_cached(channels, ch_map, jaccard, shared):
    an = dk.load("analysis_network")
    row = an[an["scope"] == "channels"].sort_values("generated_at").iloc[-1]
    cached_ts = row["generated_at"]
    data = json.loads(row["data"])
    cached_edges = pd.DataFrame(data["edges"])  # source, target, weight, jaccard
    cached_nodes = pd.DataFrame(data["nodes"])

    idx = {c: i for i, c in enumerate(channels)}
    rows = []
    for _, r in cached_edges.iterrows():
        if r["source"] not in idx or r["target"] not in idx:
            continue
        i, j = idx[r["source"]], idx[r["target"]]
        rows.append({
            "channel_a": r["source"], "channel_b": r["target"],
            "cached_weight": r["weight"], "cached_jaccard": r["jaccard"],
            "ours_shared": int(shared[i, j]), "ours_jaccard": float(jaccard[i, j]),
        })
    cmp = pd.DataFrame(rows)
    cmp["jaccard_diff"] = cmp["ours_jaccard"] - cmp["cached_jaccard"]
    cmp["weight_diff"] = cmp["ours_shared"] - cmp["cached_weight"]
    cmp.to_csv(gl.DATA_DIR / "network_cached_compare.csv", index=False)
    print(f"cached analysis_network(scope=channels) generated_at={cached_ts}; "
          f"{len(cached_edges)} cached edges, {len(cmp)} matched to our edge set")
    print(f"jaccard: median|diff|={cmp['jaccard_diff'].abs().median():.5f}, "
          f"max|diff|={cmp['jaccard_diff'].abs().max():.5f}; "
          f"weight: median diff={cmp['weight_diff'].median():.1f} "
          f"(comments captured between cache generation and snapshot export)")
    return cmp, cached_ts, cached_nodes


def fig_force(G, comm_of, ch_map, sizes_by_id, out_name="g4_network_force"):
    pos = nx.spring_layout(G, weight="weight", seed=SEED, k=1.4 / np.sqrt(len(G)))
    n_comm = len(set(comm_of.values()))
    colors = [dk.SERIES[comm_of[n] % len(dk.SERIES)] for n in G.nodes()]
    sizes = [30 + 3.2 * np.sqrt(sizes_by_id.get(n, 1)) for n in G.nodes()]
    f, ax = dk.fig(9.5, 8)
    weights = np.array([G[u][v]["weight"] for u, v in G.edges()])
    wmax = weights.max() if len(weights) else 1
    for (u, v), w in zip(G.edges(), weights):
        ax.plot([pos[u][0], pos[v][0]], [pos[u][1], pos[v][1]],
                color=dk.GRID, linewidth=0.3 + 2.2 * (w / wmax), alpha=0.5, zorder=1)
    ax.scatter([pos[n][0] for n in G.nodes()], [pos[n][1] for n in G.nodes()],
               s=sizes, c=colors, zorder=2, edgecolors=dk.SURFACE, linewidths=0.5)
    for n in G.nodes():
        ax.annotate(ch_map[n], pos[n], fontsize=5.2, color=dk.INK2,
                    xytext=(3, 3), textcoords="offset points")
    ax.set_title(f"Shared-audience network -- force-directed layout "
                 f"({n_comm} Louvain communities)")
    ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values():
        s.set_visible(False)
    ax.grid(False)
    f.tight_layout()
    dk.save(f, out_name,
            title="Channel shared-audience network, force-directed, coloured by community",
            tables=["comments", "videos"], script=SCRIPT, n="47 channels, 802502 comments",
            date_range=DATE_RANGE, level="group", scope="network")


def fig_matrix(channels, jaccard, comm_of, ch_map):
    order = sorted(range(len(channels)), key=lambda i: (comm_of[channels[i]], -jaccard[i].sum()))
    M = jaccard[np.ix_(order, order)]
    labels = [ch_map[channels[i]] for i in order]
    f, ax = dk.fig(9, 8.2)
    im = ax.imshow(M, cmap=dk.SEQ, vmin=0, vmax=np.percentile(jaccard[jaccard > 0], 95))
    ax.set_xticks(range(len(order))); ax.set_yticks(range(len(order)))
    ax.set_xticklabels(labels, rotation=90, fontsize=5)
    ax.set_yticklabels(labels, fontsize=5)
    # community boundary lines
    comm_seq = [comm_of[channels[i]] for i in order]
    for k in range(1, len(comm_seq)):
        if comm_seq[k] != comm_seq[k - 1]:
            ax.axhline(k - 0.5, color=dk.INK, linewidth=0.6)
            ax.axvline(k - 0.5, color=dk.INK, linewidth=0.6)
    cb = f.colorbar(im, ax=ax, shrink=0.7)
    cb.set_label("Jaccard overlap of commenter sets")
    ax.set_title("Shared-audience adjacency matrix, ordered by community")
    ax.grid(False)
    f.tight_layout()
    dk.save(f, "g4_network_matrix",
            title="Channel x channel Jaccard adjacency matrix, community-ordered",
            tables=["comments", "videos"], script=SCRIPT, n="47 channels, 1081 pairs",
            date_range=DATE_RANGE, level="group", scope="network")


def fig_chord(channels, jaccard, comm_of, ch_map, sizes):
    order = sorted(range(len(channels)), key=lambda i: (comm_of[channels[i]], -sizes[i]))
    n = len(order)
    angles = np.linspace(0, 2 * np.pi, n, endpoint=False)
    ang_of = {channels[order[k]]: angles[k] for k in range(n)}
    f, ax = dk.fig(9, 9)
    ax.set_xlim(-1.25, 1.25); ax.set_ylim(-1.25, 1.25)
    ax.set_aspect("equal")
    ax.axis("off")
    R = 1.0
    thresh = np.percentile(jaccard[jaccard > 0], 75)  # top quartile of edges only, or clutter
    for i, j in combinations(range(n), 2):
        a, b = order[i], order[j]
        w = jaccard[a, b]
        if w < thresh:
            continue
        th1, th2 = angles[i], angles[j]
        p1 = np.array([R * np.cos(th1), R * np.sin(th1)])
        p2 = np.array([R * np.cos(th2), R * np.sin(th2)])
        ctrl = np.array([0.0, 0.0])
        t = np.linspace(0, 1, 40)
        bez = ((1 - t)[:, None] ** 2) * p1 + 2 * (1 - t)[:, None] * t[:, None] * ctrl + (t[:, None] ** 2) * p2
        same = comm_of[channels[a]] == comm_of[channels[b]]
        color = dk.SERIES[comm_of[channels[a]] % len(dk.SERIES)] if same else dk.NEUTRAL
        ax.plot(bez[:, 0], bez[:, 1], color=color,
                linewidth=0.4 + 3.0 * (w / jaccard.max()), alpha=0.55, zorder=1)
    for k in range(n):
        th = angles[k]
        p = np.array([R * np.cos(th), R * np.sin(th)])
        cid = channels[order[k]]
        ax.scatter(*p, s=22, color=dk.SERIES[comm_of[cid] % len(dk.SERIES)],
                   edgecolors=dk.SURFACE, linewidths=0.4, zorder=2)
        rot = np.degrees(th)
        ha = "left" if -90 < rot < 90 else "right"
        rot2 = rot if ha == "left" else rot + 180
        ax.text(p[0] * 1.08, p[1] * 1.08, ch_map[cid], fontsize=5, color=dk.INK2,
                rotation=rot2, rotation_mode="anchor", ha=ha, va="center")
    ax.set_title(f"Shared-audience chord diagram (top quartile of Jaccard edges, "
                 f">= {thresh:.3f}), arcs ordered by community")
    f.tight_layout()
    dk.save(f, "g4_network_chord",
            title="Chord diagram of the strongest shared-audience edges, by community",
            tables=["comments", "videos"], script=SCRIPT, n="47 channels",
            date_range=DATE_RANGE, level="group", scope="network",
            note="Edges below the 75th percentile of nonzero Jaccard values are omitted for legibility.")


def fig_dendrogram(channels, jaccard, ch_map):
    dist = 1 - jaccard
    np.fill_diagonal(dist, 0)
    dist = (dist + dist.T) / 2
    from scipy.spatial.distance import squareform
    Z = linkage(squareform(dist, checks=False), method="average")
    f, ax = dk.fig(9, 5.5)
    dendrogram(Z, labels=[ch_map[c] for c in channels], leaf_rotation=90,
               leaf_font_size=6, ax=ax, color_threshold=0.9 * max(Z[:, 2]))
    ax.set_title("Shared-audience dendrogram (average linkage, distance = 1 - Jaccard)")
    ax.set_ylabel("1 - Jaccard (average linkage)")
    f.tight_layout()
    dk.save(f, "g4_network_dendrogram",
            title="Hierarchical clustering of channels by shared-audience distance",
            tables=["comments", "videos"], script=SCRIPT, n="47 channels",
            date_range=DATE_RANGE, level="group", scope="network")
    return Z


def fig_cached_compare(cmp: pd.DataFrame):
    f, axes = dk.grid_fig(1, 2, w=4.4, h=4.2)
    ax = axes[0]
    ax.scatter(cmp["cached_jaccard"], cmp["ours_jaccard"], s=8, alpha=0.5, color=dk.SERIES[0])
    lim = max(cmp["cached_jaccard"].max(), cmp["ours_jaccard"].max()) * 1.05
    ax.plot([0, lim], [0, lim], color=dk.INK3, linewidth=0.8, linestyle="--")
    ax.set_xlabel("cached analysis_network Jaccard")
    ax.set_ylabel("our Jaccard (this snapshot)")
    ax.set_title("Same formula, same snapshot lineage")
    ax = axes[1]
    ax.scatter(cmp["cached_weight"], cmp["ours_shared"], s=8, alpha=0.5, color=dk.SERIES[1])
    lim2 = max(cmp["cached_weight"].max(), cmp["ours_shared"].max()) * 1.05
    ax.plot([0, lim2], [0, lim2], color=dk.INK3, linewidth=0.8, linestyle="--")
    ax.set_xlabel("cached shared-commenter count")
    ax.set_ylabel("our shared-commenter count")
    ax.set_title("Raw counts (unnormalised)")
    f.suptitle("Our recomputed network vs. cached analysis_network(scope='channels')",
               color=dk.INK, fontsize=10, x=0.02, ha="left")
    f.tight_layout(rect=[0, 0, 1, 0.93])
    dk.save(f, "g4_network_cached_compare",
            title="Recomputed vs cached shared-audience network -- edge weight agreement",
            tables=["comments", "videos", "analysis_network"], script=SCRIPT,
            n=f"{len(cmp)} matched edges", date_range=DATE_RANGE, level="group", scope="network",
            note="Both use the same Jaccard formula (shared / (|A|+|B|-shared)); "
                 "residual scatter reflects comments captured after the cache was last generated.")


def fig_community_vs_apriori(comm_of, ch_map, feat, cached_nodes):
    dims = gl.a_priori_dims()
    labels = feat[["channel_id", "handle", "slug"]].copy()
    labels["community"] = labels["channel_id"].map(comm_of)
    rows = []
    for d in dims:
        y = feat[d].values
        x = labels["community"].values
        nmi = normalized_mutual_info_score(x, y)
        rows.append({"dimension": d, "nmi_vs_community": nmi})
    nmi_df = pd.DataFrame(rows).sort_values("nmi_vs_community", ascending=False)
    nmi_df.to_csv(gl.DATA_DIR / "network_community_vs_apriori_nmi.csv", index=False)

    f, ax = dk.fig(6.5, 4)
    ax.barh(nmi_df["dimension"], nmi_df["nmi_vs_community"], color=dk.SERIES[0])
    ax.set_xlabel("normalised mutual information vs. Louvain community")
    ax.set_title("Do shared-audience communities line up with any a-priori dimension?")
    ax.invert_yaxis()
    f.tight_layout()
    dk.save(f, "g4_network_community_vs_apriori",
            title="NMI between network communities and each a-priori channel dimension",
            tables=["comments", "videos"], script=SCRIPT, n="47 channels",
            date_range=DATE_RANGE, level="group", scope="network")
    return nmi_df


def main():
    feat = gl.channel_features_base()
    ch = feat[["channel_id", "slug"]].rename(columns={"channel_id": "id"})
    ch_map = dict(zip(ch["id"], ch["slug"]))

    cc = build_bipartite()
    channels, sizes, shared, jaccard, cosine = similarity_matrices(cc, ch)
    sizes_by_id = dict(zip(channels, sizes))

    edges = edges_df(channels, ch_map, shared, jaccard, cosine)
    edges.to_csv(gl.DATA_DIR / "network_edges.csv", index=False)
    print(f"network: {len(channels)} channels, {cc['author_channel_id'].nunique()} distinct "
          f"commenters, {len(edges)}/{len(channels)*(len(channels)-1)//2} nonzero channel pairs")

    # cosine vs jaccard rank agreement, as the "different normalisation" check
    rank_corr = pd.Series(jaccard[np.triu_indices(len(channels), 1)]).corr(
        pd.Series(cosine[np.triu_indices(len(channels), 1)]), method="spearman")
    print(f"jaccard vs cosine rank agreement (Spearman rho) = {rank_corr:.3f}")

    G, comms, modularity, comm_of = community_detection(channels, jaccard, ch_map)
    print(f"Louvain: {len(comms)} communities, modularity={modularity:.4f}")
    nodes = pd.DataFrame({
        "channel_id": channels, "slug": [ch_map[c] for c in channels],
        "commenters": sizes.astype(int),
        "weighted_degree": [sum(G[n][nb]["weight"] for nb in G[n]) for n in channels],
        "degree": [G.degree(n) for n in channels],
        "community": [comm_of[c] for c in channels],
    })
    nodes.to_csv(gl.DATA_DIR / "network_nodes.csv", index=False)

    cmp, cached_ts, cached_nodes = compare_to_cached(channels, ch_map, jaccard, shared)

    fig_force(G, comm_of, ch_map, sizes_by_id)
    fig_matrix(channels, jaccard, comm_of, ch_map)
    fig_chord(channels, jaccard, comm_of, ch_map, sizes)
    Z = fig_dendrogram(channels, jaccard, ch_map)
    fig_cached_compare(cmp)
    nmi_df = fig_community_vs_apriori(comm_of, ch_map, feat, cached_nodes)
    print(nmi_df)

    # Per-channel network summary features for 42_cluster.py.
    net_feat = nodes[["channel_id", "commenters", "weighted_degree", "degree", "community"]].copy()
    net_feat["mean_jaccard"] = [jaccard[i].sum() / (len(channels) - 1) for i in range(len(channels))]
    net_feat.to_csv(gl.DATA_DIR / "channel_network_features.csv", index=False)

    with open(gl.DATA_DIR / "network_summary.txt", "w", encoding="utf-8") as fh:
        fh.write(f"channels={len(channels)} commenters={cc['author_channel_id'].nunique()} "
                 f"nonzero_pairs={len(edges)} modularity={modularity:.4f} "
                 f"n_communities={len(comms)} cached_generated_at={cached_ts} "
                 f"jaccard_vs_cosine_spearman={rank_corr:.4f}\n")


if __name__ == "__main__":
    main()
