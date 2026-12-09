"""Census of every measured quantity in the snapshot.

Writes `data-snapshot/metric_census.csv`, one row per metric, and
`data-snapshot/blob_schema.csv`, one row per JSON key with the types it took
across all rows. Everything else in the coverage set is driven off the first file,
and `scripts/96_check_simple.py` grades the figure set against it
(CHART_COVERAGE_BRIEF.md sections 1, 7 and 8).

Columns of metric_census.csv:

  id            the metric's key; also the `metric` column of the simple manifest
  table, path   where it lives: a column name, or a JSON key path inside `data`
  label, unit   the German name and unit the charts will use
  dtype         num / bool / str / time, read off the dtype, not off the values
  n_rows        rows in the table the metric lives in
  n_non_null    rows where the metric actually has a value
  null_rate     1 - n_non_null / n_rows
  n_distinct    how many different values it takes
  min, p50, max the range, for numbers and timestamps
  level         the entity ONE value is measured on (video / channel / comment /
                thumb / brand / ...), not where the chart goes
  chart_form    the renderer, from the brief's shape table
  status        charted / gated / skipped
  reason        why, whenever status is not `charted` -- never empty in that case
  channel_level whether the metric also gets one chart per channel
  caveat        the one sentence that changes what a chart of it means

A metric is `gated` when the data exists but is too thin to draw honestly, and
`skipped` when there is nothing to draw at all (an empty column, a constant, a
free-text field, a duplicate of another column, or a pipeline artefact). Both
carry a reason; that list is the most useful part of this file.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/92_metric_census.py
        [--rebuild]   discard the derived cache under data-snapshot/cx-cache/
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cx_metrics as cx  # noqa: E402
import cx_registry as reg  # noqa: E402

COLS = ["id", "table", "path", "label", "unit", "dtype", "n_rows", "n_non_null",
        "null_rate", "n_distinct", "min", "p50", "max", "level", "chart_form",
        "status", "reason", "channel_level", "caveat"]

BLOB_TABLES = [t for t in cx.ENTITY_OF if t != "analysis_network"]


def measure(ctx, m: reg.Metric) -> dict:
    """Coverage numbers for one metric, from its own payload.

    Measured from what the chart would actually draw rather than from the raw
    column, so `n_non_null` is the N the figure's footer will claim. A payload
    that raises is recorded as a skipped row with the exception text -- a census
    that dies on one bad metric is worth less than one that says which metric.
    """
    base = {"dtype": "", "n_rows": 0, "n_non_null": 0, "null_rate": 1.0,
            "n_distinct": 0, "min": "", "p50": "", "max": ""}
    try:
        df = m.fetch(ctx)
    except Exception as exc:                      # noqa: BLE001 - reported, not hidden
        base["dtype"] = "fehler"
        return base | {"_error": f"{type(exc).__name__}: {exc}"[:180]}
    if df is None or len(df) == 0:
        return base
    n = cx.row_count_for(ctx, m)
    if m.kind in ("values", "traj", "groups"):
        s = df["value"]
    elif m.kind in ("cats",):
        s = df["cat"]
    elif m.kind in ("times",):
        s = df["t"]
    elif m.kind == "times_cat":
        s = df["t"]
    elif m.kind == "pairs":
        s = df["y"]
    elif m.kind == "cross":
        s = df["a"]
    elif m.kind == "strings":
        s = df["s"]
    elif m.kind in ("positions", "profile"):
        s = df["pos"]
    else:
        s = df.iloc[:, 0]
    out = cx.summarize(s)
    out["n_rows"] = max(n, out["n_non_null"])
    out["null_rate"] = (round(1 - out["n_non_null"] / out["n_rows"], 6)
                        if out["n_rows"] else 1.0)
    if m.kind == "strings":
        out["dtype"] = "str"
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rebuild", action="store_true",
                    help="rebuild the derived cache under data-snapshot/cx-cache/")
    args = ap.parse_args()

    ctx = cx.Ctx(rebuild=args.rebuild)
    metrics = reg.build(ctx)
    print(f"registry: {len(metrics)} metrics declared")

    rows, errors = [], []
    for m in metrics:
        meas = measure(ctx, m) if m.status != "skipped" else {
            "dtype": "", "n_rows": 0, "n_non_null": 0, "null_rate": 1.0,
            "n_distinct": 0, "min": "", "p50": "", "max": ""}
        err = meas.pop("_error", "")
        status, reason = m.status, m.reason
        if err:
            status, reason = "skipped", f"nicht berechenbar: {err}"
            errors.append((m.id, err))
        # The N gates are binding at census time, not at draw time, so a thin
        # metric never reaches a renderer (brief section 6).
        elif status == "charted":
            need = cx.N_CORR if m.kind in ("pairs", "cross") else cx.N_DIST
            if meas["n_non_null"] < need:
                status = "gated"
                reason = (f"nur {meas['n_non_null']} Werte vorhanden, "
                          f"Mindestanzahl für diese Darstellung ist {need}")
        form = m.form
        if status == "charted" and not form:
            form = (cx.form_for_kind(m.kind, meas["n_non_null"])
                    or cx.auto_form(meas["dtype"], _series_stub(meas),
                                    n_distinct=meas["n_distinct"]))
        if status != "charted":
            form = ""
        rows.append({
            "id": m.id, "table": m.table, "path": m.path, "label": m.label,
            "unit": m.unit, "level": m.level, "chart_form": form,
            "status": status, "reason": reason,
            "channel_level": bool(m.channel and status == "charted"),
            "caveat": m.caveat, **meas})

    cen = pd.DataFrame(rows)[COLS].sort_values(["table", "path"])
    cen = cen.reset_index(drop=True)
    missing = cen[(cen["status"] != "charted") & (cen["reason"].fillna("") == "")]
    if len(missing):
        raise ValueError(f"{len(missing)} non-charted metrics without a reason: "
                         f"{list(missing['id'])[:5]}")
    cx.CENSUS.parent.mkdir(parents=True, exist_ok=True)
    cen.to_csv(cx.CENSUS, index=False, encoding="utf-8")

    schema = pd.concat([ctx.json_schema(t) for t in BLOB_TABLES],
                       ignore_index=True)
    schema["coverage"] = (schema["n_rows"] / schema["n_total"]).round(4)
    schema.to_csv(cx.AUDIT / "data-snapshot" / "blob_schema.csv", index=False,
                  encoding="utf-8")

    _report(cen, schema, errors)


def _series_stub(meas):
    """A tiny Series standing in for the payload, for the form rule's shape test.

    `auto_form` only needs the range and whether the values are whole numbers, and
    re-fetching a 3.8-million-row payload to ask that twice would double the
    census's runtime.
    """
    import numpy as np
    try:
        lo, mid, hi = (float(meas["min"]), float(meas["p50"]), float(meas["max"]))
    except (TypeError, ValueError):
        return pd.Series(dtype="float64")
    return pd.Series([lo, mid, hi] * max(cx.N_DIST // 3, 1), dtype="float64")


def _report(cen, schema, errors):
    print()
    print(f"census: {len(cen)} metrics -> {cx.CENSUS}")
    for st, grp in cen.groupby("status"):
        print(f"  {st:<8} {len(grp):>4}")
    print()
    print("by chart form (charted only):")
    ch = cen[cen["status"] == "charted"]
    for form, n in ch["chart_form"].value_counts().items():
        print(f"  {form:<16} {n:>4}")
    print()
    print("by level (charted only):")
    for lvl, n in ch["level"].value_counts().items():
        print(f"  {lvl:<12} {n:>4}")
    print(f"\nmetrics that also get a chart per channel: "
          f"{int(cen['channel_level'].sum())}")
    print(f"metrics carrying a caveat: "
          f"{int((ch['caveat'].fillna('') != '').sum())} of {len(ch)}")
    print()
    print("skipped and gated, grouped by reason:")
    nc = cen[cen["status"] != "charted"]
    for reason, grp in nc.groupby(nc["reason"].str.slice(0, 46)):
        print(f"  {len(grp):>4}  {reason}")
    print()
    print(f"blob schema: {len(schema)} keys across {schema['table'].nunique()} "
          f"tables -> data-snapshot/blob_schema.csv")
    drift = schema[schema["coverage"] < 0.05]
    print(f"  {len(drift)} keys appear in under 5 % of their table's rows "
          f"(schema drift)")
    if errors:
        print(f"\n{len(errors)} metric(s) could not be computed:")
        for mid, err in errors:
            print(f"  {mid}: {err}")


if __name__ == "__main__":
    main()
