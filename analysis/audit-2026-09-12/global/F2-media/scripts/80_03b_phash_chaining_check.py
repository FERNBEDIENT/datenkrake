"""F2 task 3 follow-up -- is the Hamming<=4 union-find 'near tier' from 80_03 actually a
set of visually-similar clusters, or a single-linkage chaining artifact?

Union-find on a distance threshold performs single-linkage clustering: if A-B<=thr and
B-C<=thr, A and C are joined even if A-C is far larger than thr. In a visually dense,
homogeneous corpus (this one) that chains very easily. This script re-opens each near-tier
cluster from phash_near_duplicate_clusters.csv and checks the ACTUAL internal pairwise
Hamming distances (full enumeration for clusters small enough, a random sample of 40
members for the very large one) against the thr=4 the cluster was built at.

Cheap: it reuses the already-saved cluster CSV instead of repeating the full N^2 pass.
"""
from __future__ import annotations

import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk
import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parents[1]
DATA = HERE / "data"
NEAR_THRESHOLD = 4
SAMPLE_CAP = 40


def hex_to_bytes(s: str) -> bytes:
    h = s[2:] if s.startswith("\\x") else s
    return bytes.fromhex(h)


def hamming(a: bytes, b: bytes) -> int:
    return sum(bin(x ^ y).count("1") for x, y in zip(a, b))


def main():
    near = pd.read_csv(DATA / "phash_near_duplicate_clusters.csv").sort_values("n_videos", ascending=False)
    th = dk.load("thumbnails")
    th = th.sort_values("last_seen_at").groupby("video_id", as_index=False).tail(1).set_index("video_id")

    rng = random.Random(20260912)
    rows = []
    for _, row in near.iterrows():
        vids = row["video_ids"].split(";")
        sample = vids if len(vids) <= SAMPLE_CAP else rng.sample(vids, SAMPLE_CAP)
        hashes = [hex_to_bytes(th.loc[v, "phash"]) for v in sample]
        dists = [hamming(hashes[i], hashes[j]) for i in range(len(hashes)) for j in range(i + 1, len(hashes))]
        dists = np.array(dists)
        rows.append({
            "n_videos": row["n_videos"], "n_channels": row["n_channels"],
            "cross_channel": row["cross_channel"],
            "n_pairs_checked": len(dists), "sampled": len(vids) > SAMPLE_CAP,
            "mean_internal_dist": dists.mean(), "max_internal_dist": int(dists.max()),
            "frac_internal_gt_thr": (dists > NEAR_THRESHOLD).mean(),
        })
    out = pd.DataFrame(rows)
    out["is_tight"] = out["frac_internal_gt_thr"] < 0.10  # <10% of pairs violate the build threshold
    out.to_csv(DATA / "phash_near_dup_chaining_check.csv", index=False)

    n_chained = int((~out["is_tight"]).sum())
    n_tight = int(out["is_tight"].sum())
    print(f"near-tier clusters checked: {len(out)}; tight (internal structure matches the "
          f"threshold they were built at): {n_tight}; chained (mostly NOT actually close, i.e. a "
          f"single-linkage artifact): {n_chained}")
    print(out.to_string(index=False))

    tight = out[out.is_tight]
    print(f"\nTight clusters are the only ones defensible as genuine reuse. Of those, "
          f"{int(tight.cross_channel.sum())} are cross-channel, {int((~tight.cross_channel).sum())} "
          f"are single-channel template recycling.")


if __name__ == "__main__":
    main()
