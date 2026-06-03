"""Fetch a single video's transcript and save as JSON with timestamps."""
from __future__ import annotations

import json
import sys
from pathlib import Path

from youtube_transcript_api import YouTubeTranscriptApi

# import the cookie-aware builder from the existing script
sys.path.insert(0, str(Path(__file__).parent))
from fetch_transcripts import _build_ytt  # noqa: E402


def fmt_ts(seconds: float) -> str:
    h, rem = divmod(int(seconds), 3600)
    m, s = divmod(rem, 60)
    return f"{h:d}:{m:02d}:{s:02d}" if h else f"{m:d}:{s:02d}"


def main(video_id: str) -> None:
    ytt = _build_ytt("auto")
    fetched = ytt.fetch(video_id, languages=["de", "en"])
    segments = [
        {"start": s.start, "duration": s.duration, "text": s.text}
        for s in fetched
    ]
    out_path = Path("transcripts") / f"{video_id}.json"
    out_path.parent.mkdir(exist_ok=True)
    out_path.write_text(
        json.dumps({
            "video_id": video_id,
            "url": f"https://www.youtube.com/watch?v={video_id}",
            "lang": fetched.language_code,
            "is_generated": fetched.is_generated,
            "segments": segments,
        }, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"[*] Saved {len(segments)} segments to {out_path}")
    print(f"[*] Total duration: {fmt_ts(segments[-1]['start'] + segments[-1]['duration'])}")
    print(f"[*] Language: {fetched.language_code} (generated={fetched.is_generated})")


if __name__ == "__main__":
    main(sys.argv[1])
