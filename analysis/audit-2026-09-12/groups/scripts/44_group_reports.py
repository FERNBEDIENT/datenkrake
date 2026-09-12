"""Part 4 -- per-group reference reports (PLAN.md §5, brief Part 4).

Generates, for every group in every dimension (6 a-priori + grp_topic +
grp_cluster = 8 dimensions, ~37 groups total):
  * one dimension-level README with a small-multiples comparative figure
  * one per-group README: definition, members, compact stats with effect
    size + bootstrap CI vs. the corpus, minimum-N gate applied at n<3

Requires 40_topic_groups.py, 41_network.py and 42_cluster.py to have run
(reads their output CSVs; does not recompute anything from raw tables except
the metrics table itself, which is cheap).

Writes:
  groups/<dimension>/README.md
  groups/<dimension>/<group>/README.md
  figures/g4_dim_<dimension>.png   (one small-multiples figure per dimension)

Run: .venv-analysis/Scripts/python analysis/audit-2026-09-12/groups/scripts/44_group_reports.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import grouplib as gl  # noqa: E402
dk = gl.dk

SCRIPT = "analysis/audit-2026-09-12/groups/scripts/44_group_reports.py"
DATE_RANGE = "2026-05-25..2026-09-12"
MIN_N = 3

METRICS = [
    ("subscribers", "subscribers (latest)"),
    ("uploads_per_week", "uploads / week (in-window)"),
    ("shorts_share", "share of videos that are Shorts"),
    ("livestream_share", "share of videos that were livestreams"),
    ("median_duration_s", "median video duration (s)"),
    ("like_rate_median", "median like-rate (likes/views)"),
    ("median_views", "median tracked views/video"),
    ("sponsor_share_of_checked", "sponsor share (of ad-checked videos)"),
]


def build_metrics_table() -> pd.DataFrame:
    base = gl.channel_features_base()
    # base already carries the six a-priori grp_* columns (from 00_recon.py) --
    # drop them here so the per-dimension merge below can attach a clean,
    # single `dim`-named column for every dimension including grp_topic /
    # grp_cluster without _x/_y suffix collisions.
    base = base.drop(columns=[c for c in gl.a_priori_dims() if c in base.columns])
    cfv = pd.read_csv(gl.DATA_DIR / "cluster_feature_vector.csv")
    keep = ["channel_id", "title_len_median", "title_caps_ratio", "title_excl_share",
            "growth_slope", "mean_jaccard"]
    m = base.merge(cfv[keep], on="channel_id", how="left")
    return m


def cohend(x, y):
    x = np.asarray(x, dtype=float); x = x[np.isfinite(x)]
    y = np.asarray(y, dtype=float); y = y[np.isfinite(y)]
    if len(x) < 2 or len(y) < 2:
        return np.nan
    nx, ny = len(x), len(y)
    pooled_sd = np.sqrt(((nx - 1) * x.var(ddof=1) + (ny - 1) * y.var(ddof=1)) / (nx + ny - 2))
    if pooled_sd == 0:
        return np.nan
    return (x.mean() - y.mean()) / pooled_sd


def group_stats(m: pd.DataFrame, dim: str, group: str) -> pd.DataFrame:
    g = m[m[dim] == group]
    rest = m[m[dim] != group]
    rows = []
    for col, label in METRICS:
        gv = g[col].dropna().values
        mean, lo, hi = dk.boot_ci(gv, seed=gl.RNG_SEED) if len(gv) >= 3 else (
            (float(np.mean(gv)), np.nan, np.nan) if len(gv) else (np.nan, np.nan, np.nan))
        d = cohend(gv, rest[col].dropna().values)
        rows.append({"metric": label, "n": len(gv), "group_mean": mean,
                     "ci_lo": lo, "ci_hi": hi, "corpus_mean": rest[col].mean(),
                     "cohens_d": d})
    return pd.DataFrame(rows)


def small_multiples(m: pd.DataFrame, dim: str, groups: list[str]):
    metrics = METRICS[:6]
    fig, axes = dk.grid_fig(1, len(metrics), w=2.5, h=3.4)
    for ax, (col, label) in zip(axes, metrics):
        data = [m.loc[m[dim] == g, col].dropna().values for g in groups]
        n_per = [len(d) for d in data]
        bp = ax.boxplot(data, positions=range(len(groups)), widths=0.6,
                         patch_artist=True, showfliers=True,
                         medianprops=dict(color=dk.INK),
                         flierprops=dict(markersize=2, markeredgecolor=dk.INK3))
        for patch in bp["boxes"]:
            patch.set_facecolor(dk.SERIES[0]); patch.set_alpha(0.55)
            patch.set_edgecolor(dk.INK2)
        ax.set_xticks(range(len(groups)))
        short = [g.split("_", 1)[-1] if "_" in g else g for g in groups]
        ax.set_xticklabels(short, rotation=90, fontsize=6)
        ax.set_title(label, fontsize=7.3)
        top = ax.get_ylim()[1]
        for i, npt in enumerate(n_per):
            ax.text(i, top, f"n={npt}", fontsize=5, color=dk.INK3, ha="center", va="bottom")
        ax.set_ylim(top=top * 1.15)
    fig.suptitle(f"{dim}: group comparison across the corpus", color=dk.INK, fontsize=10,
                 x=0.02, ha="left")
    fig.tight_layout(rect=[0, 0.1, 1, 0.90])
    dk.save(fig, f"g4_dim_{dim}",
            title=f"Small multiples: {dim} groups compared on six corpus metrics",
            tables=["channel_features.csv (derived)"], script=SCRIPT, n="47 channels",
            date_range=DATE_RANGE, level="group", scope=dim)


DIM_DOC = {
    "grp_size": "Subscriber-count bracket (channel_stats.subscribers, latest sample). "
                "Cut points 3k/10k/30k/100k are round-number breakpoints spaced "
                "roughly log-uniformly across the corpus's subscriber range.",
    "grp_format": "Shorts vs. long-form mix (videos.is_short share). "
                  ">=50% Shorts = format_shorts_heavy, 15-49% = format_mixed, "
                  "<15% = format_longform (roughly 1-in-7 videos as the materiality floor).",
    "grp_cadence": "Upload cadence (uploads_per_week, in-window uploads only). "
                   "<0.5/wk = dormant, 0.5-2 = weekly, 2-6 = frequent, >6 = firehose.",
    "grp_livestream": "Share of videos that were livestreams (videos.was_livestream). "
                       ">=25% = stream_heavy, 5-24% = stream_some, <5% = stream_rare.",
    "grp_sponsor": "Share of ad-checked videos carrying a SponsorBlock/transcript-derived "
                   "sponsor segment. sponsor_unknown = channel has zero ad-checked videos; "
                   ">=50% = sponsor_heavy, 15-49% = sponsor_some, <15% = sponsor_light.",
    "grp_cohort": "**Confound, not a behaviour group.** The onboarding wave a channel "
                  "entered tracking in (8 waves, 4 of them single-channel). See "
                  "groups/data/cohort_confound.csv and the cohort-confound section of "
                  "groups/README.md before reading anything into a cohort difference.",
    "grp_topic": "Transcript-vocabulary topic cluster (TF-IDF centroid per channel, Ward "
                 "linkage, k=8 chosen by silhouette). Labelled by its top-3 TF-IDF terms. "
                 "Coverage: 12711/22410 videos (56.7%) across all 47 channels have a "
                 "transcript; see groups/README.md for the analysis_llm_video cross-check.",
    "grp_cluster": "Data-driven cluster from the standardised 16-feature vector (upload "
                   "rhythm, duration moments, engagement, title style, growth shape, "
                   "network overlap), Ward linkage, k=2 by silhouette. Bootstrap stability: "
                   "median ARI=0.66 over 200 resamples -- moderate, not strong. See "
                   "groups/data/cluster_stability_ari.csv.",
}


def write_dimension_readme(dim: str, groups: list[str], m: pd.DataFrame, sizes: dict):
    lines = [f"# {dim}\n", DIM_DOC.get(dim, ""), "",
             f"![{dim} comparison](../../figures/g4_dim_{dim}.png)\n",
             "| group | n channels | note |", "|---|---|---|"]
    for g in groups:
        n = sizes[g]
        note = "underpowered (n<3)" if n < MIN_N else ""
        lines.append(f"| [{g}](./{g.replace('/', '_')}/README.md) | {n} | {note} |")
    lines.append("")
    (gl.GROUPS_DIR / dim).mkdir(parents=True, exist_ok=True)
    (gl.GROUPS_DIR / dim / "README.md").write_text("\n".join(lines), encoding="utf-8")


def write_group_readme(dim: str, group: str, m: pd.DataFrame, members: pd.DataFrame):
    n = len(members)
    stats = group_stats(m, dim, group)
    d = gl.GROUPS_DIR / dim / group.replace("/", "_")
    d.mkdir(parents=True, exist_ok=True)
    lines = [f"# {dim} / {group}\n"]
    if n < MIN_N:
        lines.append(f"**UNDERPOWERED: n={n} channel(s) < minimum-N gate of {MIN_N}. "
                      "Stats below are descriptive only, not inferential.**\n")
    lines.append(f"Members ({n}): " + ", ".join(f"`{s}`" for s in sorted(members["slug"])) + "\n")
    lines.append("| metric | n | group mean | 95% CI | corpus mean (rest) | Cohen's d |")
    lines.append("|---|---|---|---|---|---|")
    for _, r in stats.iterrows():
        ci = f"[{r['ci_lo']:.3g}, {r['ci_hi']:.3g}]" if np.isfinite(r["ci_lo"]) else "n too small"
        d_str = f"{r['cohens_d']:.2f}" if np.isfinite(r["cohens_d"]) else "n/a"
        lines.append(f"| {r['metric']} | {r['n']} | {r['group_mean']:.3g} | {ci} | "
                     f"{r['corpus_mean']:.3g} | {d_str} |")
    lines.append("\nSee `../README.md` for the dimension-level small-multiples figure "
                 "(this group is one column in it).\n")
    (d / "README.md").write_text("\n".join(lines), encoding="utf-8")


def main():
    m = build_metrics_table()
    apriori = dk.groups()
    topic = pd.read_csv(gl.GROUPS_DIR / "channel_groups_topic.csv")
    cluster = pd.read_csv(gl.GROUPS_DIR / "channel_groups_cluster.csv")
    long = pd.concat([apriori, topic, cluster], ignore_index=True)

    dims = gl.a_priori_dims() + ["grp_topic", "grp_cluster"]
    total_group_dirs = 0
    for dim in dims:
        gmap = long[long["dimension"] == dim][["channel_id", "group"]].rename(columns={"group": dim})
        mm = m.merge(gmap, on="channel_id", how="left")
        groups = sorted(mm[dim].dropna().unique())
        sizes = mm.groupby(dim).size().to_dict()
        small_multiples(mm, dim, groups)
        write_dimension_readme(dim, groups, mm, sizes)
        for g in groups:
            members = mm[mm[dim] == g][["channel_id", "handle", "slug"]]
            write_group_readme(dim, g, mm, members)
            total_group_dirs += 1
        print(f"{dim}: {len(groups)} groups, sizes={sizes}")
    print(f"\nwrote {len(dims)} dimension READMEs + {total_group_dirs} group READMEs")


if __name__ == "__main__":
    main()
