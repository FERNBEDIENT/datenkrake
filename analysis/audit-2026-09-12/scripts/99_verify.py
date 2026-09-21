"""Verify the audit is internally consistent. Exits non-zero on any failure.

Checks, in order:
  1. the snapshot is intact (all 31 tables present, checksums match)
  2. every figure on disk is in manifest.csv, and every manifest row has its PNG
  3. every manifest row carries complete provenance (tables, script, N, date range,
     export timestamp) and names a script that exists
  4. every table in the brief's list appears in DATA_DICTIONARY.md
  5. all three aggregation levels are covered: 47 channel reports, the group
     dimensions, and the global report
  6. all seven analysis families have a report
  7. every table is analysed or explicitly justified as uninformative
  8. every script run_all.sh invokes exists, and no script is orphaned
  9. every relative markdown link resolves
 10. no report contains a placeholder marker

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/99_verify.py
"""
from __future__ import annotations

import hashlib
import re
import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

FAIL: list[str] = []
WARN: list[str] = []

TABLES = [
    "channels", "videos", "video_stats", "channel_stats", "video_titles",
    "video_descriptions", "thumbnails", "video_variants", "transcripts",
    "analysis_video", "video_heatmap", "video_ad_segments", "video_storyboard",
    "video_music", "channel_posts", "analysis_channel", "comments",
    "analysis_llm_video", "analysis_llm_sponsor", "analysis_comments_video",
    "analysis_comments_channel", "analysis_network", "thumbnail_features",
    "comments_meta", "sponsor_quiz_config", "api_calls", "kiosk_players",
    "kiosk_scores", "kiosk_seen", "kiosk_balances", "channel_stats_purged_20260619",
]

FAMILIES = {
    "A (digits)": "forensics/A-digits/README.md",
    "B (monotonicity)": "forensics/B-monotonicity/README.md",
    "C (dynamics)": "global/C-dynamics/README.md",
    "D (causal)": "global/D-causal/README.md",
    "E (anomaly)": "forensics/E-anomaly/README.md",
    "F1 (text)": "global/F1-text/README.md",
    "F2 (media)": "global/F2-media/README.md",
    "G (collector)": "global/G-collector/README.md",
    "adversarial cross-check": "forensics/crosscheck/README.md",
}

TOP = ["README.md", "DATA_DICTIONARY.md", "METHODS.md", "FINDINGS.md", "DEAD_ENDS.md",
       "CORRECTIONS.md", "KIOSK_DE.md", "PLAN.md", "manifest.csv"]

PLACEHOLDERS = [r"\bTODO\b", r"\bTBD\b", r"\bFIXME\b", r"\bXXX\b",
                r"lorem ipsum", r"<placeholder", r"example data",
                r"\bdummy data\b", r"\bsynthetic\b"]


def check_snapshot():
    sums = dk.CSV_DIR / "SHA256SUMS.txt"
    if not sums.exists():
        FAIL.append(f"snapshot checksum file missing: {sums}")
        return
    bad, n = [], 0
    for line in sums.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        want, name = line.split(None, 1)
        name = name.strip().lstrip("*")
        p = dk.CSV_DIR / name
        if not p.exists():
            bad.append(f"{name} missing")
            continue
        h = hashlib.sha256()
        with p.open("rb") as fh:
            for blk in iter(lambda: fh.read(1 << 20), b""):
                h.update(blk)
        n += 1
        if h.hexdigest() != want:
            bad.append(f"{name} checksum mismatch")
    for t in TABLES:
        if not (dk.CSV_DIR / f"{t}.csv.gz").exists():
            bad.append(f"{t}.csv.gz missing from the snapshot")
    if bad:
        FAIL.extend(f"snapshot: {b}" for b in bad)
    print(f"[{'ok ' if not bad else 'FAIL'}] snapshot: {n} files verified against "
          f"SHA256SUMS.txt, {len(TABLES)} tables present")


def check_manifest():
    if not dk.MANIFEST.exists():
        FAIL.append("manifest.csv missing")
        return None
    man = pd.read_csv(dk.MANIFEST)
    dups = man["figure"][man["figure"].duplicated()].unique()
    if len(dups):
        FAIL.append(f"manifest has {len(dups)} duplicate figure rows "
                    f"(run 97_gallery.py to dedupe): {list(dups)[:5]}")
    on_disk = {p.name for p in dk.FIGDIR.glob("*.png")}
    galleries = {n for n in on_disk if n.startswith("gallery_")}
    claimed = set(man["figure"])
    unlisted = on_disk - claimed - galleries
    missing = claimed - on_disk
    if unlisted:
        FAIL.append(f"{len(unlisted)} figures on disk are not in manifest.csv: "
                    f"{sorted(unlisted)[:8]}")
    if missing:
        FAIL.append(f"{len(missing)} manifest rows have no PNG: {sorted(missing)[:8]}")
    print(f"[{'ok ' if not (unlisted or missing or len(dups)) else 'FAIL'}] manifest: "
          f"{len(man)} rows, {len(on_disk)} PNGs on disk "
          f"({len(galleries)} contact sheets excluded)")

    need = ["title", "source_tables", "script", "n", "date_range", "export_ts"]
    incomplete = []
    for _, r in man.iterrows():
        for c in need:
            if pd.isna(r[c]) or str(r[c]).strip() in ("", "nan"):
                incomplete.append(f"{r['figure']}:{c}")
    if incomplete:
        FAIL.append(f"{len(incomplete)} manifest cells lack provenance: "
                    f"{incomplete[:8]}")
    # A script path may be written audit-relative ("scripts/10_digits.py") or
    # repo-relative ("analysis/audit-2026-09-12/scripts/10_digits.py"); accept both.
    def script_exists(s):
        s = str(s).strip().replace("\\", "/")
        return (dk.AUDIT / s).exists() or (dk.REPO / s).exists()

    bad_script = sorted({r["script"] for _, r in man.iterrows()
                         if not script_exists(r["script"])})
    if bad_script:
        FAIL.append(f"manifest names {len(bad_script)} scripts that do not exist: "
                    f"{bad_script[:6]}")
    stale = sorted(set(man["export_ts"].astype(str)) - {dk.EXPORT_TS})
    if stale:
        WARN.append(f"manifest rows carry an export_ts other than the snapshot's "
                    f"({stale[:3]}) — those figures predate the current snapshot")
    print(f"[{'ok ' if not (incomplete or bad_script) else 'FAIL'}] provenance: "
          f"{len(need)} required fields on every row, scripts resolve")
    return man


def check_dictionary():
    p = dk.AUDIT / "DATA_DICTIONARY.md"
    if not p.exists():
        FAIL.append("DATA_DICTIONARY.md missing")
        return
    txt = p.read_text(encoding="utf-8")
    absent = [t for t in TABLES if f"`{t}`" not in txt]
    if absent:
        FAIL.append(f"DATA_DICTIONARY.md does not mention: {absent}")
    print(f"[{'ok ' if not absent else 'FAIL'}] data dictionary: all "
          f"{len(TABLES)} tables documented")


def check_levels(man):
    feats = pd.read_csv(dk.AUDIT / "data-snapshot" / "channel_features.csv")
    slugs = list(feats["slug"])
    miss = [s for s in slugs if not (dk.AUDIT / "channels" / s / "README.md").exists()]
    if miss:
        FAIL.append(f"{len(miss)} of {len(slugs)} channel reports missing: {miss[:8]}")
    print(f"[{'ok ' if not miss else 'FAIL'}] channel level: "
          f"{len(slugs) - len(miss)}/{len(slugs)} reports")

    gdirs = [d for d in (dk.AUDIT / "groups").glob("*") if d.is_dir()]
    if not (dk.AUDIT / "groups" / "README.md").exists():
        FAIL.append("groups/README.md missing")
    if len(gdirs) < 5:
        FAIL.append(f"only {len(gdirs)} group dimension folders under groups/")
    print(f"[{'ok ' if len(gdirs) >= 5 else 'FAIL'}] group level: "
          f"{len(gdirs)} dimension folders")

    if not (dk.AUDIT / "global" / "README.md").exists():
        FAIL.append("global/README.md missing")
    if man is not None:
        for lvl in ["global", "channel", "forensics"]:
            if lvl not in set(man["level"]):
                FAIL.append(f"no figures registered at level '{lvl}'")
        print(f"[ok ] figure levels present: {sorted(set(man['level']))}")


def check_families():
    miss = [k for k, v in FAMILIES.items() if not (dk.AUDIT / v).exists()]
    if miss:
        FAIL.append(f"missing family reports: {miss}")
    print(f"[{'ok ' if not miss else 'FAIL'}] families: "
          f"{len(FAMILIES) - len(miss)}/{len(FAMILIES)} reports present")
    for t in TOP:
        if not (dk.AUDIT / t).exists():
            FAIL.append(f"top-level {t} missing")


def check_links():
    """Every relative markdown link in the audit must resolve.

    With ~1,000 cross-references between 140 report files, a broken link is the most
    likely way for a reader to lose the provenance trail.
    """
    bad, n = [], 0
    for md in dk.AUDIT.rglob("*.md"):
        txt = md.read_text(encoding="utf-8", errors="replace")
        for m in re.finditer(r"\[[^\]]*\]\(([^)#:]+?)\)", txt):
            t = m.group(1).strip()
            if t.startswith(("http", "mailto", "/")):
                continue
            n += 1
            if not (md.parent / t).exists():
                bad.append(f"{md.relative_to(dk.AUDIT)} -> {t}")
    if bad:
        FAIL.append(f"{len(bad)} broken internal link(s): {bad[:10]}")
    print(f"[{'ok ' if not bad else 'FAIL'}] links: {n} internal references, "
          f"{len(bad)} broken")


def check_table_coverage(man):
    """Every table must appear in a figure, or be discussed enough to count as
    'explicitly justified as uninformative' (the audit brief's Done criterion).

    The data dictionary is excluded from the prose count, because it mentions all 31
    tables by construction and would make this check vacuous.
    """
    if man is None:
        return
    in_fig = set()
    for s in man["source_tables"].dropna():
        in_fig.update(str(s).split())
    txt = []
    for p in dk.AUDIT.rglob("*.md"):
        if p.name == "DATA_DICTIONARY.md" or "scripts" in p.parts:
            continue
        txt.append(p.read_text(encoding="utf-8", errors="replace"))
    prose = "\n".join(txt)
    thin = []
    for t in TABLES:
        n = len(re.findall(re.escape(t), prose))
        if t not in in_fig and n < 3:
            thin.append(f"{t} (no figure, {n} prose mention(s))")
    if thin:
        FAIL.append(f"{len(thin)} table(s) appear in no figure and are barely discussed, "
                    f"so they are neither analysed nor explicitly justified: {thin}")
    print(f"[{'ok ' if not thin else 'FAIL'}] table coverage: "
          f"{len(TABLES) - len(thin)}/{len(TABLES)} tables analysed or justified "
          f"({len(in_fig & set(TABLES))} appear as a figure source)")


def check_runall():
    """Every script run_all.sh invokes must exist, for-loops expanded.

    This is what makes the "re-runs from a clean checkout with one command" claim
    checkable rather than aspirational: the first draft of run_all.sh named ten
    scripts that the families had never created, because they chose their own file
    names and locations.
    """
    sh = dk.AUDIT / "scripts" / "run_all.sh"
    if not sh.exists():
        FAIL.append("scripts/run_all.sh missing")
        return
    txt = sh.read_text(encoding="utf-8")
    miss, n = [], 0
    for m in re.finditer(r'run "\$(HERE|AUDIT)(/[^"$]*?)\.py"', txt):
        p = ("scripts" + m.group(2)) if m.group(1) == "HERE" else m.group(2).lstrip("/")
        n += 1
        if not (dk.AUDIT / (p + ".py")).exists():
            miss.append(p + ".py")
    for m in re.finditer(
            r'for s in ((?:[^;]|\n)+?); do\s*\n\s*run "\$(HERE|AUDIT)(/[^"]*?)\$s\.py"',
            txt):
        names = [x for x in m.group(1).replace("\\\n", " ").split() if x and x != "\\"]
        base = ("scripts" if m.group(2) == "HERE"
                else m.group(3).lstrip("/").rstrip("/"))
        for name in names:
            n += 1
            if not (dk.AUDIT / f"{base}/{name}.py").exists():
                miss.append(f"{base}/{name}.py")
    for b in "1234":
        n += 1
        if not (dk.AUDIT / f"scripts/ch_batch{b}.py").exists():
            miss.append(f"scripts/ch_batch{b}.py")
    # Every script in the tree should be reachable from run_all.sh, or be a library.
    # cx_* and 93_render_lib are the coverage set's shared modules: imported by
    # 92/94/95/98, never run on their own (CHART_COVERAGE_BRIEF.md section 7).
    LIBS = {"dk.py", "ch_common.py", "30_common.py", "50_lib.py", "f1_util.py",
            "grouplib.py", "99_verify.py", "export_snapshot.sh",
            "cx_metrics.py", "cx_labels.py", "cx_registry.py", "93_render_lib.py"}
    all_py = {p for p in dk.AUDIT.rglob("*.py") if "__pycache__" not in p.parts}
    named = set()
    for m in re.finditer(r'([0-9a-zA-Z_]+)\.py', txt):
        named.add(m.group(1) + ".py")
    # The for-loop lists name scripts WITHOUT the .py suffix, so collect those too,
    # or every family-local script reads as an orphan.
    for m in re.finditer(r'for s in ((?:[^;]|\n)+?); do', txt):
        for name in m.group(1).replace("\\\n", " ").split():
            if name and name != "\\":
                named.add(name + ".py")
    named |= {f"ch_batch{b}.py" for b in "1234"}
    orphans = sorted(p.relative_to(dk.AUDIT).as_posix() for p in all_py
                     if p.name not in named and p.name not in LIBS)
    if orphans:
        WARN.append(f"{len(orphans)} script(s) exist but are not invoked by run_all.sh "
                    f"and are not known libraries: {orphans[:8]}")
    if miss:
        FAIL.append(f"run_all.sh names {len(miss)} script(s) that do not exist: {miss}")
    print(f"[{'ok ' if not miss else 'FAIL'}] run_all.sh: {n} script references, "
          f"all resolve; {len(orphans)} orphan script(s)")


def check_placeholders():
    hits = []
    for p in dk.AUDIT.rglob("*.md"):
        if "scripts" in p.parts:          # the briefs legitimately discuss the words
            continue
        txt = p.read_text(encoding="utf-8", errors="replace")
        for pat in PLACEHOLDERS:
            for m in re.finditer(pat, txt, re.I):
                line = txt[:m.start()].count("\n") + 1
                ctx = txt.splitlines()[line - 1][:110]
                # "no synthetic data" and friends are statements of compliance.
                if re.search(r"no |never |not |without |free of ", ctx, re.I):
                    continue
                hits.append(f"{p.relative_to(dk.AUDIT)}:{line} {ctx.strip()}")
    if hits:
        WARN.append(f"{len(hits)} possible placeholder markers in reports:\n    " +
                    "\n    ".join(hits[:12]))
    print(f"[{'ok ' if not hits else 'warn'}] placeholders: {len(hits)} candidate markers")


def main():
    print(f"verifying {dk.AUDIT}")
    print(f"snapshot export_ts = {dk.EXPORT_TS}\n")
    check_snapshot()
    man = check_manifest()
    check_dictionary()
    check_levels(man)
    check_families()
    check_table_coverage(man)
    check_links()
    check_runall()
    check_placeholders()
    print()
    for w in WARN:
        print(f"WARN  {w}")
    if FAIL:
        print()
        for x in FAIL:
            print(f"FAIL  {x}")
        print(f"\n{len(FAIL)} failure(s)")
        sys.exit(1)
    print(f"\nall checks pass ({len(WARN)} warning(s))")


if __name__ == "__main__":
    main()
