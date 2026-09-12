"""Corpus-wide overview: composition, inequality, and the archive-vs-observation gap.

This is the part of `global/` that no analysis family owns — the structural picture a
reader needs before any family report makes sense. Families C/D/F/G write into
`global/<family>/`; this writes `global/README.md` and the `gl_*` figures.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/02_global_overview.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
import squarify
from matplotlib.patches import Rectangle

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

SCRIPT = "scripts/02_global_overview.py"
WINDOW = "2026-05-25..2026-09-12"
OUT = dk.AUDIT / "global"
OUT.mkdir(parents=True, exist_ok=True)
BLACKOUT = (pd.Timestamp("2026-08-07 00:00", tz="UTC"),
            pd.Timestamp("2026-08-15 14:00", tz="UTC"))


def gini(x):
    x = np.sort(np.asarray(x, dtype=float))
    x = x[np.isfinite(x) & (x >= 0)]
    if x.size < 2 or x.sum() == 0:
        return float("nan")
    n = x.size
    return float((2 * np.arange(1, n + 1) - n - 1).dot(x) / (n * x.sum()))


def gini_ci(x, n_boot=2000, seed=7):
    x = np.asarray(x, dtype=float)
    x = x[np.isfinite(x) & (x >= 0)]
    if x.size < 10:
        return (gini(x), np.nan, np.nan)
    rng = np.random.default_rng(seed)
    idx = rng.integers(0, x.size, size=(n_boot, x.size))
    vals = np.array([gini(x[i]) for i in idx])
    lo, hi = np.nanpercentile(vals, [2.5, 97.5])
    return (gini(x), float(lo), float(hi))


def load():
    ch = dk.channel_map()
    feats = pd.read_csv(dk.AUDIT / "data-snapshot" / "channel_features.csv")
    vids = dk.load("videos")
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    last = (vs.sort_values(["video_id", "observed_at"])
              .groupby("video_id", as_index=False)
              .agg(views=("views", "last"), likes=("likes", "last"),
                   n_samples=("video_id", "size")))
    d = vids.merge(last, left_on="id", right_on="video_id", how="left")
    d = d.merge(ch[["id", "handle", "slug"]].rename(columns={"id": "channel_id"}),
                on="channel_id", how="left")
    grp = dk.groups()
    return ch, feats, vids, vs, d, grp


# --------------------------------------------------------------------- figures

def f_archive_vs_window(d):
    """The conceptual caveat, as one picture: 18 years of archive, 110 days observed."""
    pub = d["published_at"].dropna()
    m = (pub.dt.tz_convert("UTC").dt.tz_localize(None).dt.to_period("M")
            .value_counts().sort_index())
    idx = pd.period_range(m.index.min(), m.index.max(), freq="M")
    m = m.reindex(idx, fill_value=0)
    x = m.index.to_timestamp()
    obs_lo = pd.Timestamp("2026-05-25")
    f, ax = dk.fig(10, 3.8)
    pre = x < obs_lo
    ax.fill_between(x[pre], m.values[pre], step="mid", color=dk.NEUTRAL, alpha=0.9,
                    label=f"published before tracking ({int(m.values[pre].sum()):,} videos; "
                          f"growth never observed)")
    ax.fill_between(x[~pre], m.values[~pre], step="mid", color=dk.SERIES[0],
                    label=f"published while tracked ({int(m.values[~pre].sum()):,} videos)")
    ax.axvline(obs_lo, color=dk.WARN, lw=1.6, ls="--")
    ax.annotate("tracking starts 2026-05-25", (obs_lo, ax.get_ylim()[1] * 0.95),
                xytext=(-6, 0), textcoords="offset points", color=dk.WARN, fontsize=8,
                ha="right", va="top")
    ax.set_title("The archive is 18 years deep; the observation window is 110 days")
    ax.set_xlabel("publication month (videos.published_at)")
    ax.set_ylabel("videos published (count per month)")
    ax.legend(loc="upper left")
    dk.save(f, "gl_archive_vs_window",
            title="Corpus publication history vs the 110-day observation window",
            tables=["videos"], script=SCRIPT, n=len(pub), date_range="2008-01-02..2026-09-12",
            level="global", svg=True,
            note="only the blue region has observed view dynamics; the grey region is "
                 "back-catalogue discovered at channel onboarding")
    return int(m.values[pre].sum()), int(m.values[~pre].sum())


def f_treemap(feats):
    """Where the corpus actually lives: videos per channel."""
    s = feats.sort_values("videos", ascending=False)
    vals = s["videos"].to_numpy(dtype=float)
    labels = [f"{h}\n{int(v):,}" for h, v in zip(s["handle"], s["videos"])]
    # A sequential ramp on an ordered quantity, not 47 categorical hues.
    norm = (np.log10(vals) - np.log10(vals).min()) / np.ptp(np.log10(vals))
    cmap = dk.matplotlib.colormaps[dk.SEQ]
    colors = [cmap(0.25 + 0.7 * n) for n in norm]
    # Height chosen to match the axes aspect, so the treemap fills the panel instead
    # of leaving a dead band at the bottom.
    W, H = 100.0, 45.0
    f, ax = dk.fig(11, 5.4)
    rects = squarify.squarify(squarify.normalize_sizes(vals, W, H), 0, 0, W, H)
    for r, c, lab, nv in zip(rects, colors, labels, norm):
        ax.add_patch(Rectangle((r["x"], r["y"]), r["dx"] - 0.3, r["dy"] - 0.3,
                               facecolor=c, edgecolor=dk.SURFACE, lw=0.8))
        # A label only goes in if it actually fits: at fontsize 6.6 across 11 inches
        # of a 100-unit axis, one character is about 0.55 axis units wide.
        widest = max(len(s) for s in lab.split("\n"))
        if r["dx"] > 0.58 * widest + 1.2 and r["dy"] > 4.0:
            ax.text(r["x"] + r["dx"] / 2, r["y"] + r["dy"] / 2, lab, ha="center",
                    va="center", fontsize=6.6,
                    color="#0b0b0b" if nv > 0.62 else dk.INK)
    ax.set_xlim(0, W)
    ax.set_ylim(0, H)
    ax.set_axis_off()
    ax.set_title("Videos tracked per channel — area is the video count, shade is log(count)")
    dk.save(f, "gl_treemap_videos",
            title="Treemap: tracked videos per channel",
            tables=["videos", "channels"], script=SCRIPT, n=int(vals.sum()),
            date_range=WINDOW, level="global",
            note="cells smaller than the label threshold are unlabelled; see "
                 "data-snapshot/channel_features.csv for all 47")


def f_marimekko(feats):
    """Channel x format composition: column width = video count, height = format share."""
    s = feats.sort_values("videos", ascending=False).head(24).copy()
    s["long"] = s["videos"] - s["shorts"] - s["livestreams"]
    s["long"] = s["long"].clip(lower=0)
    parts = ["long", "shorts", "livestreams"]
    lab = ["long-form upload", "Short", "livestream archive"]
    w = s["videos"].to_numpy(dtype=float)
    w = w / w.sum()
    f, ax = dk.fig(11, 4.4)
    xs = np.r_[0, np.cumsum(w)]
    for i, (p, l) in enumerate(zip(parts, lab)):
        frac = (s[p].to_numpy(dtype=float) /
                s[parts].sum(axis=1).to_numpy(dtype=float).clip(min=1))
        base = (s[parts[:i]].sum(axis=1).to_numpy(dtype=float) /
                s[parts].sum(axis=1).to_numpy(dtype=float).clip(min=1)) if i else np.zeros(len(s))
        for j in range(len(s)):
            ax.add_patch(Rectangle((xs[j], base[j]), w[j] * 0.985, frac[j],
                                   facecolor=dk.SERIES[i], edgecolor=dk.SURFACE, lw=0.7,
                                   label=l if j == 0 else None))
    for j, h in enumerate(s["handle"]):
        ax.text(xs[j] + w[j] / 2, -0.02, h, rotation=90, ha="center", va="top",
                fontsize=6.2, color=dk.INK2)
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.set_xticks([])
    ax.set_ylabel("share of the channel's videos")
    ax.set_title("Marimekko: format mix of the 24 largest channels "
                 "(column width = share of all tracked videos)")
    ax.legend(loc="lower left", bbox_to_anchor=(0, 1.02), ncols=3)
    ax.grid(False)
    dk.save(f, "gl_marimekko_format",
            title="Marimekko: format mix (long-form / Shorts / livestream) by channel",
            tables=["videos"], script=SCRIPT, n=int(s["videos"].sum()),
            date_range=WINDOW, level="global",
            note="'long-form upload' is videos minus is_short minus was_livestream; a "
                 "video flagged both would be double-counted, clipped at 0")


def f_waffle(feats, d):
    """Waffle of the corpus by format and by tier -- composition at a glance."""
    f, (a1, a2) = dk.fig(10, 3.6, ncols=2)
    for ax, counts, title in (
        (a1, {"long-form upload": int(len(d) - d["is_short"].fillna(False).sum()
                                      - d["was_livestream"].fillna(False).sum()),
              "Short": int(d["is_short"].fillna(False).sum()),
              "livestream archive": int(d["was_livestream"].fillna(False).sum())},
         "by format"),
        (a2, dict(d["tier"].value_counts()), "by polling tier"),
    ):
        total = sum(counts.values())
        cells = 400
        cols, rows = 25, 16
        alloc, acc = [], 0.0
        for k, v in counts.items():
            n = int(round(v / total * cells))
            alloc.append((k, n))
            acc += n
        flat = []
        for i, (k, n) in enumerate(alloc):
            flat += [i] * n
        flat = (flat + [len(alloc) - 1] * cells)[:cells]
        for idx, ci in enumerate(flat):
            r, c = divmod(idx, cols)
            ax.add_patch(Rectangle((c, rows - 1 - r), 0.86, 0.86,
                                   facecolor=dk.SERIES[ci % len(dk.SERIES)]))
        ax.set_xlim(-0.4, cols)
        ax.set_ylim(-0.4, rows)
        ax.set_aspect("equal")
        ax.set_axis_off()
        ax.set_title(f"{title} (1 cell = {total / cells:.0f} videos)")
        handles = [dk.Patch if False else None]
        from matplotlib.patches import Patch
        ax.legend(handles=[Patch(facecolor=dk.SERIES[i % len(dk.SERIES)],
                                 label=f"{k} — {counts[k]:,} ({counts[k]/total:.0%})")
                           for i, k in enumerate(counts)],
                  loc="upper left", bbox_to_anchor=(0, -0.02), fontsize=7)
    f.suptitle(f"Corpus composition, n={len(d):,} videos", color=dk.INK, fontsize=10,
               x=0.01, ha="left")
    dk.save(f, "gl_waffle_composition",
            title="Waffle: corpus composition by format and by polling tier",
            tables=["videos"], script=SCRIPT, n=len(d), date_range=WINDOW, level="global")


def f_inequality(d, grp):
    """Lorenz + CCDF, global and split by the size groups."""
    v = d["views"].dropna()
    v = v[v > 0].to_numpy(dtype=float)
    g_all, lo, hi = gini_ci(v)

    f, (a1, a2) = dk.fig(10.5, 4.0, ncols=2)
    xs = np.sort(v)
    ccdf = 1 - np.arange(xs.size) / xs.size
    a1.loglog(xs, ccdf, color=dk.SERIES[0], lw=1.8, label="all channels pooled")
    # Hill tail-index over the top decile, for the power-law claim.
    k = max(int(0.1 * xs.size), 50)
    tail = xs[-k:]
    hill = 1.0 / np.mean(np.log(tail / tail[0])) if tail[0] > 0 else np.nan
    a1.set_xlabel("views (latest observed, log scale)")
    a1.set_ylabel("P(views > x)")
    a1.set_title(f"CCDF of views, log-log (Hill alpha over top decile = {hill:.2f})")
    a1.legend(loc="lower left")

    a2.plot([0, 1], [0, 1], color=dk.INK3, lw=1.0, ls="--", label="perfect equality")
    cum = np.cumsum(xs) / xs.sum()
    p = np.arange(1, xs.size + 1) / xs.size
    a2.plot(np.r_[0, p], np.r_[0, cum], color=dk.SERIES[1], lw=2.0,
            label=f"all videos (Gini {g_all:.3f}, 95% CI {lo:.3f}-{hi:.3f})")
    a2.fill_between(np.r_[0, p], np.r_[0, cum], np.r_[0, p], color=dk.SERIES[1], alpha=0.15)
    # The Pareto read-off.
    top10 = cum[int(0.9 * len(cum))]
    a2.annotate(f"top 10% of videos hold {1 - top10:.0%} of all views",
                (0.9, top10), xytext=(-8, 24), textcoords="offset points",
                color=dk.INK2, fontsize=8, ha="right",
                arrowprops=dict(arrowstyle="-", color=dk.INK3, lw=0.8))
    a2.set_xlabel("cumulative share of videos")
    a2.set_ylabel("cumulative share of views")
    a2.set_title("Lorenz curve of views")
    a2.legend(loc="upper left")
    f.suptitle(f"View concentration across the whole corpus, n={xs.size:,} videos "
               f"with >0 observed views", color=dk.INK, fontsize=10, x=0.01, ha="left")
    dk.save(f, "gl_inequality",
            title="Global view concentration: CCDF and Lorenz curve with bootstrap CI",
            tables=["video_stats", "videos"], script=SCRIPT, n=int(xs.size),
            date_range=WINDOW, level="global", svg=True,
            note="latest observed view count per video; 2,000-resample bootstrap CI on Gini")
    return g_all, lo, hi, hill, 1 - top10


def f_gini_forest(d, feats):
    """Per-channel Gini with bootstrap CIs -- a dot-and-whisker, gated at n>=30."""
    rows = []
    for _, r in feats.iterrows():
        v = d.loc[d["channel_id"] == r["channel_id"], "views"].dropna()
        v = v[v > 0].to_numpy(dtype=float)
        if v.size < 30:
            continue
        g, lo, hi = gini_ci(v, n_boot=800, seed=11)
        rows.append({"handle": r["handle"], "n": v.size, "gini": g, "lo": lo, "hi": hi,
                     "subs": r["subscribers"]})
    t = pd.DataFrame(rows).sort_values("gini")
    f, ax = dk.fig(8.5, 0.20 * len(t) + 1.6)
    y = np.arange(len(t))
    ax.hlines(y, t["lo"], t["hi"], color=dk.INK3, lw=1.2)
    ax.plot(t["gini"], y, "o", color=dk.SERIES[0], ms=4.5)
    ax.set_yticks(y, [f"{h}  (n={n})" for h, n in zip(t["handle"], t["n"])], fontsize=6.8)
    gall = gini(d["views"].dropna()[lambda s: s > 0].to_numpy(dtype=float))
    ax.axvline(gall, color=dk.WARN, lw=1.2, ls="--")
    ax.annotate(f"corpus-wide {gall:.3f}", (gall, len(t) - 0.5), xytext=(4, 0),
                textcoords="offset points", color=dk.WARN, fontsize=7.5, va="top")
    ax.set_xlabel("Gini coefficient of views within the channel (0 = equal, 1 = one video takes all)")
    ax.set_title(f"View inequality inside each channel, {len(t)} channels with n>=30 videos")
    dk.save(f, "gl_gini_forest",
            title="Dot-and-whisker: within-channel view Gini with 95% bootstrap CIs",
            tables=["video_stats", "videos"], script=SCRIPT, n=int(t["n"].sum()),
            date_range=WINDOW, level="global",
            note="800-resample bootstrap per channel; channels with <30 videos with >0 "
                 "views are gated out per PLAN.md section 1")
    return t


def f_ecdf_by_group(d, grp):
    """Step-ECDF of views, faceted by every a-priori dimension."""
    dims = ["grp_size", "grp_format", "grp_cadence", "grp_livestream", "grp_sponsor"]
    f, axes = dk.grid_fig(2, 3, w=3.5, h=2.7)
    axes = np.asarray(axes).ravel()
    for ax, dim in zip(axes, dims):
        gg = grp[grp["dimension"] == dim]
        members = dict(zip(gg["channel_id"], gg["group"]))
        dd = d.assign(g=d["channel_id"].map(members))
        order = sorted(dd["g"].dropna().unique())
        for i, name in enumerate(order):
            v = dd.loc[dd["g"] == name, "views"].dropna()
            v = np.sort(v[v > 0].to_numpy(dtype=float))
            if v.size < 30:
                continue
            ax.step(v, np.arange(1, v.size + 1) / v.size, where="post",
                    color=dk.SERIES[i % len(dk.SERIES)], lw=1.4,
                    label=f"{name.split('_', 1)[1]} (n={v.size:,})")
        ax.set_xscale("log")
        ax.set_title(dim.replace("grp_", ""), fontsize=9)
        ax.set_xlabel("views (log scale)")
        ax.set_ylabel("cumulative share")
        ax.legend(fontsize=6, loc="upper left")
    axes[-1].set_axis_off()
    axes[-1].text(0.0, 0.5,
                  "grp_cohort is omitted:\nit is the onboarding wave,\nnot a behaviour "
                  "group, and is\nconfounded with archive depth.\nSee groups/ for the "
                  "cohort analysis.",
                  transform=axes[-1].transAxes, color=dk.INK3, fontsize=8, va="center")
    f.suptitle("Step-ECDF of views by a-priori channel group", color=dk.INK, fontsize=10,
               x=0.01, ha="left")
    dk.save(f, "gl_ecdf_by_group",
            title="Step-ECDF of views, faceted by a-priori channel group",
            tables=["video_stats", "videos", "channels"], script=SCRIPT,
            n=int(d["views"].notna().sum()), date_range=WINDOW, level="global",
            note="groups with fewer than 30 videos with >0 views are not drawn")


def f_sampling_bias(d):
    """Sampling density vs video age -- the confounder, made explicit."""
    dd = d.dropna(subset=["published_at", "n_samples"]).copy()
    snap = pd.Timestamp("2026-09-12 13:44:47", tz="UTC")
    dd["age_d"] = (snap - dd["published_at"]).dt.total_seconds() / 86400
    dd = dd[dd["age_d"] > 0]
    f, (a1, a2) = dk.fig(10, 3.8, ncols=2)
    a1.hexbin(dd["age_d"], dd["n_samples"], xscale="log", yscale="log",
              gridsize=36, cmap=dk.SEQ, mincnt=1)
    a1.set_xlabel("video age at snapshot (days, log scale)")
    a1.set_ylabel("video_stats samples we hold (log scale)")
    a1.set_title("Sampling density falls with video age")
    order = ["hot", "warm", "cool", "cold"]
    present = [t for t in order if t in set(dd["tier"])]
    for i, t in enumerate(present):
        v = np.sort(dd.loc[dd["tier"] == t, "n_samples"].to_numpy(dtype=float))
        a2.step(v, np.arange(1, v.size + 1) / v.size, where="post",
                color=dk.SERIES[i], lw=1.6, label=f"{t} (n={v.size:,})")
    a2.set_xscale("log")
    a2.set_xlabel("video_stats samples per video (log scale)")
    a2.set_ylabel("cumulative share of videos")
    a2.set_title("Samples per video by polling tier")
    a2.legend(loc="upper left")
    f.suptitle("The tiering confounder: how densely a video was sampled depends on its age",
               color=dk.INK, fontsize=10, x=0.01, ha="left")
    dk.save(f, "gl_sampling_bias",
            title="Sampling density vs video age, and samples per video by tier",
            tables=["video_stats", "videos"], script=SCRIPT, n=len(dd),
            date_range=WINDOW, level="global", svg=True,
            note="tiers: hot <=48h -> 5 min, warm <=30d -> 1 h, cool <=180d -> 6 h, "
                 "cold -> 24 h (apps/worker/src/scheduler.ts)")


def f_corpus_pulse(vs):
    """Corpus-wide daily sample throughput, with the flagged gaps shaded."""
    daily = vs.groupby(vs["observed_at"].dt.floor("D")).size()
    full = pd.date_range(daily.index.min(), daily.index.max(), freq="D", tz="UTC")
    daily = daily.reindex(full, fill_value=0)
    gaps = pd.read_csv(dk.AUDIT / "data-snapshot" / "coverage_gaps.csv",
                       parse_dates=["start", "end"])
    f, ax = dk.fig(10.5, 3.4)
    for _, g in gaps.iterrows():
        ax.axvspan(g["start"], g["end"], color=dk.CRITICAL, alpha=0.16, lw=0)
    ax.fill_between(daily.index, daily.values, step="mid", color=dk.SERIES[0], alpha=0.95)
    ax.annotate("207-hour blackout\n2026-08-07 -> 08-15",
                xy=(BLACKOUT[0], daily.max() * 0.55),
                xytext=(-118, 18), textcoords="offset points", color=dk.CRITICAL,
                fontsize=8, ha="left",
                arrowprops=dict(arrowstyle="->", color=dk.CRITICAL, lw=1.0))
    ax.set_xlabel("date (UTC)")
    ax.set_ylabel("video_stats rows written (count per day)")
    ax.set_title("Collector pulse — daily sample throughput, flagged low-coverage runs shaded")
    dk.save(f, "gl_collector_pulse",
            title="Daily video_stats throughput with flagged coverage gaps shaded",
            tables=["video_stats"], script=SCRIPT, n=int(daily.sum()),
            date_range=WINDOW, level="global", svg=True,
            note="api_calls is empty, so throughput is the only available collector-health "
                 "proxy; shading is the 91 runs in data-snapshot/coverage_gaps.csv")
    return daily


def main():
    ch, feats, vids, vs, d, grp = load()
    n_pre, n_in = f_archive_vs_window(d)
    f_treemap(feats)
    f_marimekko(feats)
    f_waffle(feats, d)
    g_all, glo, ghi, hill, top10 = f_inequality(d, grp)
    gt = f_gini_forest(d, feats)
    f_ecdf_by_group(d, grp)
    f_sampling_bias(d)
    daily = f_corpus_pulse(vs)

    v = d["views"].dropna()
    v = v[v > 0]
    L = [
        "# Global — the corpus at a glance",
        "",
        f"Snapshot `data/csv-{dk.SNAPSHOT_DATE}/`, export timestamp (DB clock) "
        f"**`{dk.EXPORT_TS}`**. Produced by `{SCRIPT}`. Every figure is registered in "
        f"`../manifest.csv` with its source tables, N and date range.",
        "",
        "The analysis families write their own reports into `C-dynamics/`, `D-causal/`, "
        "`F1-text/`, `F2-media/` and `G-collector/`. This file is the structural "
        "picture they all rest on.",
        "",
        "## The one thing to understand first",
        "",
        f"![archive vs window](../figures/gl_archive_vs_window.png)",
        "",
        f"The corpus holds **{len(vids):,} videos** published between **2008-01-02** and "
        f"**2026-09-12**, but growth was only *observed* for the 110 days from "
        f"2026-05-25. **{n_pre:,} videos ({n_pre / (n_pre + n_in):.0%}) were published "
        f"before tracking began** and were discovered by the onboarding backfill; we hold "
        f"their current counters but never saw them grow. Only **{n_in:,} videos** have an "
        f"observed life from publication onward. Any sentence of the form \"videos in this "
        f"corpus grow like X\" is a statement about those {n_in:,}, not about the "
        f"{len(vids):,}.",
        "",
        "## Composition",
        "",
        "![treemap](../figures/gl_treemap_videos.png)",
        "",
        f"47 channels, but the video count spans {int(feats['videos'].min()):,} "
        f"(`smarthuette`) to {int(feats['videos'].max()):,} (`pixeledi`) — a factor of "
        f"{feats['videos'].max() / feats['videos'].min():.0f}. Subscribers span 99 to "
        f"{int(feats['subscribers'].max()):,}, a factor of "
        f"{feats['subscribers'].max() / feats['subscribers'].min():.0f}. **Any pooled "
        f"corpus statistic is dominated by a handful of channels**, which is why every "
        f"family in this audit reports per-channel and per-group breakdowns rather than a "
        f"single pooled number.",
        "",
        "![waffle](../figures/gl_waffle_composition.png)",
        "",
        "![marimekko](../figures/gl_marimekko_format.png)",
        "",
        "The format mix is not uniform: some channels are almost entirely Shorts "
        "(`pixeledi` 2,070 of 2,577; `smarthomefox9323` 674 of 929), others almost "
        "entirely long-form, and several small channels are flagged as 100% livestream "
        "archives. Shorts, long-form uploads and livestream archives have different view, "
        "like and comment dynamics, so a channel's headline numbers partly just report "
        "its format mix.",
        "",
        "## Inequality",
        "",
        "![inequality](../figures/gl_inequality.png)",
        "",
        f"Views are extremely unequal: Gini **{g_all:.3f}** (95% bootstrap CI "
        f"{glo:.3f}–{ghi:.3f}) over the {len(v):,} videos with a positive observed view "
        f"count, and the top 10% of videos hold **{top10:.0%}** of all views. The Hill "
        f"tail index over the top decile is **{hill:.2f}**, consistent with a heavy "
        f"power-law-ish tail. This part is not new — `apps/api/src/stats.ts` already "
        f"computes Gini/Lorenz/Pareto/Hill corpus-wide, and "
        f"`analysis/plots/db_01_view_tail.png` plots the tail. What is new here is the "
        f"bootstrap CI and the per-channel decomposition below.",
        "",
        "![gini forest](../figures/gl_gini_forest.png)",
        "",
        f"Inequality *inside* a channel varies a lot: the {len(gt)} channels with at least "
        f"30 videos run from Gini {gt['gini'].min():.3f} (`{gt.iloc[0]['handle']}`) to "
        f"{gt['gini'].max():.3f} (`{gt.iloc[-1]['handle']}`). A low within-channel Gini "
        f"means a channel whose videos all perform similarly; a high one means one or two "
        f"videos carry the channel. The bootstrap CIs matter here — for channels with 30–60 "
        f"videos the interval is wide enough that most pairwise differences are not "
        f"resolvable.",
        "",
        "![ecdf by group](../figures/gl_ecdf_by_group.png)",
        "",
        "## Two confounders that sit under everything else",
        "",
        "![sampling bias](../figures/gl_sampling_bias.png)",
        "",
        "**Sampling density is a function of video age**, by design: the scheduler polls "
        "hot (≤48 h) videos every 5 minutes and cold ones once a day. So a fresh video has "
        "orders of magnitude more samples than an old one. Any observation of the form "
        "\"older videos have smoother curves\" or \"we detect more changepoints in new "
        "videos\" is at least partly this. Every family that differences a series resamples "
        "to a common grid first.",
        "",
        "![collector pulse](../figures/gl_collector_pulse.png)",
        "",
        f"**The collector is not a uniform observer.** {int(daily.eq(0).sum())} days have "
        f"zero samples. 91 low-coverage runs cover 466 hours (17.7% of the window), "
        f"dominated by a 207-hour blackout from 2026-08-07 00:00 to 2026-08-15 14:00 UTC "
        f"during which 214 samples were written against a 1,567/hour baseline. That window "
        f"is masked out of every velocity, changepoint and decrement test in this audit. "
        f"Because `api_calls` is empty, throughput is the only collector-health signal "
        f"available — see `G-collector/` for the full reconstruction.",
        "",
        "## Kurzfassung",
        "",
        f"Die Datenbank enthält {len(vids):,} Videos von 47 deutschen Smart-Home- und "
        f"Technik-Kanälen. Wichtig zu wissen: das Archiv reicht bis 2008 zurück, "
        f"beobachtet haben wir aber nur 110 Tage — bei {n_pre / (n_pre + n_in):.0%} der "
        f"Videos kennen wir nur den aktuellen Zählerstand, nicht ihr Wachstum. Die "
        f"Aufrufe sind extrem ungleich verteilt: die obersten 10 Prozent der Videos "
        f"sammeln {top10:.0%} aller Aufrufe ein. Und der Sammler selbst hatte eine Lücke "
        f"von 207 Stunden im August 2026, die in allen Zeitreihen-Auswertungen "
        f"herausgerechnet wird.",
        "",
    ]
    (OUT / "README.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print("wrote global/README.md")
    print(f"gini={g_all:.3f} [{glo:.3f},{ghi:.3f}] hill={hill:.2f} top10={top10:.1%} "
          f"pre={n_pre} in={n_in} zero-days={int(daily.eq(0).sum())}")


if __name__ == "__main__":
    main()
