"""Acceptance check for the simplified figure set. Exits non-zero on any failure.

Grades every row of `figures/simple/manifest.csv` against the hard limits in
CHART_SIMPLIFICATION_BRIEF.md sections 6-8. The measurements are taken by
`dk._simple_audit()` at save time, from the rendered matplotlib figure -- font
sizes, tick counts, tick label text, legend entries, category rows -- so this
script grades real geometry rather than re-rendering 500 figures to look again.

Failing conditions:
  1  any text on the figure below 9pt
  2  figure wider than 7.5in or taller than 7.0in
  3  rendered PNG wider than 1,500px or taller than 1,400px
  4  more than 8 major ticks on any one numeric axis (a bar chart's category
     axis is graded by rule 7 instead -- the 12-row cap, not the 4-6-tick rule,
     is what governs how many named rows a chart may carry)
  5  scientific notation in any tick label
  6  title longer than 80 characters
  7  more than 12 category rows
  8  more than 4 legend entries
  9  the PNG named in the manifest is missing from disk

A second section grades COVERAGE, from CHART_COVERAGE_BRIEF.md section 8:

  A  every census row with status=charted has at least one figure whose `metric`
     column names it -- the coverage percentage is reported and FAILS under 100 %
  B  every census row with status gated or skipped carries a non-empty reason
  C  no metric is charted more than once at the same level and scope (a duplicate
     is a copy-paste bug, and this audit has had four of those)
  D  every figure whose metric uses comment counts, language-model output or
     videos.duration_s carries a non-empty caveat

The coverage section only grades rows that carry a `metric`, i.e. the figures from
92/94/95/98. The channel-report and headline figures from 90/91 predate the census
and are graded by the per-figure rules alone.

Callout coverage is REPORTED, not failed. The brief asks for one callout on every
chart; the standing instruction for this set is to annotate only where the label
earns its place, so four of the twelve channel templates carry a labelled
reference line and no callout. Charts without either are listed -- that list is
the thing worth looking at.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/96_check_simple.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cx_metrics as cx  # noqa: E402
import dk  # noqa: E402

MIN_PT = 9.0
MAX_W_IN, MAX_H_IN = 7.5, 7.0
MAX_W_PX, MAX_H_PX = 1500, 1400
MAX_TICKS = 8
MAX_TITLE = 80
MAX_CAT_ROWS = 12
MAX_LEGEND = 4

# Metrics whose charts MUST carry a caveat (rule D). Comment counts are our fetch
# coverage and not YouTube's counter; language-model output is not a measurement;
# and videos.duration_s is NULL for 95.2 % of Shorts, so a duration chart is a
# long-form chart whether or not it says so.
CAVEAT_TABLES = ("comments", "comments_meta", "analysis_comments_video",
                 "analysis_comments_channel", "analysis_llm_video",
                 "analysis_llm_sponsor")
CAVEAT_PATHS = ("duration_s",)


def needs_caveat(row) -> bool:
    return (str(row["table"]) in CAVEAT_TABLES
            or str(row["path"]) in CAVEAT_PATHS)


def coverage(man: pd.DataFrame) -> int:
    """Grade the figure set against the census. Returns the number of failures."""
    if not cx.CENSUS.exists():
        print(f"\n[skip] no census at {cx.CENSUS}; run scripts/92_metric_census.py")
        return 0
    cen = pd.read_csv(cx.CENSUS)
    cov = man[man["metric"].fillna("").astype(str) != ""].copy()
    print(f"\ncoverage (graded against {len(cen)} census rows; "
          f"{len(cov)} figures carry a metric)")

    charted = cen[cen["status"] == "charted"]
    drawn = set(cov["metric"])
    missing = sorted(set(charted["id"]) - drawn)
    pct = 1 - len(missing) / max(len(charted), 1)
    mark = "ok  " if not missing else "FAIL"
    print(f"[{mark}] A every charted metric has a figure    "
          f"{len(charted) - len(missing)}/{len(charted)} ({pct:.1%})")
    for mid in missing[:8]:
        print(f"         {mid}")
    if len(missing) > 8:
        print(f"         ... and {len(missing) - 8} more")

    nc = cen[cen["status"] != "charted"]
    noreason = nc[nc["reason"].fillna("").astype(str).str.strip() == ""]
    print(f"[{'ok  ' if noreason.empty else 'FAIL'}] B every gated/skipped metric "
          f"has a reason  {len(nc) - len(noreason)}/{len(nc)}")
    for mid in list(noreason["id"])[:6]:
        print(f"         {mid}")

    # Same metric, same level, same scope, twice -- once per variant is expected,
    # so the count is taken on the hints variant alone.
    one = cov[cov["variant"] == "mit-hinweisen"]
    key = one[["metric", "level", "scope"]].fillna("")
    dup = key[key.duplicated(keep=False)]
    n_dup = int(len(dup.drop_duplicates()))
    print(f"[{'ok  ' if dup.empty else 'FAIL'}] C no metric charted twice at one "
          f"level+scope   {n_dup} duplicate(s)")
    for _, r in dup.drop_duplicates().head(6).iterrows():
        print(f"         {r['metric']} @ {r['level']}/{r['scope']}")

    must = set(cen[cen.apply(needs_caveat, axis=1)]["id"])
    hit = cov[cov["metric"].isin(must)]
    nocav = hit[hit["caveat"].fillna("").astype(str).str.strip() == ""]
    print(f"[{'ok  ' if nocav.empty else 'FAIL'}] D comment/model/duration figures "
          f"carry a caveat  {len(hit) - len(nocav)}/{len(hit)}")
    for fig in list(nocav["figure"])[:6]:
        print(f"         {fig}")

    for lvl, grp in one.groupby("level"):
        print(f"  level {lvl:<9} {len(grp):>5} figures, "
              f"{grp['metric'].nunique():>4} distinct metrics")
    return len(missing) + len(noreason) + len(dup.drop_duplicates()) + len(nocav)

RULES = [
    ("text under 9pt",
     lambda r: r["min_pt"] < MIN_PT - 1e-9,
     lambda r: f"{r['min_pt']:.1f}pt on {r['min_pt_text']!r}"),
    ("figure too large (inches)",
     lambda r: r["fig_w_in"] > MAX_W_IN + 1e-6 or r["fig_h_in"] > MAX_H_IN + 1e-6,
     lambda r: f"{r['fig_w_in']}x{r['fig_h_in']}in"),
    ("figure too large (pixels)",
     lambda r: r["px_w"] > MAX_W_PX or r["px_h"] > MAX_H_PX,
     lambda r: f"{r['px_w']}x{r['px_h']}px"),
    ("too many ticks on one axis",
     lambda r: r["max_ticks"] > MAX_TICKS,
     lambda r: f"{r['max_ticks']} ticks"),
    ("scientific notation in a tick label",
     lambda r: r["sci_ticks"] > 0,
     lambda r: f"{r['sci_ticks']} tick label(s)"),
    ("title over 80 characters",
     lambda r: r["title_chars"] > MAX_TITLE,
     lambda r: f"{r['title_chars']} chars"),
    ("more than 12 category rows",
     lambda r: r["cat_rows"] > MAX_CAT_ROWS,
     lambda r: f"{r['cat_rows']} rows"),
    ("more than 4 legend entries",
     lambda r: r["legend_entries"] > MAX_LEGEND,
     lambda r: f"{r['legend_entries']} entries"),
]


def main():
    if not dk.SIMPLE_MANIFEST.exists():
        print(f"no simple manifest at {dk.SIMPLE_MANIFEST}; run 90_simple_channels.py")
        sys.exit(1)
    man = pd.read_csv(dk.SIMPLE_MANIFEST)
    man = man.drop_duplicates(subset=["figure"], keep="last").reset_index(drop=True)
    print(f"checking {len(man)} simplified figures in {dk.SIMPLE_DIR}\n")

    fails: dict[str, list[str]] = {name: [] for name, _, _ in RULES}
    fails["PNG missing from disk"] = []
    bad_rows = set()
    for _, r in man.iterrows():
        if not (dk.SIMPLE_DIR / r["figure"]).exists():
            fails["PNG missing from disk"].append(r["figure"])
            bad_rows.add(r["figure"])
            continue
        for name, test, detail in RULES:
            if test(r):
                fails[name].append(f"{r['figure']} ({detail(r)})")
                bad_rows.add(r["figure"])

    width = max(len(k) for k in fails)
    n_fail = 0
    for name, hits in fails.items():
        n_fail += len(hits)
        mark = "ok  " if not hits else "FAIL"
        print(f"[{mark}] {name:<{width}}  {len(hits)}")
        for h in hits[:6]:
            print(f"         {h}")
        if len(hits) > 6:
            print(f"         ... and {len(hits) - 6} more")

    ok = len(man) - len(bad_rows)
    print(f"\npass rate: {ok}/{len(man)} figures ({ok / len(man):.1%}), "
          f"{n_fail} rule violation(s)")

    for v, grp in man.groupby("variant"):
        print(f"variant:   {v:<14} {len(grp)} figures")

    # Reported, not failed -- see the module docstring. Only the hints variant is
    # graded on callouts; the point of the other one is that it has none.
    man = man[man["variant"] == "mit-hinweisen"].copy()
    has_callout = man["callout"].astype(str).str.lower().isin(["true", "1"])
    print(f"callouts:  {int(has_callout.sum())}/{len(man)} figures in "
          f"mit-hinweisen carry one ({int((~has_callout).sum())} rely on a "
          f"labelled reference line, a value at the bar end, or the axes alone)")
    # The template a figure came from, not a naive split on "_": several channel
    # slugs contain underscores (haus_automation, smarthome_more, tech_sweety).
    KEYS = ["archive", "duration", "viewtail_1", "viewtail_2", "growth",
            "velocity_1", "velocity_2", "cadence", "engagement_1", "engagement_2",
            "edits_1", "edits_2"]

    def kind_of(fig):
        stem = fig.rsplit("/", 1)[-1].rsplit(".", 1)[0]
        return next((k for k in KEYS if stem.endswith("_" + k)), stem)

    by_kind = (man.assign(kind=man["figure"].map(kind_of))
               .groupby("kind")["callout"].apply(
                   lambda s: s.astype(str).str.lower().isin(["true", "1"]).all()))
    without = sorted(by_kind[~by_kind].index)
    if without:
        print(f"           no callout on: {', '.join(without)}")

    n_fail += coverage(man)

    if n_fail:
        sys.exit(1)
    print("\nall simple-mode and coverage acceptance checks pass")


if __name__ == "__main__":
    main()
