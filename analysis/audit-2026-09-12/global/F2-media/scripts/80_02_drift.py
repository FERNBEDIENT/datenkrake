"""F2 task 2 -- thumbnail feature drift over publication time.

Spearman rank correlation of each pixel feature against `videos.published_at`,
computed global / per a-priori group / per channel (n>=30 videos, PLAN.md SS1 gate),
BH-FDR corrected across the whole battery. Also a ridgeline of one feature's
distribution across grp_format groups (the assigned exotic form for this family).

Reuses data/thumb_features_flat.parquet built by 80_01_unpack_features.py.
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
            "warmRatio", "textCoverage", "faces", "biggestFaceFrac"]
GROUP_DIMS = ["grp_size", "grp_format", "grp_cadence", "grp_livestream", "grp_sponsor", "grp_cohort"]
MIN_N_CHANNEL = 30


def build_frame():
    feat = pd.read_parquet(DATA / "thumb_features_flat.parquet")
    vids = dk.load("videos", columns=["id", "channel_id", "published_at"])
    df = feat.merge(vids, left_on="video_id", right_on="id", how="inner")
    df = df.drop(columns=["id"])
    df["pub_ord"] = df["published_at"].astype("int64")  # ns since epoch, monotone in date
    return df


def spearman_battery(df, ch_map, gr):
    rows = []
    # global
    for f in FEATURES:
        x = df["pub_ord"].to_numpy()
        y = df[f].to_numpy(dtype=float)
        m = np.isfinite(y)
        if m.sum() < 30:
            continue
        rho, p = stats.spearmanr(x[m], y[m])
        rows.append({"level": "global", "scope": "all", "feature": f, "n": int(m.sum()),
                      "rho": rho, "p": p})
    # per a-priori group
    for dim in GROUP_DIMS:
        mapping = gr[gr.dimension == dim].set_index("channel_id")["group"]
        gcol = df["channel_id"].map(mapping)
        for gval in mapping.unique():
            sub = df[gcol == gval]
            for f in FEATURES:
                x = sub["pub_ord"].to_numpy()
                y = sub[f].to_numpy(dtype=float)
                m = np.isfinite(y)
                if m.sum() < 30:
                    continue
                rho, p = stats.spearmanr(x[m], y[m])
                rows.append({"level": "group", "scope": f"{dim}={gval}", "feature": f,
                              "n": int(m.sum()), "rho": rho, "p": p})
    # per channel (n>=30 gate)
    counts = df.groupby("channel_id")["video_id"].count()
    ok_channels = counts[counts >= MIN_N_CHANNEL].index
    for cid in ok_channels:
        sub = df[df.channel_id == cid]
        handle = ch_map.set_index("id").loc[cid, "handle"] if cid in ch_map["id"].values else cid
        for f in FEATURES:
            x = sub["pub_ord"].to_numpy()
            y = sub[f].to_numpy(dtype=float)
            m = np.isfinite(y)
            if m.sum() < MIN_N_CHANNEL:
                continue
            rho, p = stats.spearmanr(x[m], y[m])
            rows.append({"level": "channel", "scope": handle, "feature": f,
                          "n": int(m.sum()), "rho": rho, "p": p})
    n_below_gate_channels = int((counts < MIN_N_CHANNEL).sum())
    return pd.DataFrame(rows), n_below_gate_channels


def ridgeline_busyness(df, gr):
    mapping = gr[gr.dimension == "grp_format"].set_index("channel_id")["group"]
    df = df.assign(grp_format=df["channel_id"].map(mapping)).dropna(subset=["grp_format", "busyness"])
    order = ["format_longform", "format_mixed", "format_shorts_heavy"]
    f, ax = dk.fig(8.5, 4.5)
    xs = np.linspace(0, 1, 300)
    from scipy.stats import gaussian_kde
    colors = dk.SERIES_ALLPAIRS
    for i, g in enumerate(order):
        vals = df.loc[df.grp_format == g, "busyness"].to_numpy(dtype=float)
        vals = vals[np.isfinite(vals)]
        if len(vals) < 30:
            continue
        kde = gaussian_kde(vals, bw_method=0.25)
        dens = kde(xs)
        dens = dens / dens.max()
        base = i * 1.15
        ax.fill_between(xs, base, base + dens, color=colors[i % len(colors)], alpha=0.75, lw=0)
        ax.plot(xs, base + dens, color=dk.PANEL, lw=0.6)
        ax.text(0.0, base + 0.08, f"{g}  (n={len(vals)}, median={np.median(vals):.3f})",
                fontsize=8, color=dk.INK2, va="bottom")
    ax.set_yticks([])
    ax.set_xlabel("busyness (mean luminance-gradient magnitude, 0-1 = flat..cluttered)")
    ax.set_title("Thumbnail busyness distribution by format group")
    ax.set_xlim(0, 1)
    return f


def main():
    df = build_frame()
    ch_map = dk.channel_map()
    gr = dk.groups()

    battery, n_below_gate = spearman_battery(df, ch_map, gr)
    rej, q = dk.bh_fdr(battery["p"].to_numpy())
    battery["q"] = q
    battery["reject_bh"] = rej
    battery.to_csv(DATA / "drift_spearman.csv", index=False)

    n_tests = len(battery)
    n_sig = int(rej.sum())
    print(f"drift battery: {n_tests} Spearman tests "
          f"({battery.level.eq('global').sum()} global, "
          f"{battery.level.eq('group').sum()} group, "
          f"{battery.level.eq('channel').sum()} channel); "
          f"{n_sig} survive BH-FDR q<0.05")
    print(f"channels below n>={MIN_N_CHANNEL} gate, excluded from per-channel drift: {n_below_gate}")

    # global summary printed for the report
    g = battery[battery.level == "global"].sort_values("rho", key=lambda s: s.abs(), ascending=False)
    print(g[["feature", "n", "rho", "p", "q", "reject_bh"]].to_string(index=False))

    fig = ridgeline_busyness(df, gr)
    dk.save(fig, "f2_ridgeline_busyness_format", "Thumbnail busyness by format group (ridgeline KDE)",
            tables=["thumbnail_features", "videos"], script="global/F2-media/scripts/80_02_drift.py",
            n=len(df), date_range="2026-05-25..2026-09-12", level="global", scope="grp_format")

    # convergence-over-time small multiples: rolling median per feature, by grp_format
    order = ["format_longform", "format_mixed", "format_shorts_heavy"]
    mapping = gr[gr.dimension == "grp_format"].set_index("channel_id")["group"]
    df2 = df.assign(grp_format=df["channel_id"].map(mapping)).dropna(subset=["grp_format"])
    plot_feats = ["brightness", "colorfulness", "busyness", "textCoverage"]
    f2, axes = dk.grid_fig(2, 2, w=4.2, h=3.0)
    for ax, feat in zip(axes.ravel(), plot_feats):
        for i, gval in enumerate(order):
            sub = df2[df2.grp_format == gval].sort_values("published_at")
            if len(sub) < 30:
                continue
            roll = sub.set_index("published_at")[feat].rolling("14D", min_periods=15).median()
            ax.plot(roll.index, roll.values, color=dk.SERIES_ALLPAIRS[i % 3], lw=1.4,
                    label=gval.replace("format_", "") if feat == plot_feats[0] else None)
        ax.set_title(feat, fontsize=9)
        ax.tick_params(axis="x", labelrotation=30)
    axes.ravel()[0].legend(fontsize=6.5, loc="upper left")
    f2.suptitle("14-day rolling median of thumbnail features, by format group", fontsize=10, color=dk.INK)
    f2.tight_layout(rect=[0, 0, 1, 0.95])
    dk.save(f2, "f2_drift_smallmultiples_format", "Thumbnail feature 14-day rolling medians by format group",
            tables=["thumbnail_features", "videos"], script="global/F2-media/scripts/80_02_drift.py",
            n=len(df2), date_range="2026-05-25..2026-09-12", level="group", scope="grp_format")

    print("saved: f2_ridgeline_busyness_format.png, f2_drift_smallmultiples_format.png")


if __name__ == "__main__":
    main()
