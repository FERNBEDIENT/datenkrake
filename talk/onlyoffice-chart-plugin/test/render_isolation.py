"""Custom renders leave the audit untouched, and how fast and big the render worker is.

Starts server/api/render_worker.py against the REAL analysis/ folder of this checkout (the
worst case: on the server it reads a read-only copy), lets it draw 50 custom charts of
different scopes into a scratch folder, and compares a hash of every file under analysis/
(including figures/simple/manifest.csv) before and after.

    .venv-analysis/Scripts/python.exe talk/onlyoffice-chart-plugin/test/render_isolation.py [--renders 50]

Prints worker load time, memory, first and following render times. Exit code 1 if anything
under analysis/ changed or fewer charts than asked for were drawn.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
PLUGIN = HERE.parent
ROOT = PLUGIN.parent.parent
ANALYSIS = ROOT / "analysis"
AUDIT = ANALYSIS / "audit-2026-09-12"
WORKER = PLUGIN / "server" / "api" / "render_worker.py"


def tree_hash(root: Path):
    files = {}
    for dirpath, _dirs, names in os.walk(root):
        for n in names:
            p = Path(dirpath) / n
            if "__pycache__" in p.parts:
                continue        # Python's own byte-code cache of the imported modules
            h = hashlib.sha256()
            with p.open("rb") as fh:
                for block in iter(lambda: fh.read(1 << 20), b""):
                    h.update(block)
            files[str(p.relative_to(root))] = h.hexdigest()
    return files


def jobs(catalog, want):
    """A mix of scopes, deterministic: all channels, one channel, a group, groups, channels, video."""
    charted = [m for m in catalog if m["status"] == "charted" and m.get("scopes")]
    videos = []
    with (AUDIT / "data-snapshot" / "video_selection.csv").open(encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["plan_aufrufe"] == "True" and r["plan_wiedergabe"] == "True":
                videos.append(r["video_id"])
    channels = ["simon42", "ct3003", "smarthomeyourself", "Smarthomeyourself", "SmartHomeNerd", "alkly", "TippsTestsNews"]
    handles = ["simon42", "ct3003", "Smarthomeyourself", "SmartHomeNerd", "alkly", "TippsTestsNews"]
    out, i = [], 0
    by_scope = {s: [m for m in charted if s in m["scopes"]] for s in
                ("all", "channel", "group", "groups", "channels", "channel_vs_group", "video")}
    patterns = ["channel", "all", "groups", "group", "channels", "channel", "video", "channel_vs_group"]
    k = 0
    while len(out) < want * 2:
        scope = patterns[k % len(patterns)]
        pool = by_scope[scope]
        m = pool[(k * 7) % len(pool)]
        h = handles[k % len(handles)]
        if scope == "all":
            p = {"metric": m["id"], "scope": "all"}
        elif scope == "channel":
            p = {"metric": m["id"], "scope": "channel", "channels": [h], "compare": "corpus", "label": h}
        elif scope == "group":
            p = {"metric": m["id"], "scope": "group", "channels": ["simon42", "ct3003", "Smarthomeyourself", "alkly",
                                                                   "SmartHomeNerd", "TippsTestsNews", "WeLoveTechDE", "technikinside"],
                 "compare": "corpus", "label": "Testgruppe"}
        elif scope == "groups":
            p = {"metric": m["id"], "scope": "groups", "label": "Gruppe A gegen Gruppe B",
                 "series": [{"label": "Gruppe A", "channels": ["simon42", "ct3003", "Smarthomeyourself", "alkly"]},
                            {"label": "Gruppe B", "channels": ["SmartHomeNerd", "TippsTestsNews", "WeLoveTechDE", "technikinside"]}]}
        elif scope == "channels":
            p = {"metric": m["id"], "scope": "channels", "label": "simon42, ct3003",
                 "series": [{"label": "simon42", "channels": ["simon42"]}, {"label": "ct3003", "channels": ["ct3003"]}]}
        elif scope == "channel_vs_group":
            p = {"metric": m["id"], "scope": "channel", "compare": "group", "channels": [h], "label": h + " gegen Testgruppe",
                 "series": [{"label": h, "channels": [h]},
                            {"label": "Testgruppe ohne " + h, "channels": handles}]}
        else:
            p = {"metric": m["id"], "scope": "video", "video": videos[k % len(videos)]}
        out.append(p)
        k += 1
        i += 1
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--renders", type=int, default=50)
    args = ap.parse_args()

    t = time.time()
    before = tree_hash(ANALYSIS)
    manifest_before = (AUDIT / "figures" / "simple" / "manifest.csv").read_bytes()
    print("hashed %d files under analysis/ in %.0f s" % (len(before), time.time() - t))

    scratch = Path(tempfile.mkdtemp(prefix="dk-render-isolation-"))
    env = dict(os.environ, DK_AUDIT_SCRIPTS=str(AUDIT / "scripts"), DK_OUT=str(scratch / "custom"),
               DK_STATE=str(scratch / "state"), PYTHONIOENCODING="utf-8", PYTHONDONTWRITEBYTECODE="1")
    proc = subprocess.Popen([sys.executable, str(WORKER)], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                            stderr=subprocess.DEVNULL, env=env, text=True, encoding="utf-8", bufsize=1)

    def ask(obj):
        proc.stdin.write(json.dumps(obj) + "\n")
        proc.stdin.flush()
        return json.loads(proc.stdout.readline())

    t = time.time()
    ready = json.loads(proc.stdout.readline())
    print("worker ready:", ready, "after %.1f s" % (time.time() - t))
    catalog = ask({"cmd": "catalog"})["metrics"]
    print("catalog: %d metrics, %d charted" % (len(catalog), sum(1 for m in catalog if m["status"] == "charted")))

    done, refused, errors, times = 0, [], [], []
    for n, p in enumerate(jobs(catalog, args.renders)):
        if done >= args.renders:
            break
        t = time.time()
        r = ask({"cmd": "render", "id": "iso%03d" % n, "params": p})
        ms = (time.time() - t) * 1000
        if r["status"] == "done":
            done += 1
            times.append(ms)
            print("  %3d done    %6.0f ms  rss %s MB  %-10s %s %s" % (n, ms, r.get("rss_mb"), p["scope"], p["metric"], r["footer"]))
        elif r["status"] == "refused":
            refused.append((p["scope"], p["metric"], r["message"]))
        else:
            errors.append((p, r))
    stats = ask({"cmd": "stats"})
    proc.stdin.write(json.dumps({"cmd": "quit"}) + "\n")
    proc.stdin.close()
    proc.wait(timeout=60)

    after = tree_hash(ANALYSIS)
    changed = sorted(k for k in set(before) | set(after) if before.get(k) != after.get(k))
    manifest_same = (AUDIT / "figures" / "simple" / "manifest.csv").read_bytes() == manifest_before
    print("\nrenders done: %d, refused: %d, errors: %d" % (done, len(refused), len(errors)))
    for r in refused[:12]:
        print("  refused:", r)
    for e in errors[:5]:
        print("  ERROR:", e)
    if times:
        print("first render %.0f ms, median of the rest %.0f ms, max %.0f ms"
              % (times[0], sorted(times[1:])[len(times[1:]) // 2] if len(times) > 1 else 0, max(times)))
    print("worker rss at the end:", stats.get("rss_mb"), "MB")
    print("files under analysis/ changed:", len(changed), changed[:10])
    print("figures/simple/manifest.csv byte-identical:", manifest_same)
    ok = not changed and manifest_same and done >= args.renders and not errors
    print("RESULT:", "PASS" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
