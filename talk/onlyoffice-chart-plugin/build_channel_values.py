"""The channel's own value for every cx_ chart, for the ranking in build_index.py.

The channel charts only carry the corpus reference (cx-cache/corpus_refs.json); the channel's
own value exists inside the claim text. This computes it properly, the same way the audit
does: the audit registry fetches the payload, the channel's rows are selected like
95_channel_charts.py selects them, and 93_render_lib.reference() summarises them into the same
keys the corpus reference has (p50, top_cat/top_share/shares, mean_per_bucket, curve, ...).

Reads the audit read-only (imports cx_registry, cx_metrics, 93_render_lib, dk; draws nothing).
Writes data/channel_values.json with a digest of its inputs, so build_index.py can tell
whether it is current. Takes about a minute.

    .venv-analysis/Scripts/python.exe talk/onlyoffice-chart-plugin/build_channel_values.py
"""
from __future__ import annotations

import csv
import hashlib
import json
import math
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
AUDIT = ROOT / "analysis" / "audit-2026-09-12"
SCRIPTS = AUDIT / "scripts"
OUT = HERE / "data" / "channel_values.json"


def inputs_digest(manifest: Path, refs: Path) -> str:
    """Digest of what the values depend on: the cx_ rows of the manifest and the references."""
    h = hashlib.sha256()
    last = {}
    with manifest.open(encoding="utf-8", newline="") as fh:
        for row in csv.DictReader(fh):
            last[row["figure"]] = row
    for path in sorted(last):
        if path.startswith("mit-hinweisen/cx_"):
            r = last[path]
            h.update(("%s|%s|%s|%s\n" % (path, r["metric"], r["scope"], r["n"])).encode())
    h.update(refs.read_bytes())
    return h.hexdigest()[:16]


def clean(o):
    if isinstance(o, float):
        return o if math.isfinite(o) else None
    if isinstance(o, dict):
        return {k: clean(v) for k, v in o.items()}
    if isinstance(o, list):
        return [clean(v) for v in o]
    return o


def main():
    sys.path.insert(0, str(SCRIPTS))
    import matplotlib
    matplotlib.use("Agg")
    import cx_metrics as cx
    import cx_registry as reg
    import pandas as pd

    manifest = AUDIT / "figures" / "simple" / "manifest.csv"
    refs_path = cx.CACHE / "corpus_refs.json"
    digest = inputs_digest(manifest, refs_path)

    t0 = time.time()
    rl = cx.load_render_lib()
    ctx = cx.Ctx()
    specs = {m.id: m for m in reg.build(ctx)}
    census = {r["id"]: r for r in csv.DictReader(cx.CENSUS.open(encoding="utf-8"))}
    ch = ctx.channels
    id_of_handle = dict(zip(ch["handle"].fillna(ch["id"]), ch["id"]))

    last = {}
    with manifest.open(encoding="utf-8", newline="") as fh:
        for row in csv.DictReader(fh):
            last[row["figure"]] = row
    todo = {}
    for path, row in last.items():
        if path.startswith("mit-hinweisen/cx_"):
            todo.setdefault(row["metric"], []).append((path.split("/", 1)[1][:-4], row["scope"]))

    out, missing = {}, []
    for mid, charts in sorted(todo.items()):
        spec, cen = specs.get(mid), census.get(mid)
        if spec is None or cen is None:
            missing += [s for s, _ in charts]
            continue
        payload = spec.fetch(ctx)
        groups = dict(tuple(payload.groupby("channel_id", sort=False)))
        for stem, handle in charts:
            sub = groups.get(id_of_handle.get(handle))
            if sub is None or not len(sub):
                missing.append(stem)
                continue
            out[stem] = {"metric": mid, "channel": handle, "n": int(len(sub)),
                         "ref": clean(rl.reference(cen["chart_form"], sub))}
        print("  %-55s %3d channels  %5.0fs" % (mid, len(charts), time.time() - t0), flush=True)

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps({"digest": digest, "values": out}, ensure_ascii=False,
                              separators=(",", ":")), encoding="utf-8")
    print("wrote %d channel values -> %s (%d without a value)" % (len(out), OUT, len(missing)))
    for s in missing[:20]:
        print("  no value:", s)


if __name__ == "__main__":
    main()
