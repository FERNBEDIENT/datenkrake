"""Family E / task 2b -- exact and near-duplicate comment text.

Exact duplicates: normalised-text groups (strip/lowercase/collapse whitespace),
computed within video, within channel, and across channels.

Near-duplicates: word 3-gram shingling + MinHash (K=16 permutation hashes,
implemented with zlib.crc32 + linear-congruential permutations, no external
MinHash/LSH library) + LSH banding (8 bands x 2 rows) to keep candidate-pair
generation sub-quadratic on 556k distinct texts, then exact Jaccard on the
candidate pairs only. The cross-channel near-duplicate set is the headline
output per AGENT_BRIEF.

Scope: normalised texts with 25-250 characters (very short comments like
"Danke" or a single emoji are handled separately as the emoji/short-text share
in 60_comment_profile.py -- they are not "duplicates" in any interesting sense,
everyone says "Danke"). Very long texts (>250 chars, ~4% of comments) are
excluded from the shingling pass for compute reasons and noted as a limitation.

Writes:
  data/dup_exact_summary.csv         cross-tab: exact-dup group counts within video/channel/cross-channel
  data/dup_exact_cross_channel.csv   the cross-channel exact-duplicate text groups themselves
  data/dup_near_candidates.csv       verified near-dup pairs (Jaccard >= JACCARD_THRESH) with channel info
  figures/e_dup_funnel.png           funnel: candidate pairs -> verified pairs -> cross-channel pairs

Usage: .venv-analysis/Scripts/python analysis/audit-2026-09-12/forensics/E-anomaly/scripts/60_comment_duplicates.py
"""
from __future__ import annotations

import re
import sys
import zlib
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "data"
OUT.mkdir(parents=True, exist_ok=True)

MINLEN, MAXLEN = 25, 250
K = 16                 # minhash permutations
BANDS, ROWS = 8, 2      # 8*2 = 16
JACCARD_THRESH = 0.5
SEED = 0
WORD_RE = re.compile(r"[^\W\d_]+", re.UNICODE)  # letters only tokens (umlaut-safe)


def normalise(s: pd.Series) -> pd.Series:
    return s.fillna("").str.strip().str.lower().str.replace(r"\s+", " ", regex=True)


def word_shingles(text, n=3):
    words = WORD_RE.findall(text)
    if len(words) < n:
        return []
    return [" ".join(words[i:i + n]) for i in range(len(words) - n + 1)]


def main():
    co = dk.load("comments", columns=["id", "video_id", "author_channel_id", "text",
                                       "first_seen_at"])
    vids = dk.load("videos", columns=["id", "channel_id"])
    ch = dk.channel_map()[["id", "handle"]]
    date_range = f"{co['first_seen_at'].min().date()}..{co['first_seen_at'].max().date()}"

    co = co.merge(vids, left_on="video_id", right_on="id", how="left", suffixes=("", "_v"))
    co = co.merge(ch, left_on="channel_id", right_on="id", how="left", suffixes=("", "_ch"))
    co["norm"] = normalise(co["text"])
    co["norm_len"] = co["norm"].str.len()

    n_total = len(co)

    # ---------------------------------------------------------- exact duplicates
    # A "group" = one normalised text string that recurs >=2 times, restricted to
    # substantive text (len>=15) so generic one-word replies ("Danke", "Super")
    # don't dominate the count -- those are covered separately as short-text share.
    substantive = co[co["norm_len"] >= 15].copy()
    grp = substantive.groupby("norm")
    sizes = grp.size()
    dup_texts = sizes[sizes >= 2].index

    dup = substantive[substantive["norm"].isin(dup_texts)]
    per_text_videos = dup.groupby("norm")["video_id"].nunique()
    per_text_channels = dup.groupby("norm")["channel_id"].nunique()
    per_text_authors = dup.groupby("norm")["author_channel_id"].nunique()

    within_video_only = int((per_text_videos == 1).sum())
    within_channel_cross_video = int(((per_text_videos > 1) & (per_text_channels == 1)).sum())
    cross_channel = int((per_text_channels > 1).sum())

    summary = pd.DataFrame([{
        "n_comments_total": n_total,
        "n_comments_substantive_len_ge15": len(substantive),
        "n_distinct_substantive_texts": len(sizes),
        "n_duplicate_text_groups": len(dup_texts),
        "n_comment_rows_in_duplicate_groups": len(dup),
        "dup_groups_within_single_video": within_video_only,
        "dup_groups_within_single_channel_cross_video": within_channel_cross_video,
        "dup_groups_cross_channel": cross_channel,
    }])
    summary.to_csv(OUT / "dup_exact_summary.csv", index=False)

    cross_rows = []
    for txt in per_text_channels[per_text_channels > 1].index:
        sub = dup[dup["norm"] == txt]
        cross_rows.append({
            "norm_text": txt[:300],
            "n_occurrences": len(sub),
            "n_channels": sub["channel_id"].nunique(),
            "n_videos": sub["video_id"].nunique(),
            "n_distinct_authors": sub["author_channel_id"].nunique(),
            "channels": "|".join(sorted(sub["handle"].dropna().unique())),
            "same_author_across_channels": sub["author_channel_id"].nunique() == 1,
        })
    cross_df = pd.DataFrame(cross_rows).sort_values("n_channels", ascending=False)
    cross_df.to_csv(OUT / "dup_exact_cross_channel.csv", index=False)

    print(f"exact duplicates (substantive, len>=15): {len(dup_texts)} groups, "
          f"{len(dup)} comment rows ({len(dup)/len(substantive):.4%} of substantive comments)")
    print(f"  within one video only: {within_video_only}")
    print(f"  within one channel, across videos: {within_channel_cross_video}")
    print(f"  CROSS-CHANNEL: {cross_channel} text groups "
          f"({cross_df['n_occurrences'].sum()} comment rows)")

    # ---------------------------------------------------------- near-duplicates
    scope = co[(co["norm_len"] >= MINLEN) & (co["norm_len"] <= MAXLEN)].copy()
    texts = scope["norm"].drop_duplicates().reset_index(drop=True)
    print(f"near-dup scope: {len(scope)} comments, {len(texts)} distinct texts "
          f"({MINLEN}-{MAXLEN} chars)")

    text_idx_map = {t: i for i, t in enumerate(texts)}
    shingle_sets = [None] * len(texts)
    flat_hash, flat_idx = [], []
    for i, t in enumerate(texts):
        shingles = word_shingles(t)
        if not shingles:
            shingle_sets[i] = frozenset()
            continue
        hashes = [zlib.crc32(s.encode("utf-8")) for s in shingles]
        shingle_sets[i] = frozenset(hashes)
        flat_hash.extend(hashes)
        flat_idx.extend([i] * len(hashes))

    n_texts = len(texts)
    flat_hash = np.asarray(flat_hash, dtype=np.uint64)
    flat_idx = np.asarray(flat_idx, dtype=np.int64)
    print(f"  {len(flat_hash)} total shingle occurrences across {n_texts} texts")

    rng = np.random.default_rng(SEED)
    P = np.uint64((1 << 61) - 1)  # a Mersenne prime, fits in uint64 arithmetic below
    a_vals = rng.integers(1, 2**31 - 1, size=K, dtype=np.int64).astype(np.uint64)
    b_vals = rng.integers(0, 2**31 - 1, size=K, dtype=np.int64).astype(np.uint64)

    order = np.argsort(flat_idx, kind="stable")
    flat_idx_sorted = flat_idx[order]
    flat_hash_sorted = flat_hash[order]
    # boundaries of each text's shingle run in the sorted-by-text array
    change = np.flatnonzero(np.diff(flat_idx_sorted)) + 1
    starts = np.concatenate(([0], change))
    ends = np.concatenate((change, [len(flat_idx_sorted)]))
    present_idx = flat_idx_sorted[starts]  # which text index each run belongs to

    sig = np.full((n_texts, K), np.iinfo(np.int64).max, dtype=np.int64)
    for k in range(K):
        transformed = ((a_vals[k] * flat_hash_sorted + b_vals[k]) % P).astype(np.int64)
        # per-run minimum via reduceat (array is grouped/sorted by text already)
        run_min = np.minimum.reduceat(transformed, starts)
        sig[present_idx, k] = run_min
    print(f"  minhash signature matrix: {sig.shape}")

    # LSH banding: texts sharing a band's row-values collide into one bucket.
    candidates = set()
    for b in range(BANDS):
        band = sig[:, b * ROWS:(b + 1) * ROWS]
        # texts with an empty shingle set (all-max sentinel) never collide
        valid = ~np.all(band == np.iinfo(np.int64).max, axis=1)
        keys = pd.Series([tuple(r) for r in band[valid]], index=np.flatnonzero(valid))
        for _, idxs in keys.groupby(keys).groups.items():
            idxs = list(idxs)
            if len(idxs) < 2 or len(idxs) > 200:  # skip mega-buckets (near-empty shingles)
                continue
            for i in range(len(idxs)):
                for j in range(i + 1, len(idxs)):
                    candidates.add((idxs[i], idxs[j]) if idxs[i] < idxs[j] else (idxs[j], idxs[i]))
    print(f"  LSH candidate pairs: {len(candidates)}")

    verified = []
    for i, j in candidates:
        si, sj = shingle_sets[i], shingle_sets[j]
        if not si or not sj:
            continue
        inter = len(si & sj)
        union = len(si | sj)
        jac = inter / union if union else 0.0
        if jac >= JACCARD_THRESH:
            verified.append((i, j, jac))
    print(f"  verified near-dup pairs (Jaccard>={JACCARD_THRESH}): {len(verified)}")

    # join back to channel/video info for each side of each verified pair
    text_meta = (scope.groupby("norm")
                 .agg(channels=("handle", lambda s: sorted(set(s.dropna()))),
                      videos=("video_id", lambda s: sorted(set(s))),
                      authors=("author_channel_id", lambda s: sorted(set(s.dropna()))),
                      n_occ=("norm", "size"))
                 .reset_index())
    text_meta_idx = text_meta.set_index(text_meta["norm"].map(text_idx_map))

    rows = []
    for i, j, jac in verified:
        ti, tj = texts[i], texts[j]
        mi = text_meta_idx.loc[i]
        mj = text_meta_idx.loc[j]
        chans = set(mi["channels"]) | set(mj["channels"])
        rows.append({
            "text_a": ti[:200], "text_b": tj[:200], "jaccard": round(jac, 3),
            "channels_a": "|".join(mi["channels"]), "channels_b": "|".join(mj["channels"]),
            "n_channels_union": len(chans),
            "cross_channel": len(chans) > 1,
            "authors_a": len(mi["authors"]), "authors_b": len(mj["authors"]),
            "same_author": bool(set(mi["authors"]) & set(mj["authors"])),
        })
    near_df = pd.DataFrame(rows).sort_values(["cross_channel", "jaccard"], ascending=[False, False])
    near_df.to_csv(OUT / "dup_near_candidates.csv", index=False)

    n_cross = int(near_df["cross_channel"].sum()) if len(near_df) else 0
    print(f"  of which cross-channel: {n_cross}")

    # ---------------------------------------------------------------- figure ----
    funnel_stages = [
        ("distinct texts\n(25-250 chars)", n_texts),
        ("LSH candidate\npairs", len(candidates)),
        (f"verified pairs\n(Jaccard>={JACCARD_THRESH})", len(verified)),
        ("...cross-channel", n_cross),
    ]
    f, ax = dk.fig(8, 4.5)
    labels = [s[0] for s in funnel_stages]
    vals = [s[1] for s in funnel_stages]
    y = np.arange(len(vals))[::-1]
    widths = np.array(vals, dtype=float)
    maxw = widths.max() if widths.max() > 0 else 1
    for yi, w, lab, v in zip(y, widths, labels, vals):
        ax.barh(yi, w, height=0.55, color=dk.SERIES[0], alpha=0.85)
        ax.text(w + maxw * 0.01, yi, f"{v:,}", va="center", ha="left", color=dk.INK2, fontsize=8)
    ax.set_yticks(y)
    ax.set_yticklabels(labels, fontsize=8)
    ax.set_xlabel("count (log scale)")
    ax.set_xscale("log")
    ax.set_xlim(1, maxw * 3)
    ax.set_title("Near-duplicate comment detection funnel")
    f.tight_layout()
    dk.save(f, "e_dup_funnel",
            "Near-duplicate comment detection funnel: candidate generation (LSH) to verified pairs to cross-channel pairs",
            tables=["comments"], script="forensics/E-anomaly/scripts/60_comment_duplicates.py",
            n=n_texts, date_range=date_range, level="forensics",
            note=f"Word 3-gram MinHash (K={K}) + LSH banding ({BANDS}x{ROWS}); "
                 f"scope = normalised text {MINLEN}-{MAXLEN} chars.")
    print("wrote e_dup_funnel.png")


if __name__ == "__main__":
    main()
