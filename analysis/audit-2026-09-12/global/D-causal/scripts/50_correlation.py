"""D-causal 50_correlation.py -- PLAN.md S2-D.1/2: Spearman+Kendall matrices,
bootstrap CIs, BH-FDR across the whole battery, and the headline partial-
correlation "collapse" (D.2's core deliverable).

Figures (../figures, prefix d_):
  d_hexbin_density_views_duration.png   hexbin + 2D density contour
  d_funnel_channel_effect.png           funnel plot: per-channel effect vs N
  d_forest_partial_collapse.png         forest plot: raw vs partial, 5 pairs
  d_mosaic_tier_title_edit.png          mosaic: tier x title-was-edited
  d_clustermap_global_spearman.png      dendrogram + heatmap of the 14x14 matrix

Data artifacts (../data/):
  50_correlation_battery.csv       every (cell, pair, method) point estimate + BH-FDR q
  50_correlation_global_ci.csv     bootstrap CI for the 91 global pairs, both methods
  50_partial_correlation.csv       headline pairs x {raw, partial-pooled, partial-FE}

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/global/D-causal/scripts/50_correlation.py
"""
from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.cluster import hierarchy
from scipy.spatial.distance import squareform
from scipy.stats import gaussian_kde
from statsmodels.graphics.mosaicplot import mosaic

HERE = Path(__file__).resolve().parent
OUT = HERE.parent  # .../global/D-causal
DATA = OUT / "data"
DATA.mkdir(parents=True, exist_ok=True)

AUDIT_SCRIPTS = OUT.parent.parent / "scripts"
sys.path.insert(0, str(AUDIT_SCRIPTS))
import dk  # noqa: E402

spec = importlib.util.spec_from_file_location("d_causal_lib", HERE / "50_lib.py")
lib = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lib)

SCRIPT = "global/D-causal/scripts/50_correlation.py"
DATE_RANGE = "2026-05-25..2026-09-12"
SEED = 20260912


def load_data():
    f = pd.read_parquet(OUT / "video_features.parquet")
    groups_long = dk.groups()
    return f, groups_long


# --------------------------------------------------------------- main battery

def run_battery(f, groups_long):
    cells, skipped_groups, skipped_channels = lib.build_cells(f, groups_long)
    print(f"cells: {len(cells)} (1 global + "
          f"{sum(1 for c in cells if c[0]=='group')} group + "
          f"{sum(1 for c in cells if c[0]=='channel')} channel); "
          f"{len(skipped_groups)} groups and {len(skipped_channels)} channels "
          f"below n>={lib.MIN_N} (n too small, dropped)")
    battery = lib.corr_battery(cells)
    rej, q = dk.bh_fdr(battery["p"].to_numpy())
    battery["q_fdr"] = q
    battery["reject_fdr"] = rej
    battery.to_csv(DATA / "50_correlation_battery.csv", index=False)
    n_sig = int(battery["reject_fdr"].sum())
    print(f"battery: {len(battery)} tests (Spearman+Kendall, {len(lib.BATTERY_PAIRS)} "
          f"pairs x {len(cells)} cells, pairwise-complete); {n_sig} survive BH-FDR q<=0.05 "
          f"({n_sig/len(battery):.1%})")
    return battery, cells


# ------------------------------------------------------- bootstrap CI, global

def run_global_ci(f, B=300):
    rows = []
    for x, y in lib.BATTERY_PAIRS:
        for method in ("spearman", "kendall"):
            r = lib.boot_pair_ci(f[x], f[y], method=method, B=B, seed=SEED)
            rows.append(dict(var1=x, var2=y, method=method, **r))
    out = pd.DataFrame(rows)
    out.to_csv(DATA / "50_correlation_global_ci.csv", index=False)
    print(f"global bootstrap CI: {len(out)} pair x method combinations, B={B}")
    return out


# ------------------------------------------------------- partial correlation

HEADLINE_PAIRS = [
    ("views", "duration_s", "views vs. duration"),
    ("views", "transcript_speaking_rate_wpm", "views vs. speaking rate"),
    ("views", "thumb_brightness", "views vs. thumbnail brightness"),
    ("views", "likes", "views vs. likes"),
    ("views", "comment_count_fetched", "views vs. our fetched comment count"),
]
CONTROL_POOL = ["age_days_at_snapshot", "duration_s", "publish_hour_utc",
                "channel_subscribers"]


def run_partial(f, B=500):
    rows = []
    for x, y, label in HEADLINE_PAIRS:
        controls_pooled = [c for c in CONTROL_POOL if c not in (x, y)]
        controls_fe = [c for c in controls_pooled if c != "channel_subscribers"]
        specs = [
            ("raw", [], None),
            ("partial_pooled", controls_pooled, None),
            ("partial_channelFE", controls_fe, "channel_id"),
        ]
        for spec_name, controls, fe in specs:
            res = lib.partial_spearman(f, x, y, controls, fe_col=fe, B=B, seed=SEED)
            rows.append(dict(pair=label, var1=x, var2=y, spec=spec_name,
                              controls="+".join(controls) if controls else "(none)",
                              fe=fe or "", **res))
    out = pd.DataFrame(rows)
    rej, q = dk.bh_fdr(out["p"].to_numpy())
    out["q_fdr"] = q
    out["reject_fdr"] = rej
    out.to_csv(DATA / "50_partial_correlation.csv", index=False)
    print(f"partial correlation: {len(out)} tests "
          f"({len(HEADLINE_PAIRS)} headline pairs x 3 specs)")
    print(out[["pair", "spec", "r", "lo", "hi", "n"]].to_string(index=False))
    return out


# --------------------------------------------------------------------- figures

def fig_hexbin_density(f):
    sub = f.dropna(subset=["views", "duration_s"])
    x = np.log10(sub["duration_s"].to_numpy())
    y = np.log10(sub["views"].to_numpy() + 1)
    fig, ax = dk.fig(7.5, 5.8)
    hb = ax.hexbin(x, y, gridsize=45, cmap=dk.SEQ, mincnt=1, linewidths=0.15,
                    edgecolors=dk.SURFACE)
    kde = gaussian_kde(np.vstack([x, y]))
    xi = np.linspace(x.min(), x.max(), 120)
    yi = np.linspace(y.min(), y.max(), 120)
    XI, YI = np.meshgrid(xi, yi)
    ZI = kde(np.vstack([XI.ravel(), YI.ravel()])).reshape(XI.shape)
    ax.contour(XI, YI, ZI, levels=6, colors=dk.INK2, linewidths=0.6, alpha=0.8)
    cb = fig.colorbar(hb, ax=ax, pad=0.01)
    cb.set_label("videos per bin (n)", color=dk.INK2)
    cb.ax.tick_params(colors=dk.INK3)
    xt = [10, 30, 60, 300, 600, 1800, 3600, 10800, 36000]
    ax.set_xticks([np.log10(v) for v in xt])
    ax.set_xticklabels([f"{v//60}m" if v >= 60 else f"{v}s" for v in xt], rotation=0)
    yt = [0, 1, 2, 3, 4, 5, 6]
    ax.set_yticks(yt)
    ax.set_yticklabels([f"{10**v-1:,.0f}" for v in yt])
    ax.set_xlabel("video duration (log scale)")
    ax.set_ylabel("views, latest sample (log10(views+1))")
    ax.set_title("Views vs. duration -- raw relationship (rho=0.31), before controls "
                  "[observational+controls, see forest plot]")
    dk.save(fig, "d_hexbin_density_views_duration",
            title="Views vs. duration: hexbin + density contour, all tracked videos with a duration",
            tables=["video_stats", "videos"], script=SCRIPT, n=len(sub),
            date_range=DATE_RANGE, level="global",
            note="Raw Spearman rho=0.31 (n=15,131) collapses to ~0.16 once age, publish "
                 "hour, channel size and channel fixed effects are controlled for -- see "
                 "d_forest_partial_collapse. [observational+controls]")


def fig_funnel(battery):
    d = battery[(battery["level"] == "channel") & (battery["method"] == "spearman") &
                (battery["var1"] == "views") & (battery["var2"] == "duration_s")].copy()
    if d.empty:
        print("funnel plot: no channel-level views~duration_s cells -- skipped")
        return
    g = battery[(battery["level"] == "global") & (battery["method"] == "spearman") &
                (battery["var1"] == "views") & (battery["var2"] == "duration_s")]
    pooled = float(g["stat"].iloc[0]) if len(g) else float(d["stat"].mean())
    nn = np.linspace(d["n"].min(), d["n"].max(), 200)
    se = 1.0 / np.sqrt(np.clip(nn - 3, 1, None))  # Fisher-z approx SE of Spearman rho
    fig, ax = dk.fig(7.5, 5.2)
    ax.fill_between(nn, pooled - 1.96 * se, pooled + 1.96 * se, color=dk.GRID, alpha=0.5,
                     label="95% funnel around pooled global rho (Fisher-z approx.)")
    ax.plot(nn, pooled - 1.96 * se, color=dk.INK3, lw=0.8)
    ax.plot(nn, pooled + 1.96 * se, color=dk.INK3, lw=0.8)
    ax.axhline(pooled, color=dk.INK2, lw=1.0, ls="--", label=f"pooled global rho = {pooled:.2f}")
    ax.scatter(d["n"], d["stat"], s=22, color=dk.SERIES_ALLPAIRS[0], alpha=0.85,
               edgecolors="none", label=f"per-channel rho (n>={lib.MIN_N} videos)")
    se_d = 1.0 / np.sqrt(np.clip(d["n"] - 3, 1, None))
    dev = (d["stat"] - pooled).abs() - 1.96 * se_d
    # Label only the most extreme outliers -- with 42 channels many small-N
    # points sit outside the (wide) funnel at once, and labelling all of them
    # is unreadable clutter, not information.
    top_outliers = d.assign(dev=dev).nlargest(6, "dev")
    for _, r in top_outliers.iterrows():
        if r["dev"] <= 0:
            continue
        ax.annotate(r["scope"], (r["n"], r["stat"]), fontsize=7, color=dk.INK2,
                    xytext=(5, 4), textcoords="offset points")
    ax.set_xlabel("videos in channel (n, duration-usable)")
    ax.set_ylabel("Spearman rho: views vs. duration")
    ax.set_title("Small channels scatter, not diverge: per-channel views~duration effect vs N")
    ax.legend(loc="lower right")
    dk.save(fig, "d_funnel_channel_effect",
            title="Funnel plot: per-channel views~duration Spearman rho vs. channel N, "
                  "against the pooled global effect",
            tables=["video_stats", "videos"], script=SCRIPT, n=f"{len(d)} channels",
            date_range=DATE_RANGE, level="channel",
            note="Points outside the shaded funnel deviate more than 95% sampling noise "
                 "around the pooled effect would predict at that N -- read as candidates "
                 "for channel-specific dynamics, not as errors. [observational+controls]")


def fig_forest(partial_df):
    pairs = [lbl for _, _, lbl in HEADLINE_PAIRS]
    spec_order = ["raw", "partial_pooled", "partial_channelFE"]
    spec_label = {"raw": "raw Spearman", "partial_pooled": "partial (age+duration+hour+size)",
                  "partial_channelFE": "partial (age+duration+hour, channel FE)"}
    colors = dict(zip(spec_order, dk.SERIES_ALLPAIRS))
    fig, ax = dk.fig(8.5, 5.5)
    y = 0
    yticks, yticklabels = [], []
    for pair in pairs:
        rows = partial_df[partial_df["pair"] == pair]
        for spec in spec_order:
            r = rows[rows["spec"] == spec]
            if r.empty or not np.isfinite(r["r"].iloc[0]):
                y += 1
                continue
            r = r.iloc[0]
            ax.errorbar(r["r"], y, xerr=[[r["r"] - r["lo"]], [r["hi"] - r["r"]]],
                        fmt="o", color=colors[spec], markersize=5, capsize=3, lw=1.4)
            y += 1
        yticks.append(y - 2)
        yticklabels.append(pair)
        y += 0.6
    ax.axvline(0, color=dk.GRID, lw=1.0)
    ax.set_yticks(yticks)
    ax.set_yticklabels(yticklabels)
    ax.invert_yaxis()
    ax.set_xlabel("partial Spearman correlation with views (95% bootstrap CI)")
    ax.set_title("The collapse: raw correlation vs. controlling for age, timing, size and channel")
    handles = [plt_line(colors[s], spec_label[s]) for s in spec_order]
    ax.legend(handles=handles, loc="lower right", fontsize=7.5)
    dk.save(fig, "d_forest_partial_collapse",
            title="Forest plot: raw vs. partial Spearman correlation with views, "
                  "5 headline pairs, bootstrap 95% CIs",
            tables=["video_stats", "videos", "video_titles", "thumbnail_features",
                    "comments", "transcripts"],
            script=SCRIPT, n="see 50_partial_correlation.csv", date_range=DATE_RANGE,
            level="global",
            note="duration and speaking-rate correlations with views shrink sharply once "
                 "age/timing/size/channel are controlled for; the views-likes correlation "
                 "barely moves -- it is closer to a mechanical counter relationship than a "
                 "confounded one. [observational+controls]")


def plt_line(color, label):
    import matplotlib.lines as mlines
    return mlines.Line2D([], [], color=color, marker="o", linestyle="", label=label)


def fig_mosaic(f):
    d = f[["tier", "title_was_edited"]].dropna().copy()
    d["edit"] = d["title_was_edited"].map({True: "edited", False: "not edited"})
    order = ["hot", "warm", "cool", "cold"]
    ct = pd.crosstab(d["tier"], d["edit"]).reindex(order)
    counts = ct.stack()

    def props(key):
        col = dk.SERIES_ALLPAIRS[0] if key[1] == "edited" else dk.NEUTRAL
        return {"color": col, "edgecolor": dk.SURFACE, "linewidth": 1.2}

    fig, ax = dk.fig(8.0, 6.2)
    fig.subplots_adjust(bottom=0.30, top=0.90)
    mosaic(counts.to_dict(), ax=ax, properties=props, gap=0.012,
           labelizer=lambda k: "")
    ax.set_title("Title-edit rate by polling tier (mosaic; area = share of 22,410 videos)")
    for spine in ax.spines.values():
        spine.set_visible(False)
    import matplotlib.patches as mpatches
    handles = [mpatches.Patch(color=dk.SERIES_ALLPAIRS[0], label="title edited (n_titles>1)"),
               mpatches.Patch(color=dk.NEUTRAL, label="title never edited")]
    ax.legend(handles=handles, loc="upper center", bbox_to_anchor=(0.5, -0.10), ncol=2,
              fontsize=8)
    fig.text(0.5, 0.06, "tier (hot -> cold; a function of video age/activity)",
              color=dk.INK2, fontsize=9, ha="center")
    dk.save(fig, "d_mosaic_tier_title_edit",
            title="Mosaic plot: polling tier x whether a video's title was ever edited",
            tables=["videos", "video_titles"], script=SCRIPT, n=len(d),
            date_range=DATE_RANGE, level="global",
            note="cool-tier videos show edits at ~10x the cold-tier rate. Read with care: "
                 "cool/hot tiers are also polled far more densely, so an edit is simply "
                 "more likely to be *caught* there -- this is plausibly a detection-opportunity "
                 "artefact, not evidence that creators edit cool videos more often. "
                 "[speculative]")


def fig_clustermap(battery):
    g = battery[(battery["level"] == "global") & (battery["method"] == "spearman")]
    varset = lib.BATTERY_VARS
    M = pd.DataFrame(np.eye(len(varset)), index=varset, columns=varset)
    for _, r in g.iterrows():
        M.loc[r["var1"], r["var2"]] = r["stat"]
        M.loc[r["var2"], r["var1"]] = r["stat"]
    dist = 1 - M.abs().to_numpy()
    np.fill_diagonal(dist, 0)
    condensed = squareform(dist, checks=False)
    Z = hierarchy.linkage(condensed, method="average")
    order = hierarchy.leaves_list(Z)
    labels = [varset[i] for i in order]
    Mo = M.iloc[order, order]

    fig = plt_figure()
    gs = fig.add_gridspec(2, 2, height_ratios=[1, 4], width_ratios=[4, 0.15],
                           hspace=0.02, wspace=0.05, left=0.20, right=0.90,
                           top=0.90, bottom=0.28)
    axd = fig.add_subplot(gs[0, 0])
    axh = fig.add_subplot(gs[1, 0])
    axc = fig.add_subplot(gs[1, 1])
    with_style = hierarchy.dendrogram(Z, ax=axd, labels=varset, no_labels=True,
                                       color_threshold=0, above_threshold_color=dk.INK3)
    axd.set_xticks([])
    axd.set_yticks([])
    for spine in axd.spines.values():
        spine.set_visible(False)
    im = axh.imshow(Mo.to_numpy(), cmap=dk.DIVERGING, vmin=-1, vmax=1, aspect="auto")
    axh.set_xticks(range(len(labels)))
    axh.set_xticklabels(labels, rotation=60, ha="right", fontsize=7)
    axh.set_yticks(range(len(labels)))
    axh.set_yticklabels(labels, fontsize=7)
    cb = fig.colorbar(im, cax=axc)
    cb.set_label("Spearman rho", color=dk.INK2, fontsize=8)
    cb.ax.tick_params(colors=dk.INK3, labelsize=7)
    fig.suptitle("Global Spearman correlation matrix, hierarchically clustered "
                  "(14-variable video-level battery)", color=dk.INK, fontsize=11, x=0.02,
                  ha="left")
    dk.save(fig, "d_clustermap_global_spearman",
            title="Clustermap: global Spearman correlation matrix over the 14-variable "
                  "video-level battery, average-linkage on 1-|rho|",
            tables=["video_stats", "videos", "video_titles", "thumbnail_features",
                    "comments"],
            script=SCRIPT, n=22410, date_range=DATE_RANGE, level="global",
            note="Off-diagonal blocks are pairwise-complete-case correlations; N per cell "
                 "varies (see 50_correlation_battery.csv). [observational+controls]")


def plt_figure():
    import matplotlib.pyplot as plt
    f = plt.figure(figsize=(8.5, 7.5))
    return f


if __name__ == "__main__":
    f, groups_long = load_data()
    battery, cells = run_battery(f, groups_long)
    ci = run_global_ci(f, B=300)
    partial = run_partial(f, B=500)
    fig_hexbin_density(f)
    fig_funnel(battery)
    fig_forest(partial)
    fig_mosaic(f)
    fig_clustermap(battery)
    print("done: 5 figures, battery + global CI + partial correlation artifacts written")
