"""Part 2 -- data-driven clustering of the 47 channels (PLAN.md §5.2).

Method: agglomerative (Ward) hierarchical clustering on a standardised ~16-
dimension feature vector (upload rhythm, duration-distribution moments,
engagement ratios, title style, growth shape, comment-audience overlap from
41_network.py). Ward is chosen over k-means because n=47 is tiny relative to
the dimensionality, Ward has no random initialisation to seed-hunt over, and
its dendrogram is itself one of the required figure forms. k is chosen by
silhouette over k=2..10. Stability is assessed by a subsample-bootstrap
protocol (200 resamples, fixed seed): each resample clusters an 80% subsample
independently and its labels are compared, via adjusted Rand index, against
the full-data clustering restricted to the same channels.

Requires 41_network.py to have already written
groups/data/channel_network_features.csv.

Writes:
  groups/channel_groups_cluster.csv
  groups/data/cluster_feature_vector.csv
  groups/data/cluster_stability_ari.csv
  groups/data/cluster_k_selection.csv
  figures/g4_cluster_dendrogram_clustermap.png
  figures/g4_cluster_k_selection.png
  figures/g4_cluster_stability.png
  figures/g4_cluster_parallel_coords.png
  figures/g4_cluster_andrews.png
  figures/g4_cluster_radviz.png
  figures/g4_cluster_pca_biplot.png

Run: .venv-analysis/Scripts/python analysis/audit-2026-09-12/groups/scripts/42_cluster.py
"""
from __future__ import annotations

import sys
import warnings
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from scipy.cluster.hierarchy import dendrogram, fcluster, leaves_list, linkage
from scipy.spatial.distance import pdist, squareform
from sklearn.decomposition import PCA
from sklearn.metrics import adjusted_rand_score, silhouette_score

sys.path.insert(0, str(Path(__file__).resolve().parent))
import grouplib as gl  # noqa: E402
dk = gl.dk

SCRIPT = "analysis/audit-2026-09-12/groups/scripts/42_cluster.py"
DATE_RANGE = "2026-05-25..2026-09-12"
SEED = gl.RNG_SEED
N_BOOT = 200


# ------------------------------------------------------------- feature build

def title_style_features() -> pd.DataFrame:
    vt = dk.load("video_titles", columns=["video_id", "title", "is_canonical"])
    vids = dk.load("videos", columns=["id", "channel_id"])
    vt = vt[vt["is_canonical"] == True].merge(  # noqa: E712
        vids, left_on="video_id", right_on="id", how="left")
    vt = vt.dropna(subset=["channel_id", "title"])

    def caps_ratio(s: str) -> float:
        letters = [c for c in s if c.isalpha()]
        if not letters:
            return np.nan
        return sum(1 for c in letters if c.isupper()) / len(letters)

    vt["len"] = vt["title"].str.len()
    vt["caps"] = vt["title"].apply(caps_ratio)
    vt["excl"] = vt["title"].str.contains("!", regex=False)
    g = vt.groupby("channel_id").agg(
        title_len_median=("len", "median"),
        title_caps_ratio=("caps", "mean"),
        title_excl_share=("excl", "mean"),
    ).reset_index()
    return g


def growth_shape_features() -> pd.DataFrame:
    """Subscriber growth rate (robust OLS slope of subscribers vs. days,
    normalised by the channel's own subscriber level) split into the first
    and second half of each channel's observed window, so the feature
    captures acceleration/deceleration, not just a level. The corpus-wide
    collector blackout (2026-08-07 00:00 - 2026-08-15 14:00 UTC) is masked
    out before fitting, per the audit's hard rule on velocity tests."""
    cs = dk.load("channel_stats")
    BLACKOUT = (pd.Timestamp("2026-08-07", tz="UTC"), pd.Timestamp("2026-08-15 14:00", tz="UTC"))
    cs = cs[~cs["observed_at"].between(*BLACKOUT)]
    cs = cs.dropna(subset=["subscribers"])
    rows = []
    for cid, g in cs.groupby("channel_id"):
        g = g.sort_values("observed_at")
        if len(g) < 20:
            rows.append({"channel_id": cid, "growth_slope": np.nan, "growth_accel": np.nan})
            continue
        t0, t1 = g["observed_at"].min(), g["observed_at"].max()
        days = (g["observed_at"] - t0).dt.total_seconds() / 86400
        subs = g["subscribers"].astype(float).values
        base = max(np.median(subs), 1.0)
        mid = days.max() / 2
        early = days <= mid
        late = ~early
        def slope(dd, ss):
            dd = np.asarray(dd, dtype=float)
            ss = np.asarray(ss, dtype=float)
            ok = np.isfinite(dd) & np.isfinite(ss)
            dd, ss = dd[ok], ss[ok]
            if len(dd) < 5 or dd.max() == dd.min():
                return np.nan
            try:
                with warnings.catch_warnings():
                    warnings.simplefilter("ignore")
                    m, _ = np.polyfit(dd, ss, 1)
            except np.linalg.LinAlgError:
                return np.nan
            return m / base  # relative growth, subs/day as a fraction of typical level
        s_early = slope(days[early].values, subs[early])
        s_late = slope(days[late].values, subs[late])
        s_all = slope(days.values, subs)
        rows.append({"channel_id": cid, "growth_slope": s_all,
                     "growth_accel": (s_late - s_early) if np.isfinite(s_early) and np.isfinite(s_late) else np.nan})
    return pd.DataFrame(rows)


def duration_moment_features() -> pd.DataFrame:
    vids = dk.load("videos", columns=["id", "channel_id", "duration_s"])
    d = vids.dropna(subset=["duration_s"])
    g = d.groupby("channel_id")["duration_s"].agg(
        duration_median="median",
        duration_mean="mean", duration_std="std").reset_index()
    g["duration_cv"] = g["duration_std"] / g["duration_mean"].replace(0, np.nan)
    return g[["channel_id", "duration_median", "duration_cv"]]


def build_feature_vector() -> tuple[pd.DataFrame, list[str]]:
    feat = gl.channel_features_base()
    title = title_style_features()
    growth = growth_shape_features()
    dur = duration_moment_features()
    net_path = gl.DATA_DIR / "channel_network_features.csv"
    if not net_path.exists():
        raise SystemExit("run 41_network.py first -- channel_network_features.csv missing")
    net = pd.read_csv(net_path)

    f = (feat.merge(title, on="channel_id", how="left")
              .merge(growth, on="channel_id", how="left")
              .merge(dur, on="channel_id", how="left")
              .merge(net, on="channel_id", how="left"))

    f["comments_per_1k_views"] = np.where(
        f["total_views_tracked"] > 0,
        f["comments_fetched"] / f["total_views_tracked"] * 1000, np.nan)

    raw_cols = {
        "log_uploads_per_week": np.log1p(f["uploads_per_week"]),
        "shorts_share": f["shorts_share"],
        "livestream_share": f["livestream_share"],
        "log_duration_median": np.log1p(f["duration_median"]),
        "duration_cv": f["duration_cv"],
        "like_rate_median": f["like_rate_median"],
        "log_comments_per_1k_views": np.log1p(f["comments_per_1k_views"]),
        "sponsor_share_of_checked": f["sponsor_share_of_checked"],
        "disclosure_share": f["disclosure_share"],
        "title_len_median": f["title_len_median"],
        "title_caps_ratio": f["title_caps_ratio"],
        "title_excl_share": f["title_excl_share"],
        "growth_slope": f["growth_slope"],
        "growth_accel": f["growth_accel"],
        "mean_jaccard": f["mean_jaccard"],
        "log_weighted_degree": np.log1p(f["weighted_degree"]),
    }
    X = pd.DataFrame(raw_cols)
    # Median-impute the handful of NaNs (unchecked sponsor status, channels
    # with too few duration/growth samples), and record how many per column
    # so imputation is auditable rather than silent.
    na_counts = X.isna().sum()
    X = X.fillna(X.median(numeric_only=True))
    cols = list(X.columns)
    out = pd.concat([f[["channel_id", "handle", "slug"]].reset_index(drop=True),
                      X.reset_index(drop=True)], axis=1)
    out.to_csv(gl.DATA_DIR / "cluster_feature_vector.csv", index=False)
    print("feature vector columns and NaN-imputed counts:")
    for c in cols:
        print(f"  {c}: {na_counts[c]} imputed")
    return out, cols


# --------------------------------------------------------------- clustering

def standardize(X: pd.DataFrame, cols: list[str]) -> np.ndarray:
    """Median/MAD z-score, clipped to +-5. One channel (FERN.BEDIENT, the
    smallest in the corpus at 9 subscribers) has a growth_accel z of -296
    uncapped -- a near-zero subscriber base makes *relative* growth rate
    numerically unstable for tiny channels, and without clipping that single
    cell dominates every Euclidean distance in the clustering (PC1 explained
    variance was 0.98 with one feature effectively acting alone). Clipping
    at +-5 MAD is the standard robust-scaling fix and is applied uniformly to
    every column, not just the offending one."""
    Z = np.column_stack([dk.robust_z(X[c].values) for c in cols])
    # robust_z can return all-NaN if MAD==0 (constant column) -- guard.
    for j, c in enumerate(cols):
        if np.all(np.isnan(Z[:, j])):
            Z[:, j] = 0.0
    Z = np.nan_to_num(Z, nan=0.0)
    return np.clip(Z, -5, 5)


def k_selection(Z: np.ndarray):
    D = squareform(pdist(Z, metric="euclidean"))
    Zlink = linkage(Z, method="ward")
    sil = {}
    for k in range(2, 11):
        labels = fcluster(Zlink, k, criterion="maxclust")
        if len(set(labels)) < 2:
            continue
        sil[k] = silhouette_score(D, labels)
    best_k = max(sil, key=sil.get)
    pd.DataFrame({"k": list(sil.keys()), "silhouette": list(sil.values())}).to_csv(
        gl.DATA_DIR / "cluster_k_selection.csv", index=False)
    return Zlink, D, sil, best_k


def stability_bootstrap(Z: np.ndarray, best_k: int, n_boot=N_BOOT, frac=0.8, seed=SEED):
    n = Z.shape[0]
    m = int(round(n * frac))
    ref_link = linkage(Z, method="ward")
    ref_labels = fcluster(ref_link, best_k, criterion="maxclust")
    rng = np.random.default_rng(seed)
    aris = []
    for b in range(n_boot):
        idx = rng.choice(n, size=m, replace=False)
        sub = Z[idx]
        link_b = linkage(sub, method="ward")
        labels_b = fcluster(link_b, best_k, criterion="maxclust")
        aris.append(adjusted_rand_score(ref_labels[idx], labels_b))
    aris = np.array(aris)
    return aris, ref_labels


# -------------------------------------------------------------------- plots

def plot_dendrogram_clustermap(Z, slugs, X, cols, best_k, SCRIPT=SCRIPT):
    Zlink = linkage(Z, method="ward")
    f = plt.figure(figsize=(11, 8.5))
    gs = f.add_gridspec(1, 2, width_ratios=[1, 2.6], wspace=0.02)
    axd = f.add_subplot(gs[0, 0])
    dn = dendrogram(Zlink, labels=list(slugs), orientation="left", ax=axd,
                     leaf_font_size=6, color_threshold=Zlink[-(best_k - 1), 2])
    axd.set_xlabel("Ward distance")
    # dn['leaves'] is the leaf order top-to-bottom as scipy actually draws it
    # for orientation='left' -- use that directly rather than leaves_list(),
    # whose index order does not always match the rendered orientation.
    order = dn["leaves"]
    axh = f.add_subplot(gs[0, 1])
    heat = Z[order]
    im = axh.imshow(heat, aspect="auto", cmap=dk.DIVERGING, vmin=-2.5, vmax=2.5)
    axh.set_yticks([])
    axh.set_xticks(range(len(cols)))
    axh.set_xticklabels(cols, rotation=90, fontsize=6)
    cb = f.colorbar(im, ax=axh, shrink=0.6)
    cb.set_label("robust z-score")
    f.suptitle(f"Channel feature clustermap (Ward, k={best_k}), rows ordered by dendrogram",
               color=dk.INK, fontsize=10, x=0.02, ha="left")
    f.tight_layout(rect=[0, 0, 1, 0.95])
    dk.save(f, "g4_cluster_dendrogram_clustermap",
            title="Ward dendrogram + standardised-feature clustermap of the 47 channels",
            tables=["channels", "videos", "video_stats", "channel_stats", "video_titles",
                    "comments", "comments_meta", "video_ad_segments", "video_descriptions"],
            script=SCRIPT, n="47 channels x 16 features", date_range=DATE_RANGE,
            level="group", scope="grp_cluster")


def plot_k_selection(sil, best_k):
    f, ax = dk.fig(6.5, 4)
    ks = sorted(sil.keys())
    ax.plot(ks, [sil[k] for k in ks], marker="o", color=dk.SERIES[0])
    ax.axvline(best_k, color=dk.WARN, linestyle="--", linewidth=1, label=f"chosen k={best_k}")
    ax.set_xlabel("k"); ax.set_ylabel("mean silhouette (Euclidean)")
    ax.set_title("Cluster count selection on the standardised feature vector")
    ax.legend()
    f.tight_layout()
    dk.save(f, "g4_cluster_k_selection",
            title="Silhouette score by k for the data-driven channel clustering",
            tables=["channel_features.csv (derived)"], script=SCRIPT, n="47 channels",
            date_range=DATE_RANGE, level="group", scope="grp_cluster")


def plot_stability(aris, best_k):
    f, ax = dk.fig(6.5, 4)
    ax.hist(aris, bins=25, color=dk.SERIES[0], edgecolor=dk.SURFACE)
    ax.axvline(np.median(aris), color=dk.WARN, linewidth=1.2,
               label=f"median ARI={np.median(aris):.2f}")
    ax.set_xlabel("adjusted Rand index (bootstrap subsample vs. full-data clustering)")
    ax.set_ylabel(f"bootstrap resamples (of {len(aris)})")
    ax.set_title(f"Clustering stability, k={best_k}, 80% subsamples, n={len(aris)} bootstraps")
    ax.legend()
    f.tight_layout()
    dk.save(f, "g4_cluster_stability",
            title="Bootstrap ARI distribution -- clustering stability at n=47",
            tables=["channel_features.csv (derived)"], script=SCRIPT,
            n=f"{len(aris)} bootstraps", date_range=DATE_RANGE, level="group", scope="grp_cluster",
            note="200 subsample-without-replacement bootstraps at 80% of n=47, fixed seed "
                 f"{SEED}; ARI vs. the full-data Ward clustering restricted to the resampled channels.")


def plot_parallel_andrews_radviz(Z, cols, labels, slugs, best_k):
    n_clusters = len(set(labels))
    colors = [dk.SERIES[c - 1] for c in labels]

    # --- Parallel coordinates ---
    f, ax = dk.fig(11, 4.5)
    xs = np.arange(len(cols))
    for i in range(Z.shape[0]):
        ax.plot(xs, Z[i], color=colors[i], alpha=0.55, linewidth=1)
    ax.set_xticks(xs); ax.set_xticklabels(cols, rotation=45, ha="right", fontsize=6)
    ax.set_ylabel("robust z-score")
    ax.set_title(f"Parallel coordinates of the standardised feature vector, coloured by cluster (k={best_k})")
    f.tight_layout()
    dk.save(f, "g4_cluster_parallel_coords",
            title="Parallel-coordinates view of the 47-channel feature vector by cluster",
            tables=["channel_features.csv (derived)"], script=SCRIPT, n="47 channels",
            date_range=DATE_RANGE, level="group", scope="grp_cluster")

    # --- Andrews curves ---
    f, ax = dk.fig(8, 4.5)
    t = np.linspace(-np.pi, np.pi, 200)
    p = Z.shape[1]
    basis = [np.ones_like(t)]
    k = 1
    while len(basis) < p:
        basis.append(np.sin(k * t));
        if len(basis) < p:
            basis.append(np.cos(k * t))
        k += 1
    basis = np.array(basis[:p]) / np.sqrt(2)
    basis[0] = 1 / np.sqrt(2)
    curves = Z @ basis
    for i in range(Z.shape[0]):
        ax.plot(t, curves[i], color=colors[i], alpha=0.55, linewidth=1)
    ax.set_xlabel("t"); ax.set_ylabel("f(t)")
    ax.set_title(f"Andrews curves of the standardised feature vector, coloured by cluster (k={best_k})")
    f.tight_layout()
    dk.save(f, "g4_cluster_andrews",
            title="Andrews curves of the 47-channel feature vector by cluster",
            tables=["channel_features.csv (derived)"], script=SCRIPT, n="47 channels",
            date_range=DATE_RANGE, level="group", scope="grp_cluster")

    # --- RadViz ---
    p = Z.shape[1]
    angles = np.linspace(0, 2 * np.pi, p, endpoint=False)
    anchors = np.column_stack([np.cos(angles), np.sin(angles)])
    Zpos = Z - Z.min(axis=0)
    Zpos = Zpos / Zpos.sum(axis=1, keepdims=True).clip(min=1e-9)
    pts = Zpos @ anchors
    f, ax = dk.fig(7, 7)
    theta = np.linspace(0, 2 * np.pi, 200)
    ax.plot(np.cos(theta), np.sin(theta), color=dk.GRID, linewidth=0.8)
    for i in range(len(anchors)):
        ax.plot([0, anchors[i, 0]], [0, anchors[i, 1]], color=dk.GRID, linewidth=0.5)
        ax.text(anchors[i, 0] * 1.08, anchors[i, 1] * 1.08, cols[i], fontsize=5.5,
                color=dk.INK2, ha="center", va="center")
    ax.scatter(pts[:, 0], pts[:, 1], c=colors, s=28, edgecolors=dk.SURFACE, linewidths=0.4)
    ax.set_xlim(-1.3, 1.3); ax.set_ylim(-1.3, 1.3)
    ax.set_aspect("equal")
    ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values():
        s.set_visible(False)
    ax.grid(False)
    ax.set_title(f"RadViz projection of the standardised feature vector, coloured by cluster (k={best_k})")
    f.tight_layout()
    dk.save(f, "g4_cluster_radviz",
            title="RadViz projection of the 47-channel feature vector by cluster",
            tables=["channel_features.csv (derived)"], script=SCRIPT, n="47 channels",
            date_range=DATE_RANGE, level="group", scope="grp_cluster")


def plot_pca_biplot(Z, cols, labels, slugs, best_k):
    pca = PCA(n_components=2, random_state=SEED)
    scores = pca.fit_transform(Z)
    loadings = pca.components_.T * np.sqrt(pca.explained_variance_)
    colors = [dk.SERIES[c - 1] for c in labels]
    f, ax = dk.fig(8, 8)
    score_max = np.abs(scores).max()
    # Fix the axis frame to the score cloud (+30% pad) *before* drawing arrows,
    # so an unusually large loading (here: growth_accel, still the largest
    # post-clipping) cannot blow up autoscale and shrink every point to a
    # speck in the middle -- a real failure mode of unscaled matplotlib
    # biplots once even one arrow is long.
    lim = score_max * 1.3
    ax.set_xlim(-lim, lim); ax.set_ylim(-lim, lim)
    scale = 0.85 * score_max / np.abs(loadings).max()
    for i, c in enumerate(cols):
        ax.arrow(0, 0, loadings[i, 0] * scale, loadings[i, 1] * scale,
                  color=dk.INK3, width=0.002, head_width=0.12, alpha=0.8, zorder=2,
                  length_includes_head=True)
        ax.text(loadings[i, 0] * scale * 1.12, loadings[i, 1] * scale * 1.12, c,
                fontsize=5.5, color=dk.WARN, ha="center", va="center")
    ax.scatter(scores[:, 0], scores[:, 1], c=colors, s=32, edgecolors=dk.SURFACE, linewidths=0.5, zorder=3)
    for i, s in enumerate(slugs):
        ax.annotate(s, scores[i], fontsize=5, color=dk.INK2, xytext=(3, 3),
                    textcoords="offset points")
    ax.axhline(0, color=dk.GRID, linewidth=0.6); ax.axvline(0, color=dk.GRID, linewidth=0.6)
    ax.set_xlabel(f"PC1 ({pca.explained_variance_ratio_[0]:.0%} var)")
    ax.set_ylabel(f"PC2 ({pca.explained_variance_ratio_[1]:.0%} var)")
    ax.set_title(f"PCA biplot of the standardised feature vector, coloured by cluster (k={best_k})")
    f.tight_layout()
    dk.save(f, "g4_cluster_pca_biplot",
            title="PCA biplot of the 47-channel feature vector, points coloured by cluster",
            tables=["channel_features.csv (derived)"], script=SCRIPT, n="47 channels",
            date_range=DATE_RANGE, level="group", scope="grp_cluster")
    return pca.explained_variance_ratio_


def main():
    Xdf, cols = build_feature_vector()
    Z = standardize(Xdf, cols)
    Zlink, D, sil, best_k = k_selection(Z)
    print(f"silhouette by k: { {k: round(v,3) for k,v in sil.items()} }")
    print(f"chosen k={best_k} (argmax silhouette)")

    aris, ref_labels = stability_bootstrap(Z, best_k)
    pd.DataFrame({"ari": aris}).to_csv(gl.DATA_DIR / "cluster_stability_ari.csv", index=False)
    print(f"stability: median ARI={np.median(aris):.3f}, mean={aris.mean():.3f}, "
          f"IQR=[{np.percentile(aris,25):.3f}, {np.percentile(aris,75):.3f}] over {N_BOOT} bootstraps")
    if np.median(aris) < 0.5:
        print("STABILITY FINDING: clustering does not survive resampling at n=47 "
              "(median ARI < 0.5) -- reported as the finding, not hidden behind a clean partition.")

    Xdf["grp_cluster"] = ["cluster_" + str(c) for c in ref_labels]
    long = pd.DataFrame({
        "channel_id": Xdf["channel_id"], "handle": Xdf["handle"], "slug": Xdf["slug"],
        "dimension": "grp_cluster", "group": Xdf["grp_cluster"],
    })
    long.to_csv(gl.GROUPS_DIR / "channel_groups_cluster.csv", index=False)
    print(Xdf["grp_cluster"].value_counts())

    plot_dendrogram_clustermap(Z, Xdf["slug"].values, Z, cols, best_k)
    plot_k_selection(sil, best_k)
    plot_stability(aris, best_k)
    plot_parallel_andrews_radviz(Z, cols, ref_labels, Xdf["slug"].values, best_k)
    evr = plot_pca_biplot(Z, cols, ref_labels, Xdf["slug"].values, best_k)
    print(f"PCA explained variance ratio PC1/PC2: {evr[0]:.3f}/{evr[1]:.3f}")


if __name__ == "__main__":
    main()
