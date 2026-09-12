"""Family A -- forensic / digit-level tests (PLAN.md Sec 2, family A).

First/second/first-two-digit Benford, last-digit uniformity, round-number
clustering, and the subscriber-rounding magnitude sweep, at three levels
(global, a-priori group, channel n>=300).

CRITICAL CAVEAT, stated once here and repeated at every place a deviation is
shown: YouTube truncates public view counts and rounds subscriber counts to
about 3 significant figures. Both operations destroy digit-level conformity
by construction. A Benford or last-digit deviation in this script is much
more likely evidence of *display rounding* than of fraud, and every figure
and every table row says so.

Output:
  forensics/A-digits/tables/*.csv   full test battery (incl. n-too-small rows)
  figures/a_*.png                   via dk.save
  forensics/A-digits/README.md      report (written separately, not by this script)

Usage: .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/10_digits.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

SEED = 20260912
RNG = np.random.default_rng(SEED)

OUT = dk.AUDIT / "forensics" / "A-digits"
TAB = OUT / "tables"
TAB.mkdir(parents=True, exist_ok=True)

SCRIPT = "scripts/10_digits.py"
DATE_RANGE = "2026-05-25..2026-09-12"

ROUNDING_NOTE = (
    "CAVEAT: YouTube truncates public view counts and rounds subscriber counts to "
    "~3 significant figures. Digit-level tests are biased by this display rounding, "
    "not evidence of fraud."
)

# --------------------------------------------------------------- digit maths

def mantissa(x):
    """Values normalised into [1, 10). Input must already be positive."""
    x = np.asarray(x, dtype=float)
    exp = np.floor(np.log10(x))
    m = x / (10.0 ** exp)
    m = np.round(m, 9)  # kill fp noise before the boundary fixups below
    lo = m < 1
    m = np.where(lo, m * 10, m)
    hi = m >= 10
    m = np.where(hi, m / 10, m)
    return m


def first_digit(x):
    return np.clip(np.floor(mantissa(x)).astype(int), 1, 9)


def second_digit(x):
    m = mantissa(x)
    frac = m - np.floor(m)
    return np.clip(np.floor(frac * 10 + 1e-9).astype(int), 0, 9)


def first_two_digit(x):
    return np.clip(np.floor(mantissa(x) * 10 + 1e-9).astype(int), 10, 99)


def last_digit(x):
    xi = np.round(np.abs(np.asarray(x, dtype=float))).astype(np.int64)
    return xi % 10


DIGITS1 = np.arange(1, 10)
EXP1 = np.log10(1 + 1 / DIGITS1)

DIGITS2 = np.arange(0, 10)
EXP2 = np.array([sum(np.log10(1 + 1 / (10 * d1 + d2)) for d1 in range(1, 10))
                  for d2 in DIGITS2])

DIGITS12 = np.arange(10, 100)
EXP12 = np.log10(1 + 1 / DIGITS12)

DIGITS_LAST = np.arange(0, 10)
EXP_LAST = np.full(10, 0.1)

KIND_META = {
    "first":      dict(digitfn=first_digit,     cats=DIGITS1,  exp=EXP1),
    "second":     dict(digitfn=second_digit,    cats=DIGITS2,  exp=EXP2),
    "first_two":  dict(digitfn=first_two_digit, cats=DIGITS12, exp=EXP12),
    "last_digit": dict(digitfn=last_digit,       cats=DIGITS_LAST, exp=EXP_LAST),
}

# Nigrini (2012), table 7.1, as implemented in the `benford.analysis` R package
# (Cinelli, github.com/carloscinelli/benford.analysis,
#  R/internal.functions-new-code-2.R, MAD.conformity thresholds), cross-checked
# against Cerqueti & Lupi (2022) "Severe Testing of Benford's Law" (arXiv:2202.05237)
# which reproduces the first-digit (0.006/0.012/0.015) and first-two-digit
# (0.0012/0.0018/0.0022) boundaries verbatim from Nigrini (2012, p.160, table 7.1).
# There is no published Nigrini MAD band for a plain last-digit uniformity test
# (it is not one of Nigrini's three digit-position tests), so `last_digit` gets
# no conformity band -- only chi2/MAD are reported for it, unbanded.
MAD_BANDS = {
    "first":     dict(close=0.006,  acceptable=0.012, marginal=0.015),
    "second":    dict(close=0.008,  acceptable=0.010, marginal=0.011),
    "first_two": dict(close=0.0012, acceptable=0.0018, marginal=0.0022),
}


def mad_band(mad, kind):
    b = MAD_BANDS.get(kind)
    if b is None:
        return "n/a"
    if mad <= b["close"]:
        return "close"
    if mad <= b["acceptable"]:
        return "acceptable"
    if mad <= b["marginal"]:
        return "marginal"
    return "nonconformity"


N_MIN = 300  # PLAN.md Sec 1 gate, applied here to channel AND group cells alike


def run_test(values, kind):
    """One Benford/uniformity test. Returns None if n < N_MIN (caller decides
    whether that threshold applies -- global level always runs)."""
    values = np.asarray(values, dtype=float)
    values = values[np.isfinite(values) & (values > 0)]
    n = values.size
    meta = KIND_META[kind]
    d = meta["digitfn"](values)
    cats, exp = meta["cats"], meta["exp"]
    counts = np.array([(d == c).sum() for c in cats])
    if n == 0:
        return dict(n=0, mad=np.nan, chi2=np.nan, dof=len(cats) - 1, p=np.nan,
                     band="n/a", obs_p=np.full(len(cats), np.nan), exp_p=exp,
                     cats=cats, counts=counts)
    obs_p = counts / n
    mad = float(np.mean(np.abs(obs_p - exp)))
    chi2 = float(n * np.sum((obs_p - exp) ** 2 / exp))
    dof = len(cats) - 1
    p = float(1 - stats.chi2.cdf(chi2, dof))
    return dict(n=int(n), mad=mad, chi2=chi2, dof=dof, p=p, band=mad_band(mad, kind),
                obs_p=obs_p, exp_p=exp, cats=cats, counts=counts)


# ------------------------------------------------------------- data assembly

def build_quantities():
    """Per-quantity long tables of (channel_id, value), ready for Benford."""
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    vids = dk.load("videos", columns=["id", "channel_id", "duration_s"])
    last = (vs.sort_values("observed_at").groupby("video_id", as_index=False)
              .agg(views=("views", "last"), likes=("likes", "last")))
    last = last.merge(vids[["id", "channel_id"]], left_on="video_id", right_on="id",
                       how="left")

    views_df = last.loc[last["views"] > 0, ["channel_id", "views"]].rename(
        columns={"views": "value"})
    likes_df = last.loc[last["likes"].notna() & (last["likes"] > 0),
                          ["channel_id", "likes"]].rename(columns={"likes": "value"})

    dur_df = vids.loc[vids["duration_s"].notna() & (vids["duration_s"] > 0),
                        ["channel_id", "duration_s"]].rename(
        columns={"duration_s": "value"})

    com = dk.load("comments", columns=["video_id", "like_count"])
    com = com.merge(vids[["id", "channel_id"]], left_on="video_id", right_on="id",
                     how="left")
    com_df = com.loc[com["like_count"] > 0, ["channel_id", "like_count"]].rename(
        columns={"like_count": "value"})

    cs = dk.load("channel_stats", columns=["channel_id", "subscribers"])
    subs_df = (cs.dropna(subset=["subscribers"])
                 [["channel_id", "subscribers"]]
                 .drop_duplicates()
                 .rename(columns={"subscribers": "value"}))
    subs_df = subs_df[subs_df["value"] > 0]

    return {
        "views": views_df, "likes": likes_df, "duration_s": dur_df,
        "comment_likes": com_df, "subscribers": subs_df,
    }


# quantities that get the last-digit + round-number-clustering treatment
# (task Sec 4: "views, likes, subscribers, comment like counts" -- duration_s
# excluded there by the task's own wording, it's a physical/editorial quantity
# not a counter YouTube displays or rounds).
LAST_DIGIT_QUANTITIES = ["views", "likes", "subscribers", "comment_likes"]


def cells_for_level(level, ch, groups):
    """Yield (level, scope, channel_id_set) cells."""
    if level == "global":
        yield "global", "", set(ch["id"])
        return
    if level == "group":
        for dim, gdf in groups.groupby("dimension"):
            for gval, sub in gdf.groupby("group"):
                yield "group", f"{dim}={gval}", set(sub["channel_id"])
        return
    if level == "channel":
        for _, r in ch.iterrows():
            yield "channel", r["slug"], {r["id"]}
        return
    raise ValueError(level)


def run_battery(quantities, ch, groups):
    rows = []
    for qname, qdf in quantities.items():
        # duration_s has no last_digit test -- see LAST_DIGIT_QUANTITIES note above.
        kinds = list(KIND_META.keys()) if qname in LAST_DIGIT_QUANTITIES else \
            ["first", "second", "first_two"]
        for level in ("global", "group", "channel"):
            for lvl, scope, cids in cells_for_level(level, ch, groups):
                vals = qdf.loc[qdf["channel_id"].isin(cids), "value"].to_numpy()
                n_raw = int(np.isfinite(vals[vals > 0]).sum()) if vals.size else 0
                gate_applies = lvl != "global"
                for kind in kinds:
                    if gate_applies and n_raw < N_MIN:
                        rows.append(dict(quantity=qname, level=lvl, scope=scope,
                                          kind=kind, n=n_raw, mad=np.nan, chi2=np.nan,
                                          dof=np.nan, p=np.nan, band="n too small"))
                        continue
                    res = run_test(vals, kind)
                    rows.append(dict(quantity=qname, level=lvl, scope=scope, kind=kind,
                                      n=res["n"], mad=res["mad"], chi2=res["chi2"],
                                      dof=res["dof"], p=res["p"], band=res["band"]))
    return pd.DataFrame(rows)


# ---------------------------------------------------------- round-number test

def round_number_excess(values, m, n_min=N_MIN):
    values = np.asarray(values, dtype=float)
    values = values[np.isfinite(values) & (values >= m)]
    n = values.size
    if n < n_min:
        return None
    resid = np.round(values).astype(np.int64) % m
    counts = np.bincount(resid, minlength=m)
    obs0 = int(counts[0])
    p0 = obs0 / n
    expected = 1.0 / m
    baseline = (counts.sum() - counts[0]) / (m - 1) / n if m > 1 else np.nan
    bt = stats.binomtest(obs0, n, expected, alternative="greater")
    return dict(n=n, m=m, observed_frac=p0, expected_frac_uniform=expected,
                excess_vs_uniform=p0 / expected if expected else np.nan,
                neighbourhood_baseline_frac=baseline,
                excess_vs_neighbourhood=(p0 / baseline) if baseline else np.nan,
                p=bt.pvalue)


def run_round_number_battery(quantities):
    rows = []
    for qname in LAST_DIGIT_QUANTITIES:
        vals = quantities[qname]["value"].to_numpy()
        for m in (10, 100, 1000, 10000):
            r = round_number_excess(vals, m)
            if r is None:
                rows.append(dict(quantity=qname, m=m, n=np.nan, observed_frac=np.nan,
                                  expected_frac_uniform=np.nan, excess_vs_uniform=np.nan,
                                  neighbourhood_baseline_frac=np.nan,
                                  excess_vs_neighbourhood=np.nan, p=np.nan,
                                  band="n too small"))
                continue
            r["quantity"] = qname
            r["band"] = "ok"
            rows.append(r)
    return pd.DataFrame(rows)


def apply_combined_bh_fdr(battery, rn):
    """One BH-FDR pass (q=0.05) across the whole family-A test battery -- the
    digit-conformity tests and the round-number-clustering tests together --
    per AGENT_BRIEF.md's "BH-FDR across your family's whole test battery"."""
    b_ok = battery["band"] != "n too small"
    r_ok = rn["band"] != "n too small"
    all_p = np.concatenate([battery.loc[b_ok, "p"].to_numpy(),
                              rn.loc[r_ok, "p"].to_numpy()])
    rej, q = dk.bh_fdr(all_p)
    n_b = int(b_ok.sum())
    battery.loc[b_ok, "bh_q"] = q[:n_b]
    battery.loc[b_ok, "bh_reject_q05"] = rej[:n_b]
    rn.loc[r_ok, "bh_q"] = q[n_b:]
    rn.loc[r_ok, "bh_reject_q05"] = rej[n_b:]
    return battery, rn, all_p.size


# --------------------------------------------------------- subscriber digit distinctness

def subscriber_digit_distinctness(quantities):
    subs = quantities["subscribers"]
    v = subs["value"].to_numpy()
    edges = np.array([1, 100, 1000, 3000, 10_000, 30_000, 100_000, 500_000])
    labels = [f"{edges[i]:,.0f}-{edges[i+1]:,.0f}" for i in range(len(edges) - 1)]
    rows = []
    for i in range(len(edges) - 1):
        lo, hi = edges[i], edges[i + 1]
        seg = v[(v >= lo) & (v < hi)]
        n = seg.size
        row = dict(bin=labels[i], lo=lo, hi=hi, n=n,
                    mid=float(np.sqrt(lo * hi)))
        for m in (10, 100, 1000):
            if n == 0:
                row[f"frac_mult_{m}"] = np.nan
            else:
                row[f"frac_mult_{m}"] = float((np.round(seg).astype(np.int64) % m == 0).mean())
        rows.append(row)
    return pd.DataFrame(rows)


# ------------------------------------------------------------------- figures

def fig_mantissa_qq_pp(quantities):
    """Mandatory Q-Q (continuous mantissa vs Uniform(0,1)) and P-P (Benford
    cumulative-probability vs observed, first-digit) plots, small-multiples
    across all five quantities."""
    order = ["views", "likes", "duration_s", "comment_likes", "subscribers"]
    f, axes = dk.grid_fig(len(order), 2, w=3.4, h=2.5)
    total_n = 0
    for i, qname in enumerate(order):
        v = quantities[qname]["value"].to_numpy()
        v = v[np.isfinite(v) & (v > 0)]
        total_n += v.size
        axq, axp = axes[i, 0], axes[i, 1]

        # Q-Q: sorted frac(log10(x)) vs Uniform(0,1) theoretical quantiles.
        frac = np.log10(mantissa(v)) if v.size else np.array([])
        fs = np.sort(frac)
        n = fs.size
        theo = (np.arange(1, n + 1) - 0.5) / n if n else np.array([])
        axq.plot([0, 1], [0, 1], color=dk.INK3, lw=1, ls="--", zorder=1)
        axq.scatter(theo, fs, s=3, color=dk.SERIES[0], alpha=0.35, zorder=2,
                     linewidths=0)
        axq.set_xlim(0, 1); axq.set_ylim(0, 1)
        axq.set_title(f"{qname} -- Q-Q (n={n:,})", fontsize=8.5)
        if i == len(order) - 1:
            axq.set_xlabel("Uniform(0,1) quantile")
        axq.set_ylabel("frac(log10 x)")

        # P-P: theoretical vs observed cumulative first-digit probability.
        res = run_test(v, "first")
        cum_exp = np.cumsum(res["exp_p"])
        cum_obs = np.cumsum(res["obs_p"]) if np.isfinite(res["obs_p"]).all() else \
            np.full_like(cum_exp, np.nan)
        axp.plot([0, 1], [0, 1], color=dk.INK3, lw=1, ls="--", zorder=1)
        axp.plot(cum_exp, cum_obs, "o-", color=dk.SERIES[1], ms=4, lw=1.2, zorder=2)
        axp.set_xlim(0, 1); axp.set_ylim(0, 1)
        axp.set_title(f"{qname} -- P-P first digit (MAD={res['mad']:.4f}, {res['band']})",
                       fontsize=8.5)
        if i == len(order) - 1:
            axp.set_xlabel("Benford cumulative probability")
        axp.set_ylabel("observed cumulative")
    f.suptitle("Mantissa Q-Q (continuous) and first-digit P-P (Benford) -- global",
                fontsize=10, color=dk.INK, x=0.02, ha="left")
    f.tight_layout(rect=(0, 0.01, 1, 0.97))
    return dk.save(f, "a_mantissa_qqpp", "Mantissa Q-Q and first-digit P-P plots vs Benford, all quantities",
                    tables=["video_stats", "videos", "comments", "channel_stats"],
                    script=SCRIPT, n=total_n, date_range=DATE_RANGE, level="global",
                    note=ROUNDING_NOTE)


def fig_channel_first_digit_smallmult(quantities, ch):
    qdf = quantities["views"]
    counts_per_ch = qdf.groupby("channel_id").size()
    eligible = counts_per_ch[counts_per_ch >= N_MIN].index
    slugmap = ch.set_index("id")["slug"]
    eligible = [c for c in eligible if c in slugmap.index]
    eligible = sorted(eligible, key=lambda c: -counts_per_ch[c])
    ncols = 5
    nrows = int(np.ceil(len(eligible) / ncols))
    f, axes = dk.grid_fig(nrows, ncols, w=2.2, h=1.9)
    axes_flat = axes.reshape(-1)
    for i, cid in enumerate(eligible):
        ax = axes_flat[i]
        v = qdf.loc[qdf["channel_id"] == cid, "value"].to_numpy()
        res = run_test(v, "first")
        dev = res["obs_p"] - res["exp_p"]
        colors = [dk.SERIOUS if d > 0 else dk.SERIES[0] for d in dev]
        ax.bar(DIGITS1, dev, color=colors, width=0.8)
        ax.axhline(0, color=dk.INK3, lw=0.7)
        ax.set_title(f"{slugmap[cid]}\nn={res['n']:,} MAD={res['mad']:.3f}",
                      fontsize=6.3)
        ax.set_xticks(DIGITS1)
        ax.set_xticklabels(DIGITS1, fontsize=5.5)
        ax.tick_params(axis="y", labelsize=5.5)
        ax.set_ylim(-0.05, 0.05)
    for j in range(len(eligible), len(axes_flat)):
        axes_flat[j].axis("off")
    f.suptitle(f"Per-channel first-digit deviation (observed - Benford), views, "
                f"n>={N_MIN} gate ({len(eligible)}/{len(ch)} channels qualify)",
                fontsize=9.5, color=dk.INK, x=0.02, ha="left")
    f.tight_layout(rect=(0, 0.035, 1, 0.96))
    return dk.save(f, "a_channel_first_digit_smallmult",
                    "Per-channel first-digit deviation from Benford, views (n>=300 gate)",
                    tables=["video_stats", "videos"], script=SCRIPT,
                    n=f"{len(eligible)} channels", date_range=DATE_RANGE, level="channel",
                    note=ROUNDING_NOTE + " View counts are truncated by YouTube before "
                    "we ever observe them, which is the dominant driver of any digit "
                    "pattern visible here.")


def fig_channel_mad_forest(quantities, ch, n_boot=500):
    slugmap = ch.set_index("id")["slug"]
    panels = [("views", dk.SERIES[0]), ("likes", dk.SERIES[3])]
    f, axes = dk.fig(w=9.5, h=9.0, ncols=2, nrows=1)
    total_n = 0
    for ax, (qname, color) in zip(axes, panels):
        qdf = quantities[qname]
        counts_per_ch = qdf.groupby("channel_id").size()
        eligible = counts_per_ch[counts_per_ch >= N_MIN].index
        eligible = [c for c in eligible if c in slugmap.index]
        eligible = sorted(eligible, key=lambda c: slugmap[c])
        ys, mads, lo, hi, ns = [], [], [], [], []
        rng = np.random.default_rng(SEED)
        for cid in eligible:
            v = qdf.loc[qdf["channel_id"] == cid, "value"].to_numpy()
            v = v[np.isfinite(v) & (v > 0)]
            total_n += v.size
            res = run_test(v, "first")
            mads.append(res["mad"]); ns.append(res["n"])
            boot = np.empty(n_boot)
            for b in range(n_boot):
                samp = v[rng.integers(0, v.size, v.size)]
                boot[b] = run_test(samp, "first")["mad"]
            lo.append(np.percentile(boot, 2.5)); hi.append(np.percentile(boot, 97.5))
        ys = np.arange(len(eligible))
        for band, style in [("close", MAD_BANDS["first"]["close"]),
                              ("acceptable", MAD_BANDS["first"]["acceptable"]),
                              ("marginal", MAD_BANDS["first"]["marginal"])]:
            ax.axvline(style, color=dk.INK3, lw=0.8, ls=":", zorder=0)
        mads_a, lo_a, hi_a = np.array(mads), np.array(lo), np.array(hi)
        xerr = [np.clip(mads_a - lo_a, 0, None), np.clip(hi_a - mads_a, 0, None)]
        ax.errorbar(mads, ys, xerr=xerr,
                     fmt="o", ms=4, color=color, ecolor=color, elinewidth=1, capsize=2)
        ax.set_yticks(ys)
        ax.set_yticklabels([f"{slugmap[c]} (n={n:,})" for c, n in zip(eligible, ns)],
                             fontsize=6)
        ax.set_xlabel("MAD (first digit) vs Benford")
        ax.set_title(f"{qname} -- MAD per channel, 95% bootstrap CI ({n_boot} resamples)",
                      fontsize=9)
        ax.invert_yaxis()
    f.tight_layout(rect=(0, 0.02, 1, 1))
    return dk.save(f, "a_channel_mad_forest",
                    "Forest plot: per-channel first-digit MAD with bootstrap CI and "
                    "Nigrini conformity-band guides (close/acceptable/marginal)",
                    tables=["video_stats", "videos"], script=SCRIPT,
                    n=total_n, date_range=DATE_RANGE, level="channel",
                    note=ROUNDING_NOTE)


def fig_lastdigit_ecdf(quantities):
    order = LAST_DIGIT_QUANTITIES
    f, axes = dk.grid_fig(1, len(order), w=2.6, h=2.6)
    total_n = 0
    for i, qname in enumerate(order):
        ax = axes[i]
        v = quantities[qname]["value"].to_numpy()
        v = v[np.isfinite(v) & (v > 0)]
        total_n += v.size
        ld = last_digit(v)
        counts = np.array([(ld == d).sum() for d in range(10)])
        obs_p = counts / counts.sum()
        obs_cum = np.cumsum(obs_p)
        theo_cum = np.cumsum(np.full(10, 0.1))
        ax.step(range(10), theo_cum, where="post", color=dk.INK3, lw=1.2, ls="--",
                  label="uniform")
        ax.step(range(10), obs_cum, where="post", color=dk.SERIES[2], lw=1.8,
                  label="observed")
        res = run_test(v, "last_digit")
        ax.set_title(f"{qname}\nn={v.size:,} chi2={res['chi2']:.0f} p={res['p']:.1e}",
                      fontsize=7.5)
        ax.set_xlabel("last digit"); ax.set_xticks(range(10))
        if i == 0:
            ax.set_ylabel("cumulative fraction")
            ax.legend(fontsize=6.5, loc="lower right")
    f.suptitle("Last-digit step-ECDF vs discrete-uniform reference -- global",
                fontsize=9.5, color=dk.INK, x=0.02, ha="left")
    f.tight_layout(rect=(0, 0.06, 1, 0.92))
    return dk.save(f, "a_lastdigit_ecdf",
                    "Last-digit cumulative distribution vs uniform 0-9 reference",
                    tables=["video_stats", "channel_stats", "comments"], script=SCRIPT,
                    n=total_n, date_range=DATE_RANGE, level="global",
                    note=ROUNDING_NOTE + " Subscriber counts in particular are shown "
                    "to ~3 significant figures, so their last digit is almost always a "
                    "rounding artefact, not a raw count.")


def fig_round_number_clustering(rn_df):
    f, ax = dk.fig(w=9, h=5)
    order = LAST_DIGIT_QUANTITIES
    ms = [10, 100, 1000, 10000]
    width = 0.2
    x = np.arange(len(ms))
    for i, qname in enumerate(order):
        vals = []
        for m in ms:
            row = rn_df[(rn_df["quantity"] == qname) & (rn_df["m"] == m)]
            v = row["excess_vs_neighbourhood"].values
            vals.append(v[0] if len(v) and np.isfinite(v[0]) else np.nan)
        ax.bar(x + (i - 1.5) * width, vals, width=width, color=dk.SERIES[i],
                label=qname)
    ax.axhline(1.0, color=dk.INK3, lw=1, ls="--")
    ax.set_xticks(x); ax.set_xticklabels([f"multiple of {m:,}" for m in ms])
    ax.set_ylabel("excess ratio (observed / neighbourhood baseline)")
    ax.set_yscale("log")
    all_vals = rn_df["excess_vs_neighbourhood"].replace(0, np.nan).dropna()
    ax.set_ylim(0.5, float(all_vals.max()) * 2.2 if len(all_vals) else 10)
    ax.set_title("Round-number clustering: excess mass at exact multiples vs "
                  "neighbouring residues")
    ax.legend(fontsize=7.5, ncols=4, loc="upper left")
    f.tight_layout(rect=(0, 0.05, 1, 1))
    return dk.save(f, "a_round_number_clustering",
                    "Excess mass at round-number multiples (10/100/1000/10000) vs "
                    "neighbourhood baseline, by quantity",
                    tables=["video_stats", "channel_stats", "comments"], script=SCRIPT,
                    n=int(rn_df["n"].dropna().sum()), date_range=DATE_RANGE, level="global",
                    note=ROUNDING_NOTE + " Round-number excess here is expected largely "
                    "*because* of rounding/truncation, not despite it.")


def fig_subscriber_digit_distinctness(mag_df):
    f, ax = dk.fig(w=9, h=5.2)
    labels = mag_df["bin"].tolist()
    x = np.arange(len(labels))
    for m, color in zip((10, 100, 1000), dk.SERIES_ALLPAIRS):
        ax.plot(x, mag_df[f"frac_mult_{m}"], "o-", color=color, label=f"multiple of {m}")
    ax.set_xticks(x)
    ax.set_xticklabels([f"{l}\n(n={n})" for l, n in zip(labels, mag_df["n"])],
                         fontsize=7, rotation=20, ha="right")
    ax.set_ylabel("fraction of distinct subscriber values")
    ax.set_ylim(-0.02, 1.02)
    ax.set_title("Subscriber-count digit distinctness by magnitude -- the 3-sig-fig "
                  "rounding signature")
    ax.legend(fontsize=8)
    f.tight_layout()
    return dk.save(f, "a_subscriber_digit_distinctness",
                    "Fraction of distinct channel_stats.subscribers values that are "
                    "exact multiples of 10/100/1000, by magnitude bin",
                    tables=["channel_stats"], script=SCRIPT,
                    n=int(mag_df["n"].sum()), date_range=DATE_RANGE, level="global",
                    note="This is the direct test of the display-rounding hypothesis: "
                    "if YouTube shows subscribers to ~3 significant figures, the "
                    "multiple-of-1000 fraction should rise sharply once counts pass "
                    "~10,000 (and multiple-of-100 above ~1,000, multiple-of-10 "
                    "everywhere). A rise here is rounding, not fraud.")


def fig_mad_heatmap_groups(battery):
    g = battery[(battery["level"] == "group") & (battery["kind"] == "first")].copy()
    order_q = ["views", "likes", "duration_s", "comment_likes", "subscribers"]
    scopes = sorted(g["scope"].unique())
    mat = np.full((len(scopes), len(order_q)), np.nan)
    ann = np.empty((len(scopes), len(order_q)), dtype=object)
    for i, s in enumerate(scopes):
        for j, q in enumerate(order_q):
            row = g[(g["scope"] == s) & (g["quantity"] == q)]
            if len(row) and row["band"].iloc[0] != "n too small":
                mat[i, j] = row["mad"].iloc[0]
                ann[i, j] = f"{row['mad'].iloc[0]:.3f}"
            else:
                ann[i, j] = "n/a"
    f, ax = dk.fig(w=8.5, h=0.28 * len(scopes) + 1.5)
    im = ax.imshow(mat, cmap=dk.SEQ, aspect="auto")
    vmin, vmax = np.nanmin(mat), np.nanmax(mat)
    ax.set_xticks(range(len(order_q))); ax.set_xticklabels(order_q, rotation=20, ha="right")
    ax.set_yticks(range(len(scopes))); ax.set_yticklabels(scopes, fontsize=6.5)
    for i in range(len(scopes)):
        for j in range(len(order_q)):
            # SEQ ramps dark->light with value; text colour follows the actual
            # normalised cell shade (not a fixed data threshold) so it stays
            # legible against both ends of the colour ramp.
            if np.isnan(mat[i, j]):
                norm = 0.0
            else:
                norm = (mat[i, j] - vmin) / (vmax - vmin) if vmax > vmin else 0.0
            color = dk.INK if norm < 0.6 else dk.PANEL
            ax.text(j, i, ann[i, j], ha="center", va="center", fontsize=5.5, color=color)
    cbar = f.colorbar(im, ax=ax, shrink=0.6)
    cbar.set_label("MAD (first digit)", fontsize=8)
    ax.set_title("First-digit MAD by a-priori group x quantity (n>=300 gate; n/a = "
                  "below gate)", fontsize=9.5)
    f.tight_layout()
    return dk.save(f, "a_mad_heatmap_groups",
                    "First-digit MAD heatmap across all six a-priori group dimensions",
                    tables=["video_stats", "videos", "comments", "channel_stats"],
                    script=SCRIPT, n="varies per cell, see table", date_range=DATE_RANGE,
                    level="group", note=ROUNDING_NOTE)


# ------------------------------------------------------------------------ main

def main():
    ch = dk.channel_map()
    groups = dk.groups()
    quantities = build_quantities()
    for k, v in quantities.items():
        print(f"quantity {k}: {len(v):,} usable rows, {v['channel_id'].nunique()} channels")

    print("\nrunning digit battery (global/group/channel x quantity x kind)...")
    battery = run_battery(quantities, ch, groups)
    n_run = int((battery["band"] != "n too small").sum())
    n_gated = int((battery["band"] == "n too small").sum())
    print(f"battery: {len(battery)} cells attempted, {n_run} run, {n_gated} n-too-small")

    print("running round-number clustering battery...")
    rn = run_round_number_battery(quantities)

    # One BH-FDR pass across the whole family-A battery (digit tests + round-number
    # tests together), per AGENT_BRIEF.md -- not two separate corrections.
    battery, rn, total_tests = apply_combined_bh_fdr(battery, rn)
    battery.to_csv(TAB / "digit_battery.csv", index=False)
    rn.to_csv(TAB / "round_number_clustering.csv", index=False)
    print(f"\ntotal hypothesis tests entering the single combined BH-FDR pass: {total_tests}")

    print("computing subscriber digit-distinctness by magnitude...")
    mag = subscriber_digit_distinctness(quantities)
    mag.to_csv(TAB / "subscriber_digit_distinctness.csv", index=False)

    print("\nrendering figures...")
    fig_mantissa_qq_pp(quantities)
    fig_channel_first_digit_smallmult(quantities, ch)
    fig_channel_mad_forest(quantities, ch)
    fig_lastdigit_ecdf(quantities)
    fig_round_number_clustering(rn)
    fig_subscriber_digit_distinctness(mag)
    fig_mad_heatmap_groups(battery)
    print("done.")

    # Summary for the report.
    summ = battery[(battery["level"] == "global")][
        ["quantity", "kind", "n", "mad", "chi2", "p", "bh_q", "band"]]
    summ.to_csv(TAB / "global_summary.csv", index=False)
    print("\nglobal-level summary:")
    print(summ.to_string(index=False))


if __name__ == "__main__":
    main()
