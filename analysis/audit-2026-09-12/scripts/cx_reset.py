"""Clear the coverage figure set before a rebuild, so counts mean what they say.

The coverage scripts (92/94/95/98) write deterministic filenames, so re-running
them overwrites the PNGs -- but `dk.save_simple` APPENDS to
figures/simple/manifest.csv, and a metric that stops being charted leaves its old
PNG on disk. Both make the figure counts and the acceptance check's coverage
percentage wrong in the flattering direction.

This removes the `gx_`/`cx_`/`vx_` PNGs and drops their manifest rows, leaving the
figures from 90/91 (the channel reports and the headline set) untouched.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/cx_reset.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

PREFIXES = ("gx_", "cx_", "vx_")


def main():
    n_png = 0
    for variant in ("mit-hinweisen", "ohne-hinweise"):
        d = dk.SIMPLE_DIR / variant
        if not d.exists():
            continue
        for p in d.iterdir():
            if p.name.startswith(PREFIXES):
                p.unlink()
                n_png += 1
    n_rows = 0
    if dk.SIMPLE_MANIFEST.exists():
        man = pd.read_csv(dk.SIMPLE_MANIFEST)
        keep = ~man["figure"].str.rsplit("/", n=1).str[-1].str.startswith(PREFIXES)
        n_rows = int((~keep).sum())
        man[keep].to_csv(dk.SIMPLE_MANIFEST, index=False, encoding="utf-8")
    for name in ("gallery_abdeckung",):
        for p in dk.SIMPLE_DIR.glob(f"{name}*.png"):
            p.unlink()
    print(f"cleared {n_png} coverage PNGs and {n_rows} manifest rows; "
          f"the 90/91 figure set is untouched")


if __name__ == "__main__":
    main()
