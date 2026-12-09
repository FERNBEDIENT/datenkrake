"""Corpus level of the coverage set: one chart per charted metric, `gx_*`.

Reads `data-snapshot/metric_census.csv`, renders every row whose `status` is
`charted`, and writes the corpus reference each of those charts was drawn from to
`data-snapshot/cx-cache/corpus_refs.json`. The channel and video levels read that
file rather than re-deriving the reference, so a channel chart's "im Gesamtbestand:
3.741" line is by construction the same number the corpus chart showed.

This is the cheapest of the three levels and the one that shakes out the
renderers, so it runs first (CHART_COVERAGE_BRIEF.md section 7).

Usage:
  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/94_corpus_charts.py
      [--only id1,id2]   render just these metric ids
      [--forms hist,bars] render just these chart forms
      [--limit N]        stop after N figures (for a quick look)
      [--dry-run]        resolve payloads and print the plan, draw nothing
"""
from __future__ import annotations

import argparse
import json
import sys
import time
import traceback
from pathlib import Path

import matplotlib
matplotlib.use("Agg")

import pandas as pd  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cx_metrics as cx  # noqa: E402
import cx_registry as reg  # noqa: E402
import dk  # noqa: E402

SCRIPT = "scripts/94_corpus_charts.py"
REFS = cx.CACHE / "corpus_refs.json"


def load_census() -> pd.DataFrame:
    if not cx.CENSUS.exists():
        raise SystemExit(f"no census at {cx.CENSUS}; run scripts/92_metric_census.py")
    return pd.read_csv(cx.CENSUS)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="")
    ap.add_argument("--forms", default="")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    dk.simple_style(lang="de")
    rl = cx.load_render_lib()
    ctx = cx.Ctx()
    census = load_census()
    by_id = {m.id: m for m in reg.build(ctx)}

    todo = census[census["status"] == "charted"].copy()
    # Two metrics exist only as one video's own curve (see cx_registry). They are
    # charted -- by scripts/98_video_charts.py -- just not at this level.
    video_only = {m.id for m in by_id.values() if m.video_only}
    skipped_here = todo["id"].isin(video_only)
    if skipped_here.any():
        print(f"  {int(skipped_here.sum())} metric(s) are video-only and are "
              f"drawn by scripts/98_video_charts.py: "
              f"{', '.join(todo.loc[skipped_here, 'id'])}")
        todo = todo[~skipped_here]
    if args.only:
        keep = {s.strip() for s in args.only.split(",") if s.strip()}
        todo = todo[todo["id"].isin(keep)]
    if args.forms:
        keep = {s.strip() for s in args.forms.split(",") if s.strip()}
        todo = todo[todo["chart_form"].isin(keep)]
    if args.limit:
        todo = todo.head(args.limit)

    print(f"corpus level: {len(todo)} charted metrics")
    refs, made, failed = {}, 0, []
    t0 = time.time()
    for i, row in enumerate(todo.itertuples(index=False), 1):
        spec = by_id.get(row.id)
        if spec is None:
            failed.append((row.id, "not in the registry"))
            continue
        try:
            payload = spec.fetch(ctx)
            if payload is None or len(payload) == 0:
                failed.append((row.id, "empty payload"))
                continue
            refs[row.id] = rl.reference(row.chart_form, payload)
            if args.dry_run:
                print(f"  [{i}/{len(todo)}] {row.id:<52} {row.chart_form:<14} "
                      f"n={len(payload)}")
                continue
            env = rl.Env(spec=spec, name=f"gx_{row.id}", level="global", scope="",
                         ref=None, n_unit=spec.entity_unit, script=SCRIPT)
            rl.render(row.chart_form, env, payload)
            made += 1
        except Exception as exc:                  # noqa: BLE001 - listed, not hidden
            failed.append((row.id, f"{type(exc).__name__}: {exc}"))
            if len(failed) <= 3:
                traceback.print_exc(limit=4)
        if i % 40 == 0:
            print(f"  {i}/{len(todo)} ... {made} drawn, {len(failed)} failed, "
                  f"{time.time() - t0:.0f}s")

    if not args.dry_run:
        REFS.parent.mkdir(parents=True, exist_ok=True)
        # A partial run (--only/--forms/--limit) must not wipe the references of
        # every metric it did not touch: 95 and 98 read this file.
        if (args.only or args.forms or args.limit) and REFS.exists():
            refs = {**json.loads(REFS.read_text(encoding="utf-8")), **refs}
        REFS.write_text(json.dumps(refs, ensure_ascii=False, indent=0),
                        encoding="utf-8")
        print(f"\nwrote {len(refs)} corpus references -> {REFS}")
    print(f"corpus level done: {made} figures in {time.time() - t0:.0f}s, "
          f"{len(failed)} failed")
    for mid, why in failed:
        print(f"  FAILED {mid}: {why}")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
