"""F2 task 5 -- do thumbnail features relate to views? Conditioned on channel + age,
with the uncontrolled version shown alongside as a cautionary contrast.

Family D owns the general correlation battery; this stays narrowly on the
thumbnail-feature question and cross-references D's methodology (partial correlation via
Frisch-Waugh-Lovell residualization: regress both the feature and log(views) on channel
fixed effects + video age, correlate what's left).

Views = latest observed video_stats.views per video (our last poll, not a final total --
videos are still accumulating views, and polling tier itself depends on age, which is
exactly why age has to be a control here, not just a caveat).
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk
import numpy as np
import pandas as pd
from scipy import stats

HERE = Path(__file__).resolve().parents[1]
DATA = HERE / "data"

FEATURES = ["brightness", "contrast", "saturation", "colorfulness", "busyness",
            "warmRatio", "faces", "biggestFaceFrac", "textCoverage"]


def residualize(y, design):
    """OLS residuals of y on `design` (already includes an intercept column)."""
    coef, *_ = np.linalg.lstsq(design, y, rcond=None)
    return y - design @ coef


def paired_boot_ci(x, y, n=300, seed=20260912, alpha=0.05):
    """Percentile bootstrap CI for Spearman rho(x, y), resampling pairs jointly."""
    rng = np.random.default_rng(seed)
    n_obs = len(x)
    idx = rng.integers(0, n_obs, size=(n, n_obs))
    vals = np.empty(n)
    for i in range(n):
        vals[i] = stats.spearmanr(x[idx[i]], y[idx[i]]).statistic
    lo, hi = np.percentile(vals, [100 * alpha / 2, 100 * (1 - alpha / 2)])
    return float(lo), float(hi)


def main():
    feat = pd.read_parquet(DATA / "thumb_features_flat.parquet")
    vids = dk.load("videos", columns=["id", "channel_id", "published_at"])
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views"])
    last = vs.sort_values("observed_at").groupby("video_id", as_index=False).tail(1)[["video_id", "views"]]

    df = feat.merge(vids, left_on="video_id", right_on="id", how="left").merge(
        last, on="video_id", how="left")
    df = df.dropna(subset=["views", "published_at"]).copy()
    export_ts = pd.Timestamp(dk.EXPORT_TS)
    df["age_days"] = (export_ts - df["published_at"]).dt.total_seconds() / 86400
    df["log_views"] = np.log1p(df["views"])

    # drop channels below the n>=30 gate for the fixed-effects design (PLAN.md SS1 uses
    # n>=30 for per-channel correlations; the same floor applies to a channel dummy
    # carrying real information here)
    counts = df["channel_id"].value_counts()
    df = df[df["channel_id"].isin(counts[counts >= 30].index)].reset_index(drop=True)
    n_channels = df["channel_id"].nunique()
    print(f"n={len(df)} videos across {n_channels} channels (channel n>=30 gate)")

    chan_dummies = pd.get_dummies(df["channel_id"], drop_first=True, dtype=float)
    design = np.column_stack([np.ones(len(df)), df["age_days"].to_numpy(), chan_dummies.to_numpy()])

    y_resid = residualize(df["log_views"].to_numpy(dtype=float), design)

    rows = []
    for f in FEATURES:
        x = df[f].to_numpy(dtype=float)
        mask = np.isfinite(x)
        if mask.sum() < 30:
            continue
        # uncontrolled
        yv = df.loc[mask, "log_views"].to_numpy(dtype=float)
        rho_u, p_u = stats.spearmanr(x[mask], yv)
        ci_lo_u, ci_hi_u = paired_boot_ci(x[mask], yv)
        rows.append({"feature": f, "kind": "uncontrolled", "n": int(mask.sum()), "rho": rho_u, "p": p_u,
                     "ci_lo": ci_lo_u, "ci_hi": ci_hi_u})
        # controlled: residualize x on the same design (only over rows where x is finite)
        d_sub = design[mask]
        x_resid = residualize(x[mask], d_sub)
        y_resid_sub = y_resid[mask]
        rho_c, p_c = stats.spearmanr(x_resid, y_resid_sub)
        ci_lo_c, ci_hi_c = paired_boot_ci(x_resid, y_resid_sub)
        rows.append({"feature": f, "kind": "observational+controls", "n": int(mask.sum()), "rho": rho_c, "p": p_c,
                     "ci_lo": ci_lo_c, "ci_hi": ci_hi_c})

    res = pd.DataFrame(rows)
    rej, q = dk.bh_fdr(res["p"].to_numpy())
    res["q"] = q
    res["reject_bh"] = rej
    res.to_csv(DATA / "views_partial_correlation.csv", index=False)

    print(f"tests: {len(res)} ({res.kind.eq('uncontrolled').sum()} uncontrolled, "
          f"{res.kind.eq('observational+controls').sum()} controlled)")
    print(res.sort_values(["feature", "kind"]).to_string(index=False))

    # figure: paired bar of uncontrolled vs controlled rho per feature
    piv = res.pivot(index="feature", columns="kind", values="rho").loc[FEATURES]
    f, ax = dk.fig(8.5, 5)
    yy = np.arange(len(piv))
    h = 0.35
    piv_ci = res.pivot(index="feature", columns="kind", values=["ci_lo", "ci_hi"]).loc[FEATURES]
    xerr_u = np.abs(np.vstack([piv["uncontrolled"] - piv_ci[("ci_lo", "uncontrolled")],
                                piv_ci[("ci_hi", "uncontrolled")] - piv["uncontrolled"]]))
    xerr_c = np.abs(np.vstack([piv["observational+controls"] - piv_ci[("ci_lo", "observational+controls")],
                                piv_ci[("ci_hi", "observational+controls")] - piv["observational+controls"]]))
    ax.barh(yy - h / 2, piv["uncontrolled"], height=h, color=dk.WARN, label="uncontrolled Spearman rho",
            xerr=xerr_u, error_kw=dict(ecolor=dk.INK2, lw=0.8, capsize=2))
    ax.barh(yy + h / 2, piv["observational+controls"], height=h, color=dk.SERIES[0],
            label="[observational+controls] partial rho (channel + age residualized)",
            xerr=xerr_c, error_kw=dict(ecolor=dk.INK2, lw=0.8, capsize=2))
    ax.axvline(0, color=dk.GRID, lw=1)
    ax.set_yticks(yy)
    ax.set_yticklabels(piv.index)
    ax.set_xlabel("Spearman rho vs. log(1+views)")
    ax.set_title("Thumbnail feature vs. views: uncontrolled correlation collapses under channel+age controls")
    ax.set_xlim(right=piv.to_numpy().max() * 1.15 + 0.05)
    ax.legend(fontsize=7.5, loc="upper right", bbox_to_anchor=(1.0, -0.09), ncol=1, frameon=False)
    f.subplots_adjust(bottom=0.18)
    dk.save(f, "f2_thumb_features_vs_views",
            "Thumbnail pixel features vs. views: uncontrolled correlation vs. "
            "[observational+controls] partial correlation (channel fixed effects + video age)",
            tables=["thumbnail_features", "videos", "video_stats"], script="global/F2-media/scripts/80_08_views.py",
            n=len(df), date_range="2026-05-25..2026-09-12", level="global", scope="",
            note="views = latest observed video_stats.views (a snapshot mid-accumulation, "
                 "not a final total). See findings.md for the causal-label discussion.")
    print("saved f2_thumb_features_vs_views.png")


if __name__ == "__main__":
    main()
