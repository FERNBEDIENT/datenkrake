"""View-delivery shape per channel: the drip-delivery screen the first pass missed.

Added after the audit was first committed, because the original screen for purchased
views only looked for views YouTube *removes*. Views the platform never invalidates leave
no decrement at all — their signature is the *shape* of the delivery instead:

  organic views decay hard after the first day; purchased or paid-promoted views arrive
  at a roughly constant rate, which shows up as a near-linear, non-decaying view curve.

Family C fitted exponential-vs-power-law decay and never tested for the linear case, and
Family E's outlier screen used robust-z *within channel*, which by construction cannot see
a channel whose whole catalogue is inflated. This script closes both gaps.

The measure is **persistence** = (mean view rate over days 2-7) / (mean view rate over
days 0-1). Organic content decays, so persistence well below 1 is normal; persistence at
or above 1 means the video was accruing views *faster* a week in than on launch day.

The format control is the whole point of the figure. Shorts are fed for weeks and
livestream VODs accumulate after the stream ends, so both legitimately look like drip
delivery. Restricting to long-form uploads is what separates a real signal from a format
artefact — and it is what retired two of the three channels this screen first flagged.

Outputs `figures/gl_delivery_shape.png` + `.svg` and
`global/delivery-shape/channel_delivery_shape.csv`.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/05_delivery_shape.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from matplotlib.gridspec import GridSpec
from matplotlib.lines import Line2D

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

SCRIPT = "scripts/05_delivery_shape.py"
WINDOW = "2026-05-25..2026-09-12"
OUT = dk.AUDIT / "global" / "delivery-shape"
OUT.mkdir(parents=True, exist_ok=True)

BLACKOUT = (pd.Timestamp("2026-08-07", tz="UTC"), pd.Timestamp("2026-08-15 14:00", tz="UTC"))
# Pre-stated windows and gates. Fixed before looking at the per-channel ranking.
EARLY = (0.0, 24.0)        # hours since publication
LATE = (48.0, 168.0)
MIN_EARLY, MIN_LATE = 6, 12   # samples required in each window
MIN_VIDEOS_CLAIM = 6          # per-channel gate for making a claim
MIN_VIDEOS_LIKE = 20          # per-channel gate for the like-rate axis


def build():
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    vs = vs.sort_values(["video_id", "observed_at"])
    vs = vs[~((vs["observed_at"] >= BLACKOUT[0]) & (vs["observed_at"] <= BLACKOUT[1]))]
    v = dk.load("videos")
    ch = dk.channel_map()

    # Only videos we watched from publication. For back-catalogue videos the early
    # window simply does not exist in our data.
    tracked = ch.set_index("id")["inserted_at"]
    born = v[v["published_at"].notna() &
             (v["published_at"] >= v["channel_id"].map(tracked))]

    s = vs[vs["video_id"].isin(set(born["id"]))].merge(
        born[["id", "channel_id", "published_at", "is_short", "was_livestream"]],
        left_on="video_id", right_on="id")
    s["age_h"] = (s["observed_at"] - s["published_at"]).dt.total_seconds() / 3600

    rows = []
    for vid, g in s.groupby("video_id", sort=False):
        a = g[(g["age_h"] >= EARLY[0]) & (g["age_h"] <= EARLY[1])]
        b = g[(g["age_h"] >= LATE[0]) & (g["age_h"] <= LATE[1])]
        if len(a) < MIN_EARLY or len(b) < MIN_LATE:
            continue
        span_a = a["age_h"].iloc[-1] - a["age_h"].iloc[0]
        span_b = b["age_h"].iloc[-1] - b["age_h"].iloc[0]
        if span_a <= 0 or span_b <= 0:
            continue
        ra = (a["views"].iloc[-1] - a["views"].iloc[0]) / span_a
        rb = (b["views"].iloc[-1] - b["views"].iloc[0]) / span_b
        if ra <= 1:            # a launch rate of <=1 view/h makes the ratio meaningless
            continue
        y = b["views"].to_numpy(dtype=float)
        x = b["age_h"].to_numpy(dtype=float)
        r2 = float(np.corrcoef(x, y)[0, 1] ** 2) if len(np.unique(y)) > 2 else np.nan
        rows.append({
            "video_id": vid, "channel_id": g["channel_id"].iloc[0],
            "is_short": bool(g["is_short"].iloc[0]),
            "was_live": bool(g["was_livestream"].iloc[0]),
            "persistence": rb / ra, "lin_r2": r2,
        })
    t = pd.DataFrame(rows).merge(
        ch[["id", "handle"]].rename(columns={"id": "channel_id"}), on="channel_id")
    t["format"] = np.where(t["is_short"], "Short",
                           np.where(t["was_live"], "livestream VOD", "long-form upload"))

    # Between-channel like rate on long-form videos -- deliberately NOT a within-channel
    # z-score, which is what made the original screen blind to uniform inflation.
    last = vs.groupby("video_id", as_index=False).agg(views=("views", "last"),
                                                      likes=("likes", "last"))
    lf = last.merge(v[["id", "channel_id", "is_short", "was_livestream"]],
                    left_on="video_id", right_on="id")
    lf = lf[(~lf["is_short"].fillna(False)) & (~lf["was_livestream"].fillna(False)) &
            (lf["views"] > 1000) & lf["likes"].notna()].copy()
    lf["like_rate"] = lf["likes"] / lf["views"]
    lf = lf.merge(ch[["id", "handle"]].rename(columns={"id": "channel_id"}),
                  on="channel_id")
    like = lf.groupby("handle", as_index=False).agg(
        n_like=("like_rate", "size"), like_rate=("like_rate", "median"))
    return t, like, float(lf["like_rate"].median())


def figure_pervideo(t, like, corpus_like, base):
    """One dot per video, so the per-channel medians can be checked against the spread.

    A median can be dragged by a handful of videos, so the honest version of the
    channel-level chart is the individual videos behind it. Long-form only, for the
    format reason in the module docstring.
    """
    lf = t[(t["format"] == "long-form upload") & np.isfinite(t["persistence"]) &
           (t["persistence"] > 0)].copy()
    order = (lf.groupby("handle")["persistence"].median().sort_values().index.tolist())
    pos = {h: i for i, h in enumerate(order)}
    lf["y"] = lf["handle"].map(pos)
    rng = np.random.default_rng(11)
    lf["yj"] = lf["y"] + rng.uniform(-0.30, 0.30, len(lf))
    ACC = "TippsTestsNews"
    isacc = lf["handle"] == ACC

    fig = dk.plt.figure(figsize=(13.5, 0.34 * len(order) + 6.0))
    gs = GridSpec(2, 1, figure=fig, height_ratios=[0.34 * len(order) + 0.4, 5.0],
                  hspace=0.20, top=0.935, bottom=0.045)
    ax1 = fig.add_subplot(gs[0])
    ax2 = fig.add_subplot(gs[1])

    # --- Panel 1: every long-form video as a dot, one row per channel ---
    ax1.axvline(base, color=dk.WARN, lw=1.3, ls="--", zorder=1)
    ax1.axvline(1.0, color=dk.INK3, lw=1.0, ls=":", zorder=1)
    ax1.scatter(lf["persistence"][~isacc], lf["yj"][~isacc], s=16, color=dk.NEUTRAL,
                alpha=0.75, edgecolor="none", zorder=2,
                label=f"one long-form video, all other channels (n={int((~isacc).sum())})")
    ax1.scatter(lf["persistence"][isacc], lf["yj"][isacc], s=30, color=dk.SERIES[1],
                alpha=0.95, edgecolor=dk.SURFACE, lw=0.5, zorder=3,
                label=f"{ACC} (n={int(isacc.sum())})")
    for h, i in pos.items():
        med = lf.loc[lf["handle"] == h, "persistence"].median()
        ax1.plot([med], [i], "|", ms=17, mew=2.2,
                 color=dk.SERIES[1] if h == ACC else dk.INK, zorder=4)
    ax1.set_yticks(range(len(order)),
                   [f"{h}  (n={int((lf['handle'] == h).sum())})" for h in order],
                   fontsize=7.4)
    for lb in ax1.get_yticklabels():
        if lb.get_text().startswith(ACC):
            lb.set_color(dk.SERIES[1])
    ax1.set_xscale("log")
    ax1.set_xticks([0.01, 0.03, 0.1, 0.153, 0.3, 1.0, 3.0, 10.0],
                   ["0.01", "0.03", "0.1", "0.15", "0.3", "1.0", "3.0", "10"])
    ax1.xaxis.set_minor_formatter(dk.matplotlib.ticker.NullFormatter())
    ax1.set_ylim(-0.8, len(order) - 0.2)
    ax1.set_xlabel("view-rate persistence per video — (views/h days 2–7) ÷ (views/h days 0–1), "
                   "log scale.  Tick = channel median.")
    ax1.set_title("Every long-form video as one dot. Dashed line = corpus median "
                  f"({base:.3f}); dotted line = 1.0, where a video stops decaying at all.")
    ax1.legend(loc="lower right", fontsize=7.6)

    # --- Panel 2: the two-axis signature, per video ---
    sub = lf[np.isfinite(lf["lin_r2"])]
    sacc = sub["handle"] == ACC
    ax2.axvline(base, color=dk.WARN, lw=1.1, ls="--")
    ax2.axvline(1.0, color=dk.INK3, lw=1.0, ls=":")
    ax2.axhline(0.995, color=dk.INK3, lw=1.0, ls=":")
    ax2.scatter(sub["persistence"][~sacc], sub["lin_r2"][~sacc], s=20,
                color=dk.NEUTRAL, alpha=0.7, edgecolor="none",
                label=f"all other channels (n={int((~sacc).sum())})")
    ax2.scatter(sub["persistence"][sacc], sub["lin_r2"][sacc], s=40,
                color=dk.SERIES[1], edgecolor=dk.SURFACE, lw=0.5,
                label=f"{ACC} (n={int(sacc.sum())})")
    ax2.set_xscale("log")
    ax2.set_xlim(sub["persistence"].min() * 0.8, max(sub["persistence"].max() * 1.3, 3))
    ax2.set_ylim(0.55, 1.008)
    ax2.set_xlabel("view-rate persistence (log) — right = views not decaying")
    ax2.set_ylabel("linearity R² of the days 2–7 view curve — up = constant delivery")
    ax2.set_title("The drip-delivery corner is upper-right: a view curve that is both "
                  "straight and not decaying")
    ax2.annotate("drip-delivery\ncorner", (0.985, 0.985), xycoords="axes fraction",
                 ha="right", va="top", color=dk.SERIES[1], fontsize=8.5)
    q = sub[(sub["persistence"] >= 1.0) & (sub["lin_r2"] >= 0.99)]
    vc = q["handle"].value_counts()
    who = ", ".join(f"{h} ({n})" for h, n in vc.items()) or "none"
    ax2.annotate(f"{len(q)} of {len(sub)} videos sit in this corner:\n{who}",
                 (0.985, 0.915), xycoords="axes fraction", ha="right", va="top",
                 color=dk.INK2, fontsize=7.8)
    # The separation this figure exists to show, stated numerically on the figure.
    acc_hi = int((sub.loc[sacc, "persistence"] >= 1.0).sum())
    oth_hi = int((sub.loc[~sacc, "persistence"] >= 1.0).sum())
    ax2.annotate(f"persistence ≥ 1.0:  {ACC} {acc_hi}/{int(sacc.sum())} "
                 f"({100 * acc_hi / max(int(sacc.sum()), 1):.0f}%)   vs   "
                 f"all others {oth_hi}/{int((~sacc).sum())} "
                 f"({100 * oth_hi / max(int((~sacc).sum()), 1):.1f}%)",
                 (0.985, 0.845), xycoords="axes fraction", ha="right", va="top",
                 color=dk.INK2, fontsize=7.8)
    ax2.legend(loc="lower left", fontsize=7.6)

    fig.suptitle("Delivery shape, per video — checking the channel medians against the "
                 "spread behind them", color=dk.INK, fontsize=11, x=0.006, ha="left")
    dk.save(fig, "gl_delivery_shape_pervideo",
            title="Per-video view-delivery shape: persistence and linearity, long-form only",
            tables=["video_stats", "videos", "channels"], script=SCRIPT,
            n=f"{len(lf)} long-form videos observed from publication",
            date_range=WINDOW, level="global", svg=True,
            note="long-form only; Shorts and livestream VODs excluded because both "
                 "legitimately show drip-like delivery. A flat curve is equally "
                 "consistent with paid YouTube promotion.")
    return lf


def main():
    t, like, corpus_like = build()
    longform = t[t["format"] == "long-form upload"]
    base = float(longform["persistence"].median())

    per_ch = (longform.groupby("handle", as_index=False)
              .agg(n=("persistence", "size"),
                   med=("persistence", "median"),
                   q1=("persistence", lambda s: s.quantile(0.25)),
                   q3=("persistence", lambda s: s.quantile(0.75)),
                   med_r2=("lin_r2", "median"))
              .merge(like, on="handle", how="left")
              .sort_values("med"))
    per_ch["meets_claim_gate"] = per_ch["n"] >= MIN_VIDEOS_CLAIM
    per_ch["corpus_longform_median_persistence"] = base
    per_ch["corpus_longform_median_like_rate"] = corpus_like
    per_ch.to_csv(OUT / "channel_delivery_shape.csv", index=False)

    # ------------------------------------------------------------------ figure
    fig = dk.plt.figure(figsize=(13.5, max(7.0, 0.26 * len(per_ch) + 4.2)))
    gs = GridSpec(2, 2, figure=fig, height_ratios=[len(per_ch) * 0.26 + 0.6, 3.6],
                  width_ratios=[1, 1], hspace=0.30, wspace=0.22)
    ax1 = fig.add_subplot(gs[0, :])
    ax2 = fig.add_subplot(gs[1, 0])
    ax3 = fig.add_subplot(gs[1, 1])

    # --- Panel 1: per-channel persistence, long-form only ---
    y = np.arange(len(per_ch))
    gate = per_ch["meets_claim_gate"].to_numpy()
    ax1.hlines(y[gate], per_ch["q1"][gate], per_ch["q3"][gate], color=dk.INK3, lw=1.3)
    ax1.hlines(y[~gate], per_ch["q1"][~gate], per_ch["q3"][~gate], color=dk.GRID, lw=1.1)
    ax1.plot(per_ch["med"][~gate], y[~gate], "o", ms=4.2, mfc="none",
             mec=dk.INK3, mew=1.0)
    above = gate & (per_ch["med"].to_numpy() >= 1.0)
    ax1.plot(per_ch["med"][gate & ~above], y[gate & ~above], "o", ms=5.4,
             color=dk.SERIES[0])
    if above.any():
        ax1.plot(per_ch["med"][above], y[above], "o", ms=7.2, color=dk.SERIES[1])
    ax1.axvline(base, color=dk.WARN, lw=1.3, ls="--")
    ax1.axvline(1.0, color=dk.INK3, lw=1.0, ls=":")
    ax1.annotate(f"corpus long-form median {base:.3f}", (base, len(per_ch) - 0.4),
                 xytext=(5, 0), textcoords="offset points", color=dk.WARN, fontsize=7.5,
                 va="top")
    ax1.annotate("persistence = 1.0 — no decay at all", (1.0, len(per_ch) - 0.4),
                 xytext=(5, 0), textcoords="offset points", color=dk.INK2, fontsize=7.5,
                 va="top")
    ax1.set_yticks(y, [f"{h}  (n={n})" for h, n in zip(per_ch["handle"], per_ch["n"])],
                   fontsize=7.2)
    ax1.set_xscale("log")
    # Label a few readable values rather than just the decade ticks.
    ax1.set_xticks([0.03, 0.1, 0.153, 0.3, 1.0, 3.0],
                   ["0.03", "0.1", "0.15", "0.3", "1.0", "3.0"], minor=False)
    ax1.xaxis.set_minor_formatter(dk.matplotlib.ticker.NullFormatter())
    ax1.set_xlabel("view-rate persistence — (mean views/h on days 2–7) ÷ (mean views/h on days 0–1), "
                   "log scale.  Lower = normal organic decay.")
    ax1.set_title("Per-channel view-delivery shape, LONG-FORM UPLOADS ONLY "
                  "(Shorts and livestream VODs excluded — see lower-left panel for why)")
    ax1.legend(handles=[
        Line2D([], [], marker="o", ls="", ms=7.2, color=dk.SERIES[1],
               label=f"median persistence ≥ 1.0 and n ≥ {MIN_VIDEOS_CLAIM} — views not decaying"),
        Line2D([], [], marker="o", ls="", ms=5.4, color=dk.SERIES[0],
               label=f"n ≥ {MIN_VIDEOS_CLAIM} videos (claim gate met)"),
        Line2D([], [], marker="o", ls="", ms=4.2, mfc="none", mec=dk.INK3,
               label=f"n < {MIN_VIDEOS_CLAIM} — shown for completeness, too few to claim anything"),
        Line2D([], [], ls="-", color=dk.INK3, lw=1.3, label="interquartile range"),
    ], loc="upper left", fontsize=7.4)

    # --- Panel 2: the format control ---
    order = ["Short", "long-form upload", "livestream VOD"]
    present = [f for f in order if (t["format"] == f).any()]
    for i, f in enumerate(present):
        vals = t.loc[t["format"] == f, "persistence"].to_numpy()
        vals = vals[np.isfinite(vals) & (vals > 0)]
        parts = ax2.violinplot([np.log10(vals)], positions=[i], widths=0.75,
                               showextrema=False)
        for b in parts["bodies"]:
            b.set_facecolor(dk.SERIES[2] if f == "long-form upload" else dk.NEUTRAL)
            b.set_alpha(0.55)
        med = np.median(vals)
        ax2.plot([i], [np.log10(med)], "o", color=dk.INK, ms=5)
        ax2.annotate(f"median {med:.3f}\nn={vals.size:,}", (i, np.log10(med)),
                     xytext=(9, 0), textcoords="offset points", color=dk.INK2,
                     fontsize=7.4, va="center")
    ax2.axhline(0.0, color=dk.INK3, lw=1.0, ls=":")
    ax2.set_xticks(range(len(present)), [f.replace(" ", "\n") for f in present],
                   fontsize=8)
    ax2.set_ylabel("log10 persistence")
    ax2.set_title("Why the format control decides it", fontsize=9.5)
    ax2.annotate("Shorts are fed for weeks and livestream VODs keep\n"
                 "accruing after the stream ends, so both legitimately\n"
                 "look like drip delivery. Two of the three channels this\n"
                 "screen first flagged were livestream artefacts.",
                 (0.02, 0.03), xycoords="axes fraction", color=dk.INK3, fontsize=7.2,
                 va="bottom")

    # --- Panel 3: the convergence — persistence x between-channel like rate ---
    p = per_ch[per_ch["meets_claim_gate"] & per_ch["n_like"].notna() &
               (per_ch["n_like"] >= MIN_VIDEOS_LIKE)]
    ax3.axvline(base, color=dk.WARN, lw=1.1, ls="--")
    ax3.axhline(corpus_like, color=dk.WARN, lw=1.1, ls="--")
    flag = p["med"] >= 1.0
    ax3.scatter(p["med"][~flag], p["like_rate"][~flag],
                s=18 + 1.6 * p["n"][~flag], color=dk.NEUTRAL, alpha=0.9,
                edgecolor=dk.SURFACE, lw=0.6, label="all other channels")
    if flag.any():
        ax3.scatter(p["med"][flag], p["like_rate"][flag],
                    s=28 + 1.6 * p["n"][flag], color=dk.SERIES[1],
                    edgecolor=dk.SURFACE, lw=0.6, label="persistence ≥ 1.0")
    # Direct-label the extremes on either axis rather than every point.
    lab = p[(p["med"] >= 0.30) | (p["like_rate"] <= 0.008) | (p["med"] <= 0.12)]
    for _, r in lab.iterrows():
        ax3.annotate(r["handle"], (r["med"], r["like_rate"]), xytext=(5, 4),
                     textcoords="offset points", fontsize=7.0, color=dk.INK2)
    ax3.set_xscale("log")
    ax3.set_yscale("log")
    ax3.set_xlabel("view-rate persistence (log)")
    ax3.set_ylabel("median like rate, long-form >1k views (log)")
    ax3.set_title("Delivery shape vs engagement — the lower-right corner is the\n"
                  "signature: views that keep arriving, without the likes", fontsize=9.5)
    ax3.legend(loc="upper right", fontsize=7.4)

    fig.suptitle("Purchased-view screen II: delivery shape. Views YouTube never "
                 "invalidates leave no decrement — only a flat view curve.",
                 color=dk.INK, fontsize=11, x=0.006, ha="left")
    dk.save(fig, "gl_delivery_shape",
            title="Per-channel view-delivery shape (drip-delivery screen) with format control",
            tables=["video_stats", "videos", "channels"], script=SCRIPT,
            n=f"{len(t)} videos observed from publication; {len(longform)} long-form",
            date_range=WINDOW, level="global", svg=True,
            note="persistence = (views/h days 2-7)/(views/h days 0-1); thresholds fixed "
                 "before ranking; a flat curve is equally consistent with paid YouTube "
                 "promotion, which this data cannot distinguish from purchased views")

    print(f"videos with dense day0-1 and day2-7 coverage: {len(t)} "
          f"({len(longform)} long-form) across {t['handle'].nunique()} channels")
    print(f"corpus long-form median persistence: {base:.3f}")
    print(f"corpus long-form median like rate:    {corpus_like:.4f}")
    print()
    print(per_ch[per_ch["meets_claim_gate"]]
          .sort_values("med", ascending=False)
          [["handle", "n", "med", "med_r2", "n_like", "like_rate"]]
          .to_string(index=False, float_format=lambda x: f"{x:,.3f}"))
    print()
    lfv = figure_pervideo(t, like, corpus_like, base)
    lfv[["video_id", "handle", "persistence", "lin_r2"]].to_csv(
        OUT / "video_delivery_shape.csv", index=False)
    print(f"wrote {OUT / 'channel_delivery_shape.csv'} and video_delivery_shape.csv ({len(lfv)} long-form videos)")


if __name__ == "__main__":
    main()
