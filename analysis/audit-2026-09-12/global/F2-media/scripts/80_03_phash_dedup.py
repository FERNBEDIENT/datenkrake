"""F2 task 3 -- phash near-duplicate reuse, within- and cross-channel.

thumbnails.phash is a 64-bit perceptual hash (16 hex chars after the \\x prefix). thumbnails
has 23,599 rows but only 19,379 distinct video_id (a video with >1 row had its thumbnail
swapped over time -- that history belongs to family B's retro-edit analysis, not ours). We
take one canonical row per video (most recent by last_seen_at), so this graph reads
"current thumbnail vs. current thumbnail", not inflated by a channel's own historical swaps.

THRESHOLD, the honest version of how we got here (see dead_ends.md for the full story):
  1st attempt: compare the observed all-pairs Hamming-distance histogram (19,379 hashes,
  187.8M unordered pairs, computed via byte-unpack + 8-bit popcount lookup in row blocks)
  to a Binomial(64,0.5) "independent random bits" null. Rejected: this corpus is visually
  homogeneous (dark/product-photo smart-home thumbnails), so even unrelated pairs correlate
  far more than coin flips, and the observed histogram never clears that null -- unusable.
  2nd attempt: a permutation null (each of the 8 phash bytes independently shuffled across
  images). Better-behaved (its histogram is a clean bell centred near d=30), but the
  observed/null excess ratio only drops below 5x at d=16, and the corpus is visually similar
  enough that a "statistically excess" threshold this loose implies *tens of millions* of
  "near-duplicate" pairs -- not a workable notion of duplication, just a restatement that
  the corpus is photographically homogeneous. Also rejected as the headline threshold (kept
  as the diagnostic histogram figure, because the shape itself is informative).
  Used here: EXACT phash equality (Hamming = 0) is the headline tier -- unambiguous, and
  under the permutation null its expected count is statistically zero (0 occurrences in
  the null pass), so any exact match is real structure, not chance. A second, conservative
  "near" tier at Hamming<=4 is added (observed/null ratio ~46,000x at d=4, i.e. astronomically
  non-chance) using a union-find pass so memory stays O(N) instead of O(pairs) -- the naive
  edge-list approach at this threshold produces >500,000 pair rows dominated by combinatorial
  blow-up inside a handful of large clusters, which is not a useful deliverable.
"""
from __future__ import annotations

import sys
from math import comb
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk
import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parents[1]
DATA = HERE / "data"
DATA.mkdir(parents=True, exist_ok=True)

POPCOUNT8 = np.array([bin(i).count("1") for i in range(256)], dtype=np.uint8)
RNG = np.random.default_rng(20260912)
NEAR_THRESHOLD = 4  # see module docstring for the justification


def hex_to_bytes8(s: str) -> np.ndarray:
    h = s[2:] if s.startswith("\\x") else s
    b = bytes.fromhex(h)
    return np.frombuffer(b, dtype=np.uint8)


def load_canonical():
    th = dk.load("thumbnails")
    th = th.sort_values("last_seen_at").groupby("video_id", as_index=False).tail(1)
    vids = dk.load("videos", columns=["id", "channel_id"])
    th = th.merge(vids, left_on="video_id", right_on="id", how="left", suffixes=("", "_v"))
    th = th.reset_index(drop=True)
    codes = np.stack([hex_to_bytes8(s) for s in th["phash"]])
    return th, codes


def full_histogram(codes, block=1500):
    n = codes.shape[0]
    hist = np.zeros(65, dtype=np.int64)
    for i0 in range(0, n, block):
        i1 = min(i0 + block, n)
        blk = codes[i0:i1]
        xor = np.bitwise_xor(blk[:, None, :], codes[None, :, :])
        pc = POPCOUNT8[xor]
        dist = pc.sum(axis=2).astype(np.int16)
        rows_local = np.arange(i0, i1)
        col_idx = np.arange(n)
        mask = col_idx[None, :] > rows_local[:, None]
        hist += np.bincount(dist[mask], minlength=65)[:65]
    return hist


def shuffled_null_codes(codes):
    out = codes.copy()
    for b in range(codes.shape[1]):
        out[:, b] = codes[RNG.permutation(codes.shape[0]), b]
    return out


class UnionFind:
    def __init__(self, n):
        self.parent = np.arange(n)
        self.rank = np.zeros(n, dtype=np.int8)

    def find(self, x):
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:
            self.parent[x], x = root, self.parent[x]
        return root

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return
        if self.rank[ra] < self.rank[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        if self.rank[ra] == self.rank[rb]:
            self.rank[ra] += 1


def union_find_clusters(codes, thr, block=1500):
    """O(N) memory near-dup clustering at Hamming<=thr (no pairwise edge list stored)."""
    n = codes.shape[0]
    uf = UnionFind(n)
    n_edges = 0
    for i0 in range(0, n, block):
        i1 = min(i0 + block, n)
        blk = codes[i0:i1]
        xor = np.bitwise_xor(blk[:, None, :], codes[None, :, :])
        pc = POPCOUNT8[xor]
        dist = pc.sum(axis=2).astype(np.int16)
        rows_local = np.arange(i0, i1)
        col_idx = np.arange(n)
        keep = (col_idx[None, :] > rows_local[:, None]) & (dist <= thr)
        ri, cj = np.nonzero(keep)
        n_edges += len(ri)
        for a, b in zip(rows_local[ri], col_idx[cj]):
            uf.union(int(a), int(b))
    roots = np.array([uf.find(i) for i in range(n)])
    return roots, n_edges


def main():
    th, codes = load_canonical()
    n = len(th)
    total_pairs = n * (n - 1) // 2
    print(f"canonical thumbnails (1 per video, latest): {n} ({total_pairs} unordered pairs)")

    # ---- diagnostic histogram (observed vs. permutation null) ----
    obs_hist = full_histogram(codes)
    assert obs_hist.sum() == total_pairs
    null_codes = shuffled_null_codes(codes)
    null_hist = full_histogram(null_codes)
    assert null_hist.sum() == total_pairs
    ratio = np.where(null_hist > 0, obs_hist / np.maximum(null_hist, 1), np.inf)

    pd.DataFrame({"distance": np.arange(65), "observed": obs_hist, "null_shuffled": null_hist,
                  "obs_over_null": ratio}).to_csv(DATA / "phash_hamming_histogram.csv", index=False)
    print("distance  observed    null(shuffled)   obs/null")
    for d in range(0, 20):
        r = ratio[d]
        print(f"  {d:6d}  {obs_hist[d]:9d}  {null_hist[d]:14d}  {'inf' if not np.isfinite(r) else f'{r:8.1f}'}")

    f, ax = dk.fig(8.5, 4.5)
    xs = np.arange(0, 65)
    ax.plot(xs, obs_hist, color=dk.SERIES[0], lw=1.8, label="observed pairs")
    ax.plot(xs, null_hist, color=dk.SERIES[1], lw=1.6, ls="--",
            label="permutation null (bytes shuffled across images)")
    ax.axvline(NEAR_THRESHOLD + 0.5, color=dk.WARN, ls=":", lw=1.3,
               label=f"conservative 'near' tier (<= {NEAR_THRESHOLD})")
    ax.set_yscale("log")
    ax.set_xlim(0, 45)
    ax.set_xlabel("Hamming distance (bits, of 64)")
    ax.set_ylabel("pair count (log scale)")
    ax.set_title("Pairwise thumbnail phash Hamming-distance distribution vs. a shuffled-byte null")
    ax.legend(fontsize=7.5)
    dk.save(f, "f2_phash_hamming_distribution",
            "Distribution of pairwise phash Hamming distances vs. a permutation null -- "
            "the corpus is too visually homogeneous for a naive 'statistical excess' "
            "threshold to give a workable duplicate count (see dead_ends.md)",
            tables="thumbnails", script="global/F2-media/scripts/80_03_phash_dedup.py",
            n=f"{n} thumbnails / {total_pairs} pairs", date_range="2026-05-25..2026-09-12",
            level="global", scope="")

    # ---- tier 1: EXACT matches (Hamming = 0) ----
    dup_groups = th.groupby("phash")["video_id"].apply(list)
    dup_groups = dup_groups[dup_groups.apply(len) > 1]
    n_exact_videos = sum(len(v) for v in dup_groups)
    print(f"\nEXACT phash matches: {len(dup_groups)} distinct phash values shared by >1 video, "
          f"covering {n_exact_videos} videos ({n_exact_videos / n:.1%} of the canonical set)")

    ch_lookup = th.set_index("video_id")["channel_id"]
    handle_lookup = dk.channel_map().set_index("id")["handle"]
    exact_rows = []
    n_cross_groups = 0
    for ph, vidlist in dup_groups.items():
        chans = {ch_lookup[v] for v in vidlist}
        is_cross = len(chans) > 1
        n_cross_groups += is_cross
        exact_rows.append({"phash": ph, "n_videos": len(vidlist), "n_channels": len(chans),
                            "cross_channel": is_cross,
                            "channels": ";".join(sorted(handle_lookup.get(c, c) for c in chans)),
                            "video_ids": ";".join(vidlist)})
    exact_df = pd.DataFrame(exact_rows).sort_values("n_videos", ascending=False)
    exact_df.to_csv(DATA / "phash_exact_duplicate_groups.csv", index=False)
    print(f"exact-match groups spanning >1 channel: {n_cross_groups} / single-channel-only: "
          f"{len(dup_groups) - n_cross_groups}")
    print("largest exact-duplicate groups:")
    print(exact_df.head(10)[["phash", "n_videos", "n_channels", "channels"]].to_string(index=False))

    # low-detail collision check on the exact-match set
    feat = pd.read_parquet(DATA / "thumb_features_flat.parquet")[["video_id", "brightness", "contrast"]]
    involved_exact = set(v for vs in dup_groups for v in vs)
    feat["in_exact_dup"] = feat["video_id"].isin(involved_exact)
    from scipy.stats import mannwhitneyu
    a = feat.loc[feat.in_exact_dup, "contrast"].dropna().to_numpy()
    b = feat.loc[~feat.in_exact_dup, "contrast"].dropna().to_numpy()
    u, p = mannwhitneyu(a, b, alternative="less")
    print(f"\nlow-detail collision check (exact-match set): median contrast in-set={np.median(a):.4f} "
          f"(n={len(a)}) vs out-of-set={np.median(b):.4f} (n={len(b)}); "
          f"Mann-Whitney (in < out) p={p:.3e}")

    f2, ax2 = dk.fig(7.5, 4.5)
    bins = np.linspace(0, feat["contrast"].max(), 40)
    ax2.hist(b, bins=bins, color=dk.NEUTRAL, alpha=0.6, density=True, label=f"unique phash (n={len(b)})")
    ax2.hist(a, bins=bins, color=dk.SERIES[2], alpha=0.7, density=True, label=f"exact phash match (n={len(a)})")
    ax2.set_xlabel("contrast (stddev of luminance, 0-1)")
    ax2.set_ylabel("density")
    ax2.set_title("Contrast of exact-phash-duplicate thumbnails vs. the rest of the corpus")
    ax2.legend(fontsize=7.5)
    dk.save(f2, "f2_phash_lowdetail_check",
            "Exact-phash-duplicate thumbnails skew low-contrast -- consistent with flat/dark "
            "images being more collision-prone, alongside genuine template reuse",
            tables=["thumbnails", "thumbnail_features"], script="global/F2-media/scripts/80_03_phash_dedup.py",
            n=f"{len(a)}+{len(b)}", date_range="2026-05-25..2026-09-12", level="global", scope="")

    # ---- tier 2: conservative NEAR matches (Hamming <= NEAR_THRESHOLD), union-find ----
    roots, n_edges_near = union_find_clusters(codes, NEAR_THRESHOLD)
    th2 = th.copy()
    th2["cluster_root"] = roots
    clusters = th2.groupby("cluster_root")
    cluster_sizes = clusters.size()
    multi = cluster_sizes[cluster_sizes > 1]
    print(f"\nNEAR tier (Hamming<= {NEAR_THRESHOLD}): {n_edges_near} qualifying pairs "
          f"collapse (via union-find) into {len(multi)} clusters covering {multi.sum()} videos "
          f"({multi.sum() / n:.1%} of the canonical set)")

    near_rows = []
    for root, grp in th2[th2.cluster_root.isin(multi.index)].groupby("cluster_root"):
        chans = grp["channel_id"].unique()
        near_rows.append({
            "cluster_root": root, "n_videos": len(grp), "n_channels": len(chans),
            "cross_channel": len(chans) > 1,
            "channels": ";".join(sorted(handle_lookup.get(c, c) for c in chans)),
            "video_ids": ";".join(grp["video_id"]),
        })
    near_df = pd.DataFrame(near_rows).sort_values("n_videos", ascending=False)
    near_df.to_csv(DATA / "phash_near_duplicate_clusters.csv", index=False)
    n_cross_near = int(near_df["cross_channel"].sum())
    print(f"near-tier clusters spanning >1 channel: {n_cross_near} / single-channel-only: "
          f"{len(near_df) - n_cross_near}")
    print("largest near-duplicate clusters:")
    print(near_df.head(10)[["n_videos", "n_channels", "channels"]].to_string(index=False))

    # cross-channel-only detail table (the interesting set per the brief)
    cross_near = near_df[near_df.cross_channel].copy()
    cross_near.to_csv(DATA / "phash_near_duplicate_cross_channel.csv", index=False)
    print(f"\ncross-channel near-dup clusters saved: {len(cross_near)} "
          f"(phash_near_duplicate_cross_channel.csv)")

    print("done")


if __name__ == "__main__":
    main()
