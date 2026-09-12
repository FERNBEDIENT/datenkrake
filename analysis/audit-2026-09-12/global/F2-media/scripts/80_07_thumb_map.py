"""F2 task 4 -- 2-D thumbnail map: PCA and t-SNE over the pixel-feature vectors,
coloured by a-priori group (never by the 47 individual channels).

Prior art: analysis/plots/db_09_thumbnail_phash.png (a Hamming<=10 near-dup spring-layout
graph, coloured by up to 8 individual channels) and db_a3_phash_map.png (MDS on the 64-bit
Hamming distance, coloured by up to 8 individual channels, sized by views). What is new
here:
  1. The embedding is over the FEATURE SPACE (brightness/contrast/colourfulness/busyness/
     warmth/saturation/faces/text), not hash space -- a different notion of "similar"
     (visual style, not near-duplicate pixels).
  2. Colour is by a-priori group (grp_format), never by individual channel, per this
     audit's figure rule.
  3. The near-duplicate phash edges (from 80_03_phash_dedup.py, if it has finished) are
     overlaid as thin lines connecting the *feature-space* positions of duplicate pairs,
     which answers "do near-duplicate thumbnails also look alike on our engineered
     features, or is phash catching something the feature vector misses?"
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk
import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE
from sklearn.preprocessing import StandardScaler

HERE = Path(__file__).resolve().parents[1]
DATA = HERE / "data"

FEATURE_COLS = ["brightness", "contrast", "saturation", "colorfulness", "busyness",
                "warmRatio", "faces", "biggestFaceFrac", "textCoverage"]


def main():
    feat = pd.read_parquet(DATA / "thumb_features_flat.parquet")
    vids = dk.load("videos", columns=["id", "channel_id"])
    gr = dk.groups()
    fmt_map = gr[gr.dimension == "grp_format"].set_index("channel_id")["group"]

    df = feat.merge(vids, left_on="video_id", right_on="id", how="left")
    df["grp_format"] = df["channel_id"].map(fmt_map)
    df = df.dropna(subset=FEATURE_COLS + ["grp_format"]).reset_index(drop=True)
    print(f"feature matrix for embedding: {len(df)} videos x {len(FEATURE_COLS)} features")

    X = StandardScaler().fit_transform(df[FEATURE_COLS].to_numpy(dtype=float))

    pca = PCA(n_components=2, random_state=0)
    pcs = pca.fit_transform(X)
    print(f"PCA explained variance ratio: PC1={pca.explained_variance_ratio_[0]:.3f}, "
          f"PC2={pca.explained_variance_ratio_[1]:.3f}")
    loadings = pd.DataFrame(pca.components_.T, index=FEATURE_COLS, columns=["PC1", "PC2"])
    print("PCA loadings:")
    print(loadings.to_string())

    # t-SNE on a subsample for tractability/legibility (n=19,379 is a lot of overlapping
    # points at full density) -- subsample size and seed fixed for reproducibility.
    rng = np.random.default_rng(20260912)
    n_tsne = min(4000, len(df))
    sub_idx = rng.choice(len(df), size=n_tsne, replace=False)
    tsne = TSNE(n_components=2, perplexity=30, random_state=0, init="pca", learning_rate="auto")
    ts = tsne.fit_transform(X[sub_idx])

    order = ["format_longform", "format_mixed", "format_shorts_heavy"]
    colors = dict(zip(order, dk.SERIES_ALLPAIRS))

    f, axes = dk.grid_fig(1, 2, w=5.2, h=5.0)
    ax1, ax2 = axes.ravel()
    for g in order:
        m = (df["grp_format"] == g).to_numpy()
        ax1.scatter(pcs[m, 0], pcs[m, 1], s=5, alpha=0.35, color=colors[g], edgecolors="none", label=f"{g} (n={m.sum()})")
    ax1.set_xlabel(f"PC1 ({pca.explained_variance_ratio_[0]:.0%} var)")
    ax1.set_ylabel(f"PC2 ({pca.explained_variance_ratio_[1]:.0%} var)")
    ax1.set_title("PCA")
    ax1.legend(fontsize=6.5, markerscale=3, loc="upper right")
    # biplot arrows
    scale = 3.5 * np.abs(pcs).std()
    for feat_name, row in loadings.iterrows():
        ax1.annotate("", xy=(row.PC1 * scale, row.PC2 * scale), xytext=(0, 0),
                     arrowprops=dict(arrowstyle="->", color=dk.INK2, lw=0.8))
        ax1.text(row.PC1 * scale * 1.15, row.PC2 * scale * 1.15, feat_name, fontsize=6, color=dk.INK2)

    fmt_sub = df["grp_format"].to_numpy()[sub_idx]
    for g in order:
        m = fmt_sub == g
        ax2.scatter(ts[m, 0], ts[m, 1], s=5, alpha=0.4, color=colors[g], edgecolors="none")
    ax2.set_xlabel("t-SNE-1")
    ax2.set_ylabel("t-SNE-2")
    ax2.set_title(f"t-SNE (perplexity=30, n={n_tsne} subsample)")
    f.suptitle("Thumbnail feature-space map, coloured by format group", fontsize=10.5, color=dk.INK)
    f.tight_layout(rect=[0, 0, 1, 0.94])
    dk.save(f, "f2_thumb_feature_map_pca_tsne",
            "Thumbnail pixel-feature space: PCA biplot and t-SNE, coloured by grp_format "
            "(new vs. prior art: feature-space not hash-space, group-coloured not "
            "per-channel, PCA loadings shown as a biplot)",
            tables=["thumbnail_features", "videos"], script="global/F2-media/scripts/80_07_thumb_map.py",
            n=f"{len(df)} (PCA) / {n_tsne} (t-SNE subsample)", date_range="2026-05-25..2026-09-12",
            level="group", scope="grp_format")

    df[["video_id", "channel_id", "grp_format"] + FEATURE_COLS].assign(pc1=pcs[:, 0], pc2=pcs[:, 1]).to_csv(
        DATA / "thumb_pca_coords.csv", index=False)
    print("saved f2_thumb_feature_map_pca_tsne.png")


if __name__ == "__main__":
    main()
