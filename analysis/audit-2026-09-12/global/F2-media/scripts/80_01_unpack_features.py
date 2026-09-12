"""F2 task 1 — unpack thumbnail_features.data (jsonb) into a flat parquet table.

Schema of `data`, established by reading the producing code (not guessed):
  apps/worker/src/jobs/analyze-thumb-image.ts    -- upsert() call site, adds
                                                     phase/faces/biggestFaceFrac/
                                                     textCoverage/textWords/featuresVersion
  packages/yt/src/image-features.ts              -- imageColorFeatures(): width, height,
                                                     brightness, contrast, saturation,
                                                     colorfulness, busyness, warmRatio,
                                                     avgHex, prominentHex, dominant[]
  apps/worker/src/jobs/thumb-image/face.ts       -- detectFaces(): faces, biggestFaceFrac
  apps/worker/src/jobs/thumb-image/ocr.ts        -- ocrTextAmount(): textCoverage, textWords

Field documentation (units as coded, not inferred):
  featuresVersion   int, schema version tag (all rows =1 in this snapshot)
  phase             "color" (fast pass, sharp only) or "full" (+ face/OCR). All 19,379
                     rows in this snapshot are "full" -- the fast pass is never left
                     stranded in the data we have.
  width, height     px, from sharp metadata of the source thumbnail file
  brightness        mean luminance (BT.601: .299R+.587G+.114B), 0..1
  contrast          stddev of luminance over the 64x36 downsampled grid, 0..1
  saturation        mean HSV saturation over the grid, 0..1
  colorfulness      Hasler-Susstrunk metric on opponent (rg, yb) channels, clipped to
                     0..1 by dividing by 150 (an empirical worker-side scale constant,
                     not a theoretical bound -- values can still saturate at 1.0)
  busyness          mean abs. luminance gradient (4-neighbour) over the grid, scaled by
                     4 and clipped to 0..1 -- a visual-clutter / edge-density proxy
  warmRatio         fraction of grid pixels with hue in reds/oranges/yellows (h<60 or
                     h>=330) AND saturation > 0.25
  avgHex            mean RGB colour of the whole grid, as hex
  prominentHex      the k-means dominant swatch maximising area x saturation (the
                     "eye-catching" colour, not necessarily the largest swatch)
  dominant          up to 5 k-means colour clusters over a 64x36 pixel sample, each
                     {hex, frac}; frac sums to ~1 across the list
  faces             int, count of detected faces (Ultra-Light-Fast-Generic-Face-Detector,
                     RFB-320 ONNX, score>0.7, NMS iou<0.3). Never null in this snapshot
                     (phase is always "full").
  biggestFaceFrac   0..1, area fraction of the image occupied by the largest kept face
                     box; 0 when faces=0
  textCoverage      0..1, fraction of image area covered by OCR word bounding boxes
                     (Tesseract deu+eng, confidence>=55, text len>=2) -- a text-overlay
                     density proxy, not a legibility measure
  textWords         int, count of OCR words passing the same filter

Output: data/thumb_features_flat.parquet, one row per video_id (thumbnail_features is
keyed by video_id, so this is already 1:1 with the *currently analysed* thumbnail).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk
import numpy as np
import pandas as pd

OUT = Path(__file__).resolve().parents[1] / "data"
OUT.mkdir(parents=True, exist_ok=True)

FLAT_FIELDS = [
    "featuresVersion", "phase", "width", "height", "brightness", "contrast",
    "saturation", "colorfulness", "busyness", "warmRatio", "avgHex", "prominentHex",
    "faces", "biggestFaceFrac", "textCoverage", "textWords",
]


def main():
    tf = dk.load("thumbnail_features")
    recs = []
    field_presence = {f: 0 for f in FLAT_FIELDS}
    field_presence["dominant"] = 0
    extra_keys = set()
    for vid, sp, gen, raw in tf[["video_id", "source_phash", "generated_at", "data"]].itertuples(index=False):
        d = json.loads(raw) if isinstance(raw, str) else {}
        extra_keys |= (set(d.keys()) - set(FLAT_FIELDS) - {"dominant"})
        row = {"video_id": vid, "source_phash": sp, "generated_at": gen}
        for f in FLAT_FIELDS:
            v = d.get(f)
            if v is not None:
                field_presence[f] += 1
            row[f] = v
        dom = d.get("dominant") or []
        if dom:
            field_presence["dominant"] += 1
        # keep the top-1 dominant swatch as flat columns; full list stays as json for
        # anyone who needs it (small, so no separate table).
        row["dominant_top_hex"] = dom[0]["hex"] if dom else None
        row["dominant_top_frac"] = dom[0]["frac"] if dom else None
        row["dominant_n"] = len(dom)
        row["dominant_json"] = json.dumps(dom)
        recs.append(row)

    df = pd.DataFrame.from_records(recs)
    # dtypes
    for c in ["width", "height", "faces", "textWords", "dominant_n", "featuresVersion"]:
        df[c] = pd.array(df[c], dtype="Int64")
    for c in ["brightness", "contrast", "saturation", "colorfulness", "busyness",
              "warmRatio", "biggestFaceFrac", "textCoverage", "dominant_top_frac"]:
        df[c] = pd.to_numeric(df[c], errors="coerce")

    df.to_parquet(OUT / "thumb_features_flat.parquet", index=False)

    print(f"unpacked {len(df)} thumbnail_features rows")
    print("field presence (non-null count):")
    for f in FLAT_FIELDS + ["dominant"]:
        print(f"  {f:16s} {field_presence[f]:6d} / {len(df)}")
    if extra_keys:
        print(f"UNDOCUMENTED extra keys seen in data jsonb: {sorted(extra_keys)}")
    else:
        print("no undocumented keys found -- schema doc above is complete for this snapshot")

    # sanity ranges, flagged not asserted (informational only)
    for c in ["brightness", "contrast", "saturation", "colorfulness", "busyness", "warmRatio",
              "biggestFaceFrac", "textCoverage"]:
        lo, hi = df[c].min(), df[c].max()
        oob = ((df[c] < 0) | (df[c] > 1)).sum()
        print(f"  range {c:16s} [{lo:.4f}, {hi:.4f}]  out-of-[0,1]: {oob}")


if __name__ == "__main__":
    main()
