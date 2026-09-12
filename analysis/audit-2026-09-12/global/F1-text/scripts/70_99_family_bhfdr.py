"""Family F1 (text) -- pool every hypothesis test from this family's battery and
apply ONE Benjamini-Hochberg pass across all of them, per AGENT_BRIEF.md rule 5
("BH-FDR across your family's whole test battery").

Individual scripts (70_30, 70_40, 70_70) already ran a within-script BH-FDR
pass so each figure could mark significance at the time it was produced. This
script is the family-level reconciliation: it reads their raw p-values back
out of the cache csvs, pools all of them, and reports the combined q-values
and reject counts -- the number that actually matters for the audit-wide
multiple-comparison accounting.

Every p-value producing test in F1 (title/transcript family) at time of
writing:
  70_30_titles_clickbait.py   -- per-channel marker-rate drift, permutation p
  70_40_titles_churn.py       -- paired before/after title-edit Wilcoxon p
  70_70_speaking_rate.py      -- per-channel WPM drift, OLS p

70_10 (Zipf/Heaps), 70_50 (vocab turnover), 70_60 (NMF), 70_80 (MTLD/self-sim),
70_90 (sponsor placement) report point estimates + bootstrap CIs or descriptive
agreement rates, not p-values, so they contribute no rows here -- consistent
with dead_ends.md.
"""
from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

CACHE = Path(__file__).resolve().parents[1] / "cache"


def main():
    frames = []

    d1 = pd.read_csv(CACHE / "clickbait_drift_tests.csv")
    d1 = d1.rename(columns={"p_perm": "p"})
    d1["test_family"] = "70_30_clickbait_marker_drift"
    d1["test_id"] = "70_30:" + d1["handle"] + ":" + d1["marker"]
    frames.append(d1[["test_family", "test_id", "p", "n"]])

    d2 = pd.read_csv(CACHE / "title_edits_before_after_summary.csv")
    d2 = d2.rename(columns={"wilcoxon_p": "p"})
    d2["test_family"] = "70_40_title_edit_before_after"
    d2["test_id"] = "70_40:" + d2["feature"]
    frames.append(d2[["test_family", "test_id", "p", "n"]])

    d3 = pd.read_csv(CACHE / "speaking_rate_per_channel.csv")
    d3 = d3.dropna(subset=["drift_p"]).rename(columns={"drift_p": "p"})
    d3["test_family"] = "70_70_speaking_rate_drift"
    d3["test_id"] = "70_70:" + d3["handle"]
    frames.append(d3[["test_family", "test_id", "p", "n"]])

    all_tests = pd.concat(frames, ignore_index=True)
    rej, q = dk.bh_fdr(all_tests["p"].values)
    all_tests["q_bh_family"] = q
    all_tests["reject_bh_family"] = rej
    all_tests = all_tests.sort_values("p")
    all_tests.to_csv(CACHE / "family_bhfdr_all_tests.csv", index=False)

    print(f"F1 family-wide test battery: n={len(all_tests)}")
    for fam, g in all_tests.groupby("test_family"):
        print(f"  {fam}: n={len(g)}, reject(q<0.05)={int(g['reject_bh_family'].sum())}")
    print(f"TOTAL reject(q<0.05) at family-wide correction: {int(all_tests['reject_bh_family'].sum())} "
          f"of {len(all_tests)}")
    print("(within-script BH markers already baked into the f1_clickbait_caps_drift figure use the "
          "70_30-only correction, n=215 -- the family-wide n is larger so the family-wide q-values "
          "are slightly more conservative; see findings.md for the reconciled count.)")


if __name__ == "__main__":
    main()
