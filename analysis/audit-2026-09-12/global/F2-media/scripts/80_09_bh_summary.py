"""F2 test-battery summary -- BH-FDR across the WHOLE family battery, not per-script.

Per AGENT_BRIEF.md hard rule 5 ("BH-FDR across your family's whole test battery"), the
per-script bh_fdr() calls in 80_02_drift.py and 80_08_views.py are informative but are not
the final correction: this script pools every p-value F2 produced (drift Spearman tests +
views partial-correlation tests + the phash low-detail Mann-Whitney) into one BH-FDR pass
and reports the family-wide q-values and rejection count.
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk
import numpy as np
import pandas as pd
from scipy.stats import mannwhitneyu

HERE = Path(__file__).resolve().parents[1]
DATA = HERE / "data"


def main():
    drift = pd.read_csv(DATA / "drift_spearman.csv")
    drift["source"] = "80_02_drift"
    drift["test"] = drift["level"] + "|" + drift["scope"] + "|" + drift["feature"]

    views = pd.read_csv(DATA / "views_partial_correlation.csv")
    views["source"] = "80_08_views"
    views["test"] = views["kind"] + "|" + views["feature"]

    # recompute the phash low-detail Mann-Whitney p so it's part of the pooled battery
    feat = pd.read_parquet(DATA / "thumb_features_flat.parquet")[["video_id", "contrast"]]
    exact = pd.read_csv(DATA / "phash_exact_duplicate_groups.csv")
    involved = set(v for vs in exact["video_ids"].str.split(";") for v in vs)
    feat["in_exact_dup"] = feat["video_id"].isin(involved)
    a = feat.loc[feat.in_exact_dup, "contrast"].dropna().to_numpy()
    b = feat.loc[~feat.in_exact_dup, "contrast"].dropna().to_numpy()
    _, p_phash = mannwhitneyu(a, b, alternative="less")
    phash_row = pd.DataFrame([{"source": "80_03_phash_dedup",
                                "test": "exact_dup_contrast_lt_rest", "p": p_phash,
                                "n": len(a) + len(b)}])

    pooled = pd.concat([
        drift[["source", "test", "n", "p"]],
        views[["source", "test", "n", "p"]],
        phash_row[["source", "test", "n", "p"]],
    ], ignore_index=True)

    rej, q = dk.bh_fdr(pooled["p"].to_numpy())
    pooled["q_family_wide"] = q
    pooled["reject_bh_family_wide"] = rej
    pooled.to_csv(DATA / "f2_pooled_bh_fdr.csv", index=False)

    print(f"F2 family-wide test battery: {len(pooled)} tests total")
    print(f"  by source: {pooled['source'].value_counts().to_dict()}")
    print(f"  survive BH-FDR q<0.05 (family-wide): {int(rej.sum())} / {len(pooled)}")
    # sanity: how much does family-wide correction differ from the per-script one?
    print("(compare to the per-script counts reported by 80_02_drift.py and 80_08_views.py -- "
          "pooling makes the correction slightly stricter since m is larger)")


if __name__ == "__main__":
    main()
