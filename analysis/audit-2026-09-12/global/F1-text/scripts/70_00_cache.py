"""Family F1 (text) -- build a re-runnable cache of the transcript corpus.

`transcripts.segments` is a 144 MB jsonb blob (22,407 rows). Every downstream F1
script needs either the flattened per-video plain text (for TF-IDF / NMF / MTLD)
or the timed segments (for speaking rate / sponsor-read position), so we parse
the JSON exactly once here and cache two long-lived parquet files:

  cache/transcript_docs.parquet      one row per usable transcript: video_id,
                                      channel_id, published_at, lang,
                                      is_generated, is_translated, word_count,
                                      char_count, n_segments,
                                      transcript_span_s (span of the timed
                                      segments -- NOT videos.duration_s, which
                                      is merged in separately as duration_s
                                      and is 32.5% NULL), plain_text
  cache/transcript_segments.parquet  long form: video_id, seg_idx, text,
                                      start_s, duration_s -- for WPM and
                                      sponsor-phrase position work

"Usable" = no_transcript is False AND segments parses to a non-empty list.
That is 12,707 of 22,407 rows (43.3% are no_transcript sentinels, matching the
brief). A handful of rows have lang/is_generated/is_translated non-null but an
empty segments list ("[]"); those are dropped from docs/segments and counted.

Re-run: `.venv-analysis/Scripts/python 70_00_cache.py` from this scripts/ dir,
or via the repo-root venv against this path. Deterministic, no RNG.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "cache"
OUT.mkdir(parents=True, exist_ok=True)


def main():
    tr = dk.load("transcripts")
    vids = dk.load("videos", columns=["id", "channel_id", "published_at",
                                       "duration_s", "is_short"])
    vids = vids.rename(columns={"id": "video_id"})

    usable = tr[(tr["no_transcript"] == False)].copy()  # noqa: E712
    print(f"transcripts total={len(tr)} no_transcript_sentinel="
          f"{int((tr['no_transcript'] == True).sum())} "  # noqa: E712
          f"remaining_candidates={len(usable)}")

    doc_rows = []
    seg_rows = []
    empty_segs = 0
    bad_json = 0
    for row in usable.itertuples(index=False):
        raw = row.segments
        if raw is None or raw == "":
            empty_segs += 1
            continue
        try:
            arr = json.loads(raw)
        except (json.JSONDecodeError, TypeError):
            bad_json += 1
            continue
        if not arr:
            empty_segs += 1
            continue
        texts = []
        starts = []
        durs = []
        for i, seg in enumerate(arr):
            t = seg.get("text", "") or ""
            s = seg.get("start", np.nan)
            d = seg.get("duration", np.nan)
            texts.append(t)
            starts.append(s)
            durs.append(d)
            seg_rows.append((row.video_id, i, t, s, d))
        plain = " ".join(texts)
        starts_arr = np.asarray(starts, dtype=float)
        durs_arr = np.asarray(durs, dtype=float)
        end_times = starts_arr + np.nan_to_num(durs_arr, nan=0.0)
        span_s = float(np.nanmax(end_times) - np.nanmin(starts_arr)) if len(arr) else np.nan
        word_count = sum(len(t.split()) for t in texts)
        doc_rows.append({
            "video_id": row.video_id, "lang": row.lang,
            "is_generated": row.is_generated, "is_translated": row.is_translated,
            "n_segments": len(arr), "word_count": word_count,
            "char_count": len(plain), "transcript_span_s": span_s,
            "plain_text": plain,
        })

    print(f"parsed_ok={len(doc_rows)} empty_segments_list={empty_segs} bad_json={bad_json}")

    docs = pd.DataFrame(doc_rows)
    docs = docs.merge(vids, on="video_id", how="left")
    segs = pd.DataFrame(seg_rows, columns=["video_id", "seg_idx", "text", "start_s", "duration_s"])

    docs.to_parquet(OUT / "transcript_docs.parquet", index=False, compression="zstd")
    segs.to_parquet(OUT / "transcript_segments.parquet", index=False, compression="zstd")
    print(f"wrote transcript_docs.parquet rows={len(docs)}")
    print(f"wrote transcript_segments.parquet rows={len(segs)}")
    print(f"docs with channel_id missing (video not in videos snapshot): "
          f"{docs['channel_id'].isna().sum()}")


if __name__ == "__main__":
    main()
