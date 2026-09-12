"""Family F1 (text) -- Zipf and Heaps laws on video titles, per channel and group.

Prior art: `analysis/plots/db_07_title_zipf.png` is a single global rank-frequency
plot fit once over the pooled corpus. What is new here: the same fit repeated
per channel (n >= 30 canonical titles, the plan's correlation-fit gate) and per
a-priori group, with bootstrap CIs, so exponent *heterogeneity* across the 47
channels is visible instead of a single pooled number. Heaps' law (vocabulary
growth vs corpus size) was not fit anywhere in prior art at all.

Corpus: `video_titles` filtered to `is_canonical = True` -- one title per video,
the title as it stands today, not the edit history (task 4 handles history).
22,410 videos have a canonical title (video_titles is 23,413 rows over 22,410
videos, so 1,003 videos carry >=1 non-canonical row from edits/rotation).

Zipf: OLS of log(frequency) ~ log(rank) over the per-corpus word-frequency
table; exponent = -slope. Bootstrapped over videos (resample titles with
replacement, retokenize, refit), not over words, so the CI reflects
title-to-title sampling variability, not word-count inflation.

Heaps: cumulative distinct vocabulary V(n) vs cumulative token count n, titles
ordered by `published_at`. Fit V = K*n^beta by OLS on log(n)/log(V). These
points are cumulative and therefore strongly autocorrelated -- the OLS
standard error under-states true uncertainty. Said explicitly in the report,
no bootstrap CI is claimed for Heaps beta.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path
from collections import Counter

import numpy as np
import pandas as pd
from scipy import stats

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402
from f1_util import stable_seed  # noqa: E402

OUT = Path(__file__).resolve().parents[1]
FIGDIR = dk.FIGDIR
TOK_RE = re.compile(r"[a-zA-ZäöüßÄÖÜ0-9]+")
MIN_N_FIT = 30       # per-channel/group correlation-fit gate, PLAN.md §1
DATE_RANGE = "2026-05-25..2026-09-12"
SCRIPT = "global/F1-text/scripts/70_10_titles_zipf_heaps.py"


def tokenize(s):
    return TOK_RE.findall(s.lower())


def zipf_fit(token_lists, seed=0, n_boot=300):
    """OLS log(freq) ~ log(rank) over the pooled vocabulary of `token_lists`
    (one list of tokens per title). Returns (exponent, lo, hi, n_types, n_tokens)."""
    def _fit(idx):
        c = Counter()
        for i in idx:
            c.update(token_lists[i])
        if len(c) < 5:
            return np.nan
        freqs = np.array(sorted(c.values(), reverse=True), dtype=float)
        rank = np.arange(1, len(freqs) + 1, dtype=float)
        res = stats.linregress(np.log(rank), np.log(freqs))
        return -res.slope

    n = len(token_lists)
    point = _fit(range(n))
    if not np.isfinite(point):
        return dict(exponent=np.nan, lo=np.nan, hi=np.nan, n_types=0, n_tokens=0)
    rng = np.random.default_rng(seed)
    boots = np.empty(n_boot)
    for b in range(n_boot):
        idx = rng.integers(0, n, size=n)
        boots[b] = _fit(idx)
    lo, hi = np.nanpercentile(boots, [2.5, 97.5])
    all_tokens = [t for tl in token_lists for t in tl]
    return dict(exponent=float(point), lo=float(lo), hi=float(hi),
                n_types=len(set(all_tokens)), n_tokens=len(all_tokens))


def heaps_fit(token_lists):
    """Cumulative V(n) vs n over titles in the given order. Returns (beta, K, r2, n_points)."""
    seen = set()
    ns, vs = [], []
    n_tok = 0
    for tl in token_lists:
        n_tok += len(tl)
        seen.update(tl)
        if n_tok > 0:
            ns.append(n_tok)
            vs.append(len(seen))
    if len(ns) < 20 or ns[-1] < 50:
        return dict(beta=np.nan, K=np.nan, r2=np.nan, n_points=len(ns))
    ns_a, vs_a = np.array(ns, dtype=float), np.array(vs, dtype=float)
    keep = ns_a > 0
    logn, logv = np.log(ns_a[keep]), np.log(vs_a[keep])
    res = stats.linregress(logn, logv)
    return dict(beta=float(res.slope), K=float(np.exp(res.intercept)),
                r2=float(res.rvalue ** 2), n_points=int(keep.sum()))


def main():
    vt = dk.load("video_titles")
    vt = vt[vt["is_canonical"] == True].copy()  # noqa: E712
    vt = vt.drop_duplicates("video_id")
    vids = dk.load("videos", columns=["id", "channel_id", "published_at"])
    vids = vids.rename(columns={"id": "video_id"})
    vt = vt.merge(vids, on="video_id", how="left")
    ch = dk.channel_map()[["id", "handle", "slug"]].rename(columns={"id": "channel_id"})
    vt = vt.merge(ch, on="channel_id", how="left")
    vt["tokens"] = vt["title"].map(tokenize)
    vt = vt.sort_values("published_at")
    print(f"canonical titles usable n={len(vt)}")

    # ---- per-channel Zipf + Heaps ----------------------------------------
    rows = []
    for cid, g in vt.groupby("channel_id", sort=False):
        if len(g) < MIN_N_FIT:
            continue
        tl = g["tokens"].tolist()
        z = zipf_fit(tl, seed=stable_seed(cid), n_boot=200)
        h = heaps_fit(tl)
        rows.append(dict(channel_id=cid, handle=g["handle"].iloc[0],
                          slug=g["slug"].iloc[0], n_titles=len(g), **{
                              f"zipf_{k}": v for k, v in z.items()}, **{
                              f"heaps_{k}": v for k, v in h.items()}))
    chan_df = pd.DataFrame(rows).sort_values("zipf_exponent")
    chan_df.to_csv(OUT / "cache" / "zipf_heaps_per_channel.csv", index=False)
    n_below_gate = vt["channel_id"].nunique() - len(chan_df)
    print(f"channels fit={len(chan_df)} channels below n>={MIN_N_FIT} gate="
          f"{n_below_gate} (n too small)")

    # ---- per-group Zipf + Heaps -------------------------------------------
    gr = dk.groups()
    grows = []
    for (dim, grp), gg in gr.groupby(["dimension", "group"], sort=False):
        sub = vt[vt["channel_id"].isin(gg["channel_id"])]
        if len(sub) < MIN_N_FIT:
            continue
        tl = sub["tokens"].tolist()
        z = zipf_fit(tl, seed=stable_seed(dim, grp), n_boot=200)
        h = heaps_fit(tl)
        grows.append(dict(dimension=dim, group=grp, n_titles=len(sub),
                           n_channels=gg["channel_id"].nunique(),
                           **{f"zipf_{k}": v for k, v in z.items()},
                           **{f"heaps_{k}": v for k, v in h.items()}))
    group_df = pd.DataFrame(grows)
    group_df.to_csv(OUT / "cache" / "zipf_heaps_per_group.csv", index=False)
    print(f"groups fit={len(group_df)}")

    # ---- global (for reference against prior-art figure) ------------------
    z_global = zipf_fit(vt["tokens"].tolist(), seed=42, n_boot=300)
    h_global = heaps_fit(vt["tokens"].tolist())
    print(f"global zipf exponent={z_global['exponent']:.3f} "
          f"[{z_global['lo']:.3f},{z_global['hi']:.3f}] n_tokens={z_global['n_tokens']}")
    print(f"global heaps beta={h_global['beta']:.3f} r2={h_global['r2']:.3f}")

    # ================= FIGURE 1: dot-and-whisker, per-channel Zipf =========
    f, ax = dk.fig(8.6, 10.5)
    y = np.arange(len(chan_df))
    xerr_lo = np.clip(chan_df["zipf_exponent"] - chan_df["zipf_lo"], 0, None)
    xerr_hi = np.clip(chan_df["zipf_hi"] - chan_df["zipf_exponent"], 0, None)
    ax.errorbar(chan_df["zipf_exponent"], y, xerr=[xerr_lo, xerr_hi],
                fmt="o", color=dk.SERIES[0], ecolor=dk.GRID, elinewidth=1.2,
                markersize=4, capsize=2)
    ax.axvline(z_global["exponent"], color=dk.INK3, linestyle="--", linewidth=1,
               label=f"global={z_global['exponent']:.2f}")
    ax.set_yticks(y)
    ax.set_yticklabels(chan_df["handle"], fontsize=6.5)
    ax.set_xlabel("Zipf exponent (-slope of log freq ~ log rank), 95% bootstrap CI")
    ax.set_title("Title-word Zipf exponent per channel")
    ax.legend(loc="lower right")
    dk.save(f, "f1_zipf_exponent_per_channel", "Title-word Zipf exponent per channel",
            tables=["video_titles", "videos"], script=SCRIPT, n=len(chan_df),
            date_range=DATE_RANGE, level="channel",
            note="Bootstrap over titles (n=200), 95% percentile CI. Gate: "
                 f"n>={MIN_N_FIT} canonical titles/channel; {n_below_gate} channels below gate omitted. "
                 "Whiskers clipped at 0 where the point estimate falls just outside its own "
                 "percentile CI (resampling-with-replacement bias in the OLS rank-freq fit, "
                 "seen corpus-wide too: global point 1.127 vs boot CI [1.169,1.177]).")

    # ================= FIGURE 2: dot-and-whisker, per-group Zipf ===========
    group_df = group_df.sort_values(["dimension", "zipf_exponent"])
    f, ax = dk.fig(8.6, 6.5)
    y = np.arange(len(group_df))
    dims = group_df["dimension"].unique().tolist()
    dim_color = {d: dk.SERIES[i % len(dk.SERIES)] for i, d in enumerate(dims)}
    colors = group_df["dimension"].map(dim_color)
    xerr_lo = np.clip(group_df["zipf_exponent"] - group_df["zipf_lo"], 0, None)
    xerr_hi = np.clip(group_df["zipf_hi"] - group_df["zipf_exponent"], 0, None)
    ax.errorbar(group_df["zipf_exponent"], y, xerr=[xerr_lo, xerr_hi],
                fmt="none", ecolor=dk.GRID, elinewidth=1.2, capsize=2)
    ax.scatter(group_df["zipf_exponent"], y, c=colors, s=26, zorder=3)
    ax.axvline(z_global["exponent"], color=dk.INK3, linestyle="--", linewidth=1)
    ax.set_yticks(y)
    ax.set_yticklabels(group_df["dimension"] + ": " + group_df["group"].astype(str), fontsize=7)
    ax.set_xlabel("Zipf exponent, 95% bootstrap CI")
    ax.set_title("Title-word Zipf exponent per a-priori group")
    dk.save(f, "f1_zipf_exponent_per_group", "Title-word Zipf exponent per a-priori group",
            tables=["video_titles", "videos"], script=SCRIPT, n=len(group_df),
            date_range=DATE_RANGE, level="group",
            note="Groups pool titles across member channels; bootstrap over titles (n=200).")

    # ================= FIGURE 3: small multiples, rank-frequency loglog ====
    top6 = chan_df.nlargest(6, "n_titles")
    f, axes = dk.grid_fig(2, 3, w=2.9, h=2.6)
    for ax, (_, r) in zip(axes.ravel(), top6.iterrows()):
        tl = vt.loc[vt["channel_id"] == r["channel_id"], "tokens"].tolist()
        c = Counter(t for tks in tl for t in tks)
        freqs = np.array(sorted(c.values(), reverse=True), dtype=float)
        rank = np.arange(1, len(freqs) + 1)
        ax.loglog(rank, freqs, color=dk.SERIES[0], linewidth=1.2)
        ax.set_title(f"{r['handle']}  (a={r['zipf_exponent']:.2f})", fontsize=8)
        ax.set_xlabel("rank", fontsize=7)
        ax.set_ylabel("freq", fontsize=7)
    f.suptitle("Rank-frequency (log-log) -- 6 largest-corpus channels", color=dk.INK, fontsize=10)
    f.tight_layout(rect=[0, 0, 1, 0.95])
    dk.save(f, "f1_zipf_rankfreq_small_multiples", "Rank-frequency log-log, 6 largest channels",
            tables=["video_titles", "videos"], script=SCRIPT, n=int(top6["n_titles"].sum()),
            date_range=DATE_RANGE, level="channel",
            note="6 channels with the most canonical titles, by titles/channel, not by exponent.")

    # ================= FIGURE 4: Heaps' law, global + per-channel dots =====
    f, ax = dk.fig(7.5, 5.5)
    seen, ns, vs = set(), [], []
    n_tok = 0
    for tl in vt["tokens"]:
        n_tok += len(tl)
        seen.update(tl)
        ns.append(n_tok)
        vs.append(len(seen))
    ax.loglog(ns, vs, color=dk.SERIES[0], linewidth=1.6, label="global corpus (published order)")
    xs = np.array([ns[0], ns[-1]], dtype=float)
    ax.loglog(xs, h_global["K"] * xs ** h_global["beta"], color=dk.INK3, linestyle="--",
              linewidth=1, label=f"fit: V = {h_global['K']:.1f}*n^{h_global['beta']:.3f} "
                                  f"(R2={h_global['r2']:.3f})")
    ax.set_xlabel("cumulative title tokens n (published order)")
    ax.set_ylabel("cumulative distinct word types V(n)")
    ax.set_title("Heaps' law: title vocabulary growth, global corpus")
    ax.legend(loc="upper left", fontsize=7.5)
    dk.save(f, "f1_heaps_global", "Heaps' law on the global title corpus",
            tables=["video_titles", "videos"], script=SCRIPT, n=n_tok,
            date_range=DATE_RANGE, level="global",
            note="OLS on cumulative log(n)/log(V); points are autocorrelated by construction "
                 "(each point includes all previous tokens) so no CI is claimed for beta.")

    f, ax = dk.fig(8.6, 10.5)
    hb = chan_df.dropna(subset=["heaps_beta"]).sort_values("heaps_beta")
    y = np.arange(len(hb))
    ax.scatter(hb["heaps_beta"], y, color=dk.SERIES[2], s=22)
    ax.axvline(h_global["beta"], color=dk.INK3, linestyle="--", linewidth=1,
               label=f"global={h_global['beta']:.3f}")
    ax.set_yticks(y)
    ax.set_yticklabels(hb["handle"], fontsize=6.5)
    ax.set_xlabel("Heaps exponent beta (OLS point estimate, no CI -- see note)")
    ax.set_title("Heaps' law exponent per channel")
    ax.legend(loc="lower right")
    dk.save(f, "f1_heaps_beta_per_channel", "Heaps' law exponent per channel",
            tables=["video_titles", "videos"], script=SCRIPT, n=len(hb),
            date_range=DATE_RANGE, level="channel",
            note="Point estimates only: Heaps OLS points are cumulative/autocorrelated, "
                 "so a bootstrap CI here would understate uncertainty and is not shown.")

    print("wrote 5 figures, cache csvs zipf_heaps_per_channel.csv / _per_group.csv")


if __name__ == "__main__":
    main()
