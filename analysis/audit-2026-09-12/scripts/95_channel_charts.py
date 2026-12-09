"""Channel level of the coverage set: `cx_<slug>_<metric>`, one per channel.

Renders the metrics the census marks `channel_level` once per channel, each
carrying the corpus reference as one labelled line so a reader can tell "high"
from "normal" without opening a second chart (CHART_COVERAGE_BRIEF.md section 3).

The channel level is a DECLARED subset of the metrics, not all of them. All 437
charted metrics times 47 channels would be 20,500 figures, an order of magnitude
past what the brief asks for and past what anyone can read; `cx_registry`'s
`channel=True` flag names the 20 that span the tables and the chart forms, and
COVERAGE.md lists them. Every metric still has its corpus chart, so coverage is
complete at that level.

The minimum-N gates are binding per channel, and on the small channels most cells
fail them: a channel with 9 videos has no distribution to show. Those are counted
and reported rather than drawn thin, and the count is in COVERAGE.md.

Usage:
  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/95_channel_charts.py
      [--only slug1,slug2]  [--metrics id1,id2]  [--limit N]  [--dry-run]
"""
from __future__ import annotations

import argparse
import json
import sys
import time
import traceback
from collections import Counter
from pathlib import Path

import matplotlib
matplotlib.use("Agg")

import pandas as pd  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cx_metrics as cx  # noqa: E402
import cx_registry as reg  # noqa: E402
import dk  # noqa: E402

SCRIPT = "scripts/95_channel_charts.py"
REFS = cx.CACHE / "corpus_refs.json"
GATE_LOG = cx.AUDIT / "data-snapshot" / "channel_gates.csv"


def need_for(kind: str) -> int:
    return cx.N_CORR if kind in ("pairs", "cross") else cx.N_DIST


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="", help="channel slugs")
    ap.add_argument("--metrics", default="")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    dk.simple_style(lang="de")
    rl = cx.load_render_lib()
    ctx = cx.Ctx()
    if not REFS.exists():
        raise SystemExit(f"no corpus references at {REFS}; "
                         f"run scripts/94_corpus_charts.py first")
    refs = json.loads(REFS.read_text(encoding="utf-8"))
    census = pd.read_csv(cx.CENSUS)
    by_id = {m.id: m for m in reg.build(ctx)}

    todo = census[(census["status"] == "charted")
                  & census["channel_level"].astype(str).str.lower()
                  .isin(["true", "1"])].copy()
    if args.metrics:
        keep = {s.strip() for s in args.metrics.split(",") if s.strip()}
        todo = todo[todo["id"].isin(keep)]

    ch = ctx.channels.copy()
    if args.only:
        keep = {s.strip() for s in args.only.split(",") if s.strip()}
        ch = ch[ch["slug"].isin(keep)]

    print(f"channel level: {len(todo)} metrics x {len(ch)} channels = "
          f"{len(todo) * len(ch)} cells")

    made, gated, failed, gate_rows = 0, 0, [], []
    t0, n_cell = time.time(), 0
    for row in todo.itertuples(index=False):
        spec = by_id.get(row.id)
        if spec is None:
            failed.append((row.id, "", "not in the registry"))
            continue
        try:
            payload = spec.fetch(ctx)
        except Exception as exc:                  # noqa: BLE001
            failed.append((row.id, "", f"{type(exc).__name__}: {exc}"))
            continue
        if payload is None or len(payload) == 0:
            continue
        ref = refs.get(row.id, {})
        need = need_for(spec.kind)
        # One groupby for all 47 channels beats 47 boolean masks over an
        # 800,000-row payload; on the comment metrics that is the difference
        # between a minute and half an hour.
        groups = dict(tuple(payload.groupby("channel_id", sort=False)))
        for cid, slug, handle in zip(ch["id"], ch["slug"],
                                     ch["handle"].fillna(ch["id"])):
            n_cell += 1
            sub = groups.get(cid)
            n = 0 if sub is None else len(sub)
            if n < need:
                gated += 1
                gate_rows.append({"metric": row.id, "channel": handle,
                                  "n": n, "need": need,
                                  "reason": f"nur {n} Werte für diesen Kanal, "
                                            f"Mindestanzahl ist {need}"})
                continue
            if args.limit and made >= args.limit:
                continue
            if args.dry_run:
                made += 1
                continue
            try:
                env = rl.Env(spec=spec, name=f"cx_{slug}_{row.id}",
                             level="channel", scope=str(handle), ref=ref,
                             n_unit=spec.entity_unit, script=SCRIPT)
                rl.render(row.chart_form, env, sub)
                made += 1
            except Exception as exc:              # noqa: BLE001
                failed.append((row.id, str(handle), f"{type(exc).__name__}: {exc}"))
                if len(failed) <= 3:
                    traceback.print_exc(limit=4)
        print(f"  {row.id:<50} {made:>5} drawn, {gated:>5} gated, "
              f"{time.time() - t0:.0f}s")

    if gate_rows:
        pd.DataFrame(gate_rows).to_csv(GATE_LOG, index=False, encoding="utf-8")
        print(f"\nwrote {len(gate_rows)} gated cells -> {GATE_LOG}")
    print(f"\nchannel level done: {made} figures, {gated} cells gated "
          f"({gated / max(n_cell, 1):.1%} of {n_cell}), {len(failed)} failed, "
          f"{time.time() - t0:.0f}s")
    if gate_rows:
        worst = Counter(r["channel"] for r in gate_rows).most_common(5)
        print("most-gated channels: "
              + ", ".join(f"{c} ({n})" for c, n in worst))
    for mid, scope, why in failed:
        print(f"  FAILED {mid} / {scope}: {why}")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
