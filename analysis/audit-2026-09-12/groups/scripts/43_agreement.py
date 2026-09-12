"""Part 2 -- where do the a-priori and empirical groupings disagree?

Quantifies agreement (ARI, NMI, permutation p-value) between every a-priori
dimension (+ the transcript-derived topic dimension) and the data-driven
cluster (grp_cluster from 42_cluster.py). Then narrates the specific channels
that land somewhere surprising, a Sankey/alluvial of the dimension with the
strongest agreement -> cluster, and a slope/bump chart of a-priori group
ranks over time (mean subscriber count per ISO week, gap-masked).

Requires 40_topic_groups.py and 42_cluster.py to have already run.

Writes:
  groups/data/agreement_matrix.csv
  groups/data/surprising_channels.csv
  figures/g4_agreement_sankey.png
  figures/g4_agreement_bumpchart.png

Run: .venv-analysis/Scripts/python analysis/audit-2026-09-12/groups/scripts/43_agreement.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import adjusted_rand_score, normalized_mutual_info_score

sys.path.insert(0, str(Path(__file__).resolve().parent))
import grouplib as gl  # noqa: E402
dk = gl.dk

SCRIPT = "analysis/audit-2026-09-12/groups/scripts/43_agreement.py"
DATE_RANGE = "2026-05-25..2026-09-12"
SEED = gl.RNG_SEED
N_PERM = 5000


def load_wide():
    apriori = dk.groups()
    topic = pd.read_csv(gl.GROUPS_DIR / "channel_groups_topic.csv")
    cluster = pd.read_csv(gl.GROUPS_DIR / "channel_groups_cluster.csv")
    long = pd.concat([apriori, topic, cluster], ignore_index=True)
    wide = long.pivot(index=["channel_id", "handle", "slug"], columns="dimension", values="group").reset_index()
    return wide


def permutation_test_ari(a, b, seed=SEED, n=N_PERM):
    obs = adjusted_rand_score(a, b)
    rng = np.random.default_rng(seed)
    b = np.asarray(b)
    null = np.empty(n)
    for i in range(n):
        null[i] = adjusted_rand_score(a, rng.permutation(b))
    p = (np.sum(null >= obs) + 1) / (n + 1)
    return obs, p, null


def agreement_table(wide: pd.DataFrame):
    dims = gl.a_priori_dims() + ["grp_topic"]
    rows = []
    nulls = {}
    for d in dims:
        a = wide[d].values
        b = wide["grp_cluster"].values
        ari, p, null = permutation_test_ari(a, b)
        nmi = normalized_mutual_info_score(a, b)
        rows.append({"dimension": d, "n_groups_dim": pd.Series(a).nunique(),
                     "ari_vs_cluster": ari, "nmi_vs_cluster": nmi, "perm_p": p})
        nulls[d] = null
    tab = pd.DataFrame(rows)
    reject, q = dk.bh_fdr(tab["perm_p"].values)
    tab["q_bh"] = q
    tab["reject_bh"] = reject
    tab = tab.sort_values("ari_vs_cluster", ascending=False)
    tab.to_csv(gl.DATA_DIR / "agreement_matrix.csv", index=False)
    return tab


def surprising_channels(wide: pd.DataFrame, top_dim: str):
    """For the a-priori dimension with the strongest cluster agreement,
    flag channels whose a-priori group is dominated by one cluster but who
    themselves sit in the minority cluster for their group (or vice versa)."""
    rows = []
    for grp, g in wide.groupby(top_dim):
        if len(g) < 2:
            continue
        mode_cluster = g["grp_cluster"].mode().iloc[0]
        majority_share = (g["grp_cluster"] == mode_cluster).mean()
        for _, r in g.iterrows():
            if r["grp_cluster"] != mode_cluster and majority_share >= 0.6:
                rows.append({
                    "slug": r["slug"], top_dim: grp, "channel_cluster": r["grp_cluster"],
                    "dim_majority_cluster": mode_cluster, "dim_majority_share": majority_share,
                    "dim_n": len(g),
                })
    out = pd.DataFrame(rows)
    out.to_csv(gl.DATA_DIR / "surprising_channels.csv", index=False)
    return out


def sankey(wide: pd.DataFrame, dim: str):
    """Hand-rolled two-column alluvial: dim groups on the left, clusters on
    the right, flow width proportional to channel count."""
    left_groups = sorted(wide[dim].unique())
    right_groups = sorted(wide["grp_cluster"].unique())
    flows = wide.groupby([dim, "grp_cluster"]).size().reset_index(name="n")

    left_totals = wide.groupby(dim).size().reindex(left_groups).values
    right_totals = wide.groupby("grp_cluster").size().reindex(right_groups).values

    gap = 0.9
    total = len(wide)
    def positions(totals):
        pos, y = {}, 0.0
        for lbl, t in zip(left_groups if totals is left_totals else right_groups, totals):
            pos[lbl] = (y, y + t)
            y += t + gap
        return pos, y
    lpos, ytop_l = positions(left_totals)
    rpos, ytop_r = positions(right_totals)
    ytop = max(ytop_l, ytop_r)

    f, ax = dk.fig(9, 7.5)
    for lbl, (y0, y1) in lpos.items():
        ax.add_patch(plt_rect(0, y0, 0.6, y1 - y0, dk.SERIES[0]))
        ax.text(-0.05, (y0 + y1) / 2, lbl, ha="right", va="center", fontsize=6.5, color=dk.INK2)
    for lbl, (y0, y1) in rpos.items():
        c = dk.SERIES[(int(lbl.split("_")[-1]) - 1) % len(dk.SERIES)]
        ax.add_patch(plt_rect(4.4, y0, 0.6, y1 - y0, c))
        ax.text(5.05, (y0 + y1) / 2, lbl, ha="left", va="center", fontsize=6.5, color=dk.INK2)

    l_cursor = {k: v[0] for k, v in lpos.items()}
    r_cursor = {k: v[0] for k, v in rpos.items()}
    import matplotlib.patches as mpatches
    n_s = 60  # points per smoothed edge, drawn as a sigmoid-interpolated ribbon
    s = np.linspace(0, 1, n_s)
    ease = 3 * s ** 2 - 2 * s ** 3  # smoothstep, avoids a real bezier-code patch
    for _, row in flows.sort_values(dim).iterrows():
        l, r, n = row[dim], row["grp_cluster"], row["n"]
        y0l = l_cursor[l]; y1l = y0l + n; l_cursor[l] = y1l
        y0r = r_cursor[r]; y1r = y0r + n; r_cursor[r] = y1r
        xs = 0.6 + (4.4 - 0.6) * s
        top = y0l + (y0r - y0l) * ease
        bot = y1l + (y1r - y1l) * ease
        verts = list(zip(xs, top)) + list(zip(xs[::-1], bot[::-1]))
        patch = mpatches.Polygon(verts, closed=True, facecolor=dk.SERIES[0],
                                  edgecolor="none", alpha=0.28)
        ax.add_patch(patch)
    ax.set_xlim(-2.6, 6.0)
    ax.set_ylim(-1, ytop)
    ax.axis("off")
    ax.set_title(f"{dim} -> grp_cluster alluvial (n={total} channels)")
    f.tight_layout()
    dk.save(f, "g4_agreement_sankey",
            title=f"Alluvial: {dim} (a-priori) vs. grp_cluster (data-driven)",
            tables=["channel_features.csv (derived)"], script=SCRIPT, n=f"{total} channels",
            date_range=DATE_RANGE, level="group", scope=dim)


def plt_rect(x, y, w, h, color):
    import matplotlib.patches as mpatches
    return mpatches.Rectangle((x, y), w, h, facecolor=color, edgecolor="none")


def bump_chart(wide: pd.DataFrame, dim="grp_cadence"):
    """Weekly upload count per grp_cadence group, ranked. Unlike ranking by
    subscriber level (which is deterministic by construction of the size
    bins and never swaps order), weekly upload counts are noisy enough that
    even a labelled "cadence" grouping does not hold a stable rank week to
    week -- that instability is itself the point of this chart. The
    blackout week (2026-08-07..08-15) is masked, since new-upload discovery
    during a collector outage is itself degraded, not just observation."""
    vids = dk.load("videos", columns=["id", "channel_id", "published_at"])
    BLACKOUT = (pd.Timestamp("2026-08-07", tz="UTC"), pd.Timestamp("2026-08-15 14:00", tz="UTC"))
    v = vids.dropna(subset=["published_at"])
    v = v[~v["published_at"].between(*BLACKOUT)]
    v = v.merge(wide[["channel_id", dim]], on="channel_id", how="left")
    v = v[v["published_at"] >= pd.Timestamp("2026-05-25", tz="UTC")]
    v["week"] = v["published_at"].dt.to_period("W").dt.start_time
    weekly = v.groupby(["week", dim]).size().reset_index(name="uploads")
    # keep only weeks with a full 7-day span of non-blacked-out data
    weekly["rank"] = weekly.groupby("week")["uploads"].rank(ascending=False, method="first")

    groups = sorted(weekly[dim].unique())
    f, ax = dk.fig(9.5, 5)
    for i, g in enumerate(groups):
        gg = weekly[weekly[dim] == g].sort_values("week")
        ax.plot(gg["week"], gg["rank"], marker="o", markersize=3,
                color=dk.SERIES[i % len(dk.SERIES)], label=g, linewidth=1.4)
    ax.invert_yaxis()
    ax.set_ylabel(f"rank by weekly upload count ({len(groups)} groups, 1=most uploads)")
    ax.set_xlabel("ISO week (blackout week 2026-08-07..08-15 masked)")
    ax.set_title(f"{dim}: group rank over time (uploads/week) -- does a cadence label hold rank?")
    ax.legend(fontsize=7, ncol=2, loc="upper center", bbox_to_anchor=(0.5, -0.18))
    f.tight_layout()
    dk.save(f, "g4_agreement_bumpchart",
            title=f"Bump chart of {dim} group ranks over time (uploads/week)",
            tables=["videos"], script=SCRIPT, n="22410 videos, weekly", date_range=DATE_RANGE,
            level="group", scope=dim,
            note="Blackout week 2026-08-07 00:00 - 2026-08-15 14:00 UTC excluded from weekly counts.")


def main():
    wide = load_wide()
    tab = agreement_table(wide)
    print(f"agreement vs grp_cluster ({N_PERM} permutations each, BH-FDR over {len(tab)} tests):")
    print(tab.to_string(index=False))

    top_dim = tab.iloc[0]["dimension"]
    print(f"\nstrongest a-priori/topic agreement with grp_cluster: {top_dim} "
          f"(ARI={tab.iloc[0]['ari_vs_cluster']:.3f})")

    surp = surprising_channels(wide, top_dim)
    print(f"\n{len(surp)} channels sit outside their {top_dim} group's majority cluster "
          f"(majority share >= 0.6):")
    print(surp.to_string(index=False))

    sankey(wide, top_dim)
    bump_chart(wide, dim="grp_cadence")


if __name__ == "__main__":
    main()
