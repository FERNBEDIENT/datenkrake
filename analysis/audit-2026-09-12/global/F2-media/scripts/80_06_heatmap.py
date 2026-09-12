"""F2 task 8 -- video_heatmap retention shapes: corpus structure, not individual anomalies
(family E owns individual anomalous shapes; we stay on the population/clustering side).

Every video_heatmap row has exactly 100 markers (`markers` array length is constant across
all 1,988 rows) -- YouTube's replay heatmap is always reported as 100 normalised time
buckets regardless of video length, so no resampling/interpolation is needed to compare
curves: column j is "the same relative position in the video" for every row.

Sampling bias is the headline caveat: only 1,988 of 22,410 tracked videos have a heatmap
(8.9%), and that 1,988 is NOT a random sample -- YouTube (and our own poll-ad-segments-style
fetch policy) only serves/captures this graph for hot-tier or high-view videos. We quantify
that bias before any clustering claim.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk
import numpy as np
import pandas as pd
from scipy.cluster.hierarchy import dendrogram, linkage, fcluster
from scipy.spatial.distance import pdist, squareform

HERE = Path(__file__).resolve().parents[1]
DATA = HERE / "data"
RNG_SEED = 20260912


def load_matrix():
    vh = dk.load("video_heatmap")
    mats = []
    vids_ok = []
    for vid, raw in vh[["video_id", "markers"]].itertuples(index=False):
        markers = json.loads(raw) if isinstance(raw, str) else raw
        if len(markers) != 100:
            continue  # be defensive even though the snapshot is uniformly 100
        mats.append([m["score"] for m in markers])
        vids_ok.append(vid)
    M = np.array(mats, dtype=float)
    return pd.Series(vids_ok, name="video_id"), M


def sampling_bias(vh_video_ids):
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views"])
    last = vs.sort_values("observed_at").groupby("video_id", as_index=False).tail(1)[["video_id", "views"]]
    vids = dk.load("videos", columns=["id", "channel_id", "duration_s", "tier"])
    allv = vids.merge(last, left_on="id", right_on="video_id", how="left")
    hv = set(vh_video_ids)
    allv["has_heatmap"] = allv["id"].isin(hv)
    g = allv.groupby("has_heatmap")
    print(f"corpus: {len(allv)} videos, {allv['has_heatmap'].sum()} with a heatmap "
          f"({allv['has_heatmap'].mean():.1%})")
    print("median views: heatmap-having={:.0f}, no-heatmap={:.0f} (ratio {:.1f}x)".format(
        allv.loc[allv.has_heatmap, "views"].median(),
        allv.loc[~allv.has_heatmap, "views"].median(),
        allv.loc[allv.has_heatmap, "views"].median() / max(allv.loc[~allv.has_heatmap, "views"].median(), 1)))
    print("share of >100k-view videos: heatmap-having={:.1%}, no-heatmap={:.1%}, overall={:.1%}".format(
        (allv.loc[allv.has_heatmap, "views"] > 100_000).mean(),
        (allv.loc[~allv.has_heatmap, "views"] > 100_000).mean(),
        (allv["views"] > 100_000).mean()))
    print("median duration_s: heatmap-having={}, no-heatmap={}".format(
        allv.loc[allv.has_heatmap, "duration_s"].median(), allv.loc[~allv.has_heatmap, "duration_s"].median()))
    print("tier of heatmap-having videos (now, post-hoc -- hot is transient so 0 'hot' is expected):")
    print(allv.loc[allv.has_heatmap, "tier"].value_counts().to_string())
    return allv


def envelope_figure(M, gr, vids_ok, ch_map):
    x = np.arange(100)
    vid_to_chan = dk.load("videos", columns=["id", "channel_id"]).set_index("id")["channel_id"]
    chans = vids_ok.map(vid_to_chan)
    fmt_map = gr[gr.dimension == "grp_format"].set_index("channel_id")["group"]
    fmts = chans.map(fmt_map)

    f, ax = dk.fig(9, 5)
    mean_curve = M.mean(axis=0)
    p10, p90 = np.percentile(M, [10, 90], axis=0)
    ax.fill_between(x, p10, p90, color=dk.NEUTRAL, alpha=0.35, label="10th-90th pctile envelope (all)")
    ax.plot(x, mean_curve, color=dk.INK, lw=2.2, label=f"corpus mean (n={len(M)})")
    order = ["format_longform", "format_mixed", "format_shorts_heavy"]
    for i, g in enumerate(order):
        m = (fmts == g).to_numpy()
        if m.sum() < 20:
            continue
        ax.plot(x, M[m].mean(axis=0), color=dk.SERIES_ALLPAIRS[i], lw=1.6,
                label=f"{g} mean (n={m.sum()})")
    ax.set_xlabel("video progress (percentile of duration)")
    ax.set_ylabel("replay intensity score (0-1, YouTube-normalised)")
    ax.set_title("Corpus retention-heatmap shape: mean + 10-90th percentile envelope")
    ax.legend(fontsize=7.5, ncol=2)
    dk.save(f, "f2_heatmap_envelope",
            "Average YouTube replay-heatmap curve and its spread, overall and by format group",
            tables=["video_heatmap", "videos"], script="global/F2-media/scripts/80_06_heatmap.py",
            n=len(M), date_range="2026-05-25..2026-09-12", level="group", scope="grp_format",
            note="1,988 of 22,410 tracked videos (8.9%) have a heatmap; this population is "
                 "heavily skewed toward high-view videos -- see sampling-bias figures/log.")
    return mean_curve


def kmeans_np(X, k, iters=100, seed=RNG_SEED):
    rng = np.random.default_rng(seed)
    n = X.shape[0]
    idx = rng.choice(n, size=k, replace=False)
    centers = X[idx].copy()
    labels = np.zeros(n, dtype=int)
    for _ in range(iters):
        d = ((X[:, None, :] - centers[None, :, :]) ** 2).sum(axis=2)
        new_labels = d.argmin(axis=1)
        if np.array_equal(new_labels, labels) and _ > 0:
            labels = new_labels
            break
        labels = new_labels
        for c in range(k):
            if (labels == c).any():
                centers[c] = X[labels == c].mean(axis=0)
    inertia = ((X - centers[labels]) ** 2).sum()
    return labels, centers, inertia


def choose_k(X, ks=range(2, 8)):
    best = None
    results = []
    for k in ks:
        labels, centers, inertia = kmeans_np(X, k)
        results.append((k, inertia))
    return results


def cluster_small_multiples(M, x=None):
    x = np.arange(100) if x is None else x
    # elbow on inertia to pick k (report the curve, pick the knee heuristically)
    results = choose_k(M, ks=range(2, 8))
    inertias = np.array([r[1] for r in results])
    ks = np.array([r[0] for r in results])
    # normalized second-difference knee
    drops = -np.diff(inertias)
    k_choice = int(ks[1 + np.argmax(drops[1:] < drops[:-1] * 0.6)]) if len(drops) > 2 else 4
    k_choice = max(3, min(k_choice, 5))
    print(f"k-means inertia by k: {list(zip(ks.tolist(), inertias.round(1).tolist()))}")
    print(f"chosen k={k_choice} (elbow heuristic)")

    labels, centers, inertia = kmeans_np(M, k_choice)
    order = np.argsort([-(centers[c].sum()) for c in range(k_choice)])  # order by overall intensity, cosmetic

    f, axes = dk.grid_fig(1, k_choice, w=3.0, h=3.0)
    for panel_i, c in enumerate(order):
        ax = axes.ravel()[panel_i]
        m = labels == c
        n_c = int(m.sum())
        sample_idx = np.where(m)[0]
        if len(sample_idx) > 60:
            sample_idx = np.random.default_rng(RNG_SEED).choice(sample_idx, size=60, replace=False)
        for i in sample_idx:
            ax.plot(x, M[i], color=dk.NEUTRAL, lw=0.5, alpha=0.25)
        ax.plot(x, centers[c], color=dk.SERIES[0], lw=2.0)
        ax.set_title(f"cluster {panel_i+1} (n={n_c})", fontsize=9)
        ax.set_ylim(0, 1)
        ax.set_xlabel("progress %", fontsize=7.5)
    f.suptitle(f"K-means clusters of retention-heatmap shapes (k={k_choice}, n={len(M)})", fontsize=10, color=dk.INK)
    f.tight_layout(rect=[0, 0, 1, 0.93])
    dk.save(f, "f2_heatmap_kmeans_small_multiples",
            f"Retention-heatmap shape clusters (k-means, k={k_choice}) -- small multiples with cluster mean",
            tables="video_heatmap", script="global/F2-media/scripts/80_06_heatmap.py",
            n=len(M), date_range="2026-05-25..2026-09-12", level="global", scope="")
    return labels, centers, k_choice


def dendrogram_clustermap(M, vids_ok, ch_map):
    vid_to_chan = dk.load("videos", columns=["id", "channel_id"]).set_index("id")["channel_id"]
    chans = vids_ok.map(vid_to_chan)
    df = pd.DataFrame(M)
    df["channel_id"] = chans.to_numpy()
    counts = df["channel_id"].value_counts()
    ok = counts[counts >= 8].index  # enough heatmap videos for a stable channel-mean shape
    if len(ok) < 4:
        print("too few channels with >=8 heatmap videos for the channel clustermap; skipping")
        return
    chan_mean = df[df.channel_id.isin(ok)].groupby("channel_id").mean(numeric_only=True)
    handles = ch_map.set_index("id")["handle"]
    chan_mean.index = chan_mean.index.map(lambda c: handles.get(c, c))

    # bin the 100 columns into 20 for a readable clustermap
    binned = chan_mean.to_numpy().reshape(len(chan_mean), 20, 5).mean(axis=2)
    D = pdist(binned, metric="correlation")
    Z = linkage(D, method="average")

    import matplotlib.pyplot as plt
    fig = plt.figure(figsize=(10.5, 0.32 * len(chan_mean) + 2.4))
    gs = fig.add_gridspec(1, 2, width_ratios=[1.3, 3], wspace=0.03, left=0.16)
    ax_dend = fig.add_subplot(gs[0])
    ddata = dendrogram(Z, orientation="left", labels=chan_mean.index.to_list(),
                        color_threshold=0, above_threshold_color=dk.INK3, ax=ax_dend)
    ax_dend.set_xticks([])
    ax_dend.yaxis.tick_left()
    ax_dend.yaxis.set_label_position("left")
    ax_dend.tick_params(axis="y", labelsize=7.5, colors=dk.INK2)
    for spine in ax_dend.spines.values():
        spine.set_visible(False)
    order = ddata["leaves"]
    ax_hm = fig.add_subplot(gs[1])
    im = ax_hm.imshow(binned[order], aspect="auto", cmap=dk.SEQ, vmin=0, vmax=binned.max())
    ax_hm.set_yticks([])
    ax_hm.set_xticks(np.linspace(0, 19, 5))
    ax_hm.set_xticklabels([f"{int(p)}%" for p in np.linspace(0, 100, 5)], fontsize=7.5)
    ax_hm.set_xlabel("video progress")
    cbar = fig.colorbar(im, ax=ax_hm, fraction=0.03, pad=0.02)
    cbar.set_label("mean replay intensity", fontsize=7.5)
    fig.suptitle(f"Channel-mean retention-heatmap shape, clustered (n={len(chan_mean)} channels, "
                 f">=8 heatmap videos each)", fontsize=10, color=dk.INK, x=0.5)
    dk.save(fig, "f2_heatmap_clustermap_channels",
            "Channels clustered by their mean retention-heatmap shape (dendrogram + clustermap)",
            tables=["video_heatmap", "videos"], script="global/F2-media/scripts/80_06_heatmap.py",
            n=f"{len(chan_mean)} channels / {df.channel_id.isin(ok).sum()} videos",
            date_range="2026-05-25..2026-09-12", level="channel", scope="")


def main():
    vids_ok, M = load_matrix()
    print(f"heatmap matrix: {M.shape}")
    gr = dk.groups()
    ch_map = dk.channel_map()

    sampling_bias(vids_ok)
    envelope_figure(M, gr, vids_ok, ch_map)
    labels, centers, k = cluster_small_multiples(M)
    pd.DataFrame({"video_id": vids_ok, "cluster": labels}).to_csv(DATA / "heatmap_kmeans_clusters.csv", index=False)
    dendrogram_clustermap(M, vids_ok, ch_map)
    print("done")


if __name__ == "__main__":
    main()
