"""Download every available transcript from a YouTube channel as JSON.

Output layout:
    transcripts/
        <video_id>.json       # {video_id, title, url, lang, is_generated, segments:[{start,duration,text}]}
    transcripts/_index.json   # summary of all videos (incl. ones with no transcript)
    transcripts/_failed.json  # videos that errored, with the reason
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

import requests
from yt_dlp import YoutubeDL
from youtube_transcript_api import (
    YouTubeTranscriptApi,
    NoTranscriptFound,
    TranscriptsDisabled,
    VideoUnavailable,
)
from youtube_transcript_api._errors import CouldNotRetrieveTranscript


def _build_ytt(browser: str | None) -> YouTubeTranscriptApi:
    """Build YouTubeTranscriptApi, optionally with cookies loaded from a local browser."""
    if not browser or browser.lower() == "none":
        return YouTubeTranscriptApi()

    import browser_cookie3

    loaders = {
        "chrome": browser_cookie3.chrome,
        "edge": browser_cookie3.edge,
        "firefox": browser_cookie3.firefox,
        "brave": browser_cookie3.brave,
        "opera": browser_cookie3.opera,
        "chromium": browser_cookie3.chromium,
        "vivaldi": browser_cookie3.vivaldi,
    }

    tried: list[str] = []
    candidates = list(loaders) if browser.lower() == "auto" else [browser.lower()]

    for name in candidates:
        loader = loaders.get(name)
        if loader is None:
            print(f"[!] Unknown browser '{name}' — skipping")
            continue
        try:
            jar = loader(domain_name=".youtube.com")
        except Exception as e:
            tried.append(f"{name}: {e.__class__.__name__}")
            continue
        if not list(jar):
            tried.append(f"{name}: no youtube cookies found")
            continue
        session = requests.Session()
        session.cookies.update(jar)
        print(f"[*] Using cookies from {name}")
        return YouTubeTranscriptApi(http_client=session)

    print(f"[!] Could not load cookies from any browser. Attempts: {tried}")
    print("[!] Falling back to anonymous requests")
    return YouTubeTranscriptApi()


_YTT: YouTubeTranscriptApi  # initialized in main()


def _segments_to_dicts(fetched) -> list[dict]:
    """Normalize FetchedTranscript (1.x) or list[dict] (0.6.x) into list[dict]."""
    out = []
    for s in fetched:
        if isinstance(s, dict):
            out.append({"text": s.get("text", ""), "start": s.get("start"), "duration": s.get("duration")})
        else:
            out.append({"text": getattr(s, "text", ""), "start": getattr(s, "start", None), "duration": getattr(s, "duration", None)})
    return out


def list_channel_videos(channel_url: str) -> list[dict]:
    """Return [{id, title, url, duration, upload_date}, ...] for every video on the channel."""
    opts = {
        "extract_flat": True,
        "quiet": True,
        "skip_download": True,
        "ignoreerrors": True,
    }
    with YoutubeDL(opts) as ydl:
        info = ydl.extract_info(channel_url, download=False)

    entries = info.get("entries") or []
    # Channel pages can nest playlists (Videos / Shorts / Live); flatten one level.
    flat: list[dict] = []
    for entry in entries:
        if entry is None:
            continue
        if entry.get("_type") == "playlist" and entry.get("entries"):
            flat.extend(e for e in entry["entries"] if e)
        else:
            flat.append(entry)

    videos = []
    seen = set()
    for e in flat:
        vid = e.get("id")
        if not vid or vid in seen:
            continue
        seen.add(vid)
        videos.append({
            "id": vid,
            "title": e.get("title"),
            "url": e.get("url") or f"https://www.youtube.com/watch?v={vid}",
            "duration": e.get("duration"),
            "upload_date": e.get("upload_date"),
        })
    return videos


def pick_transcript(video_id: str, preferred_langs: list[str]):
    """Return (segments, lang_code, is_generated) or raise."""
    transcript_list = _YTT.list(video_id)

    # 1. manual in preferred langs
    try:
        t = transcript_list.find_manually_created_transcript(preferred_langs)
        return _segments_to_dicts(t.fetch()), t.language_code, False
    except NoTranscriptFound:
        pass

    # 2. auto-generated in preferred langs
    try:
        t = transcript_list.find_generated_transcript(preferred_langs)
        return _segments_to_dicts(t.fetch()), t.language_code, True
    except NoTranscriptFound:
        pass

    # 3. anything translatable -> first preferred lang
    for t in transcript_list:
        if t.is_translatable:
            translated = t.translate(preferred_langs[0])
            return _segments_to_dicts(translated.fetch()), preferred_langs[0], True

    # 4. last resort: take whatever exists
    for t in transcript_list:
        return _segments_to_dicts(t.fetch()), t.language_code, t.is_generated

    raise NoTranscriptFound(video_id, preferred_langs, None)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--channel",
        default="https://www.youtube.com/@JanPoertner/videos",
        help="Channel URL (default: Jan Poertner)",
    )
    parser.add_argument(
        "--out",
        default="transcripts",
        help="Output directory",
    )
    parser.add_argument(
        "--langs",
        default="de,en",
        help="Preferred languages, comma-separated, in priority order",
    )
    parser.add_argument(
        "--sleep",
        type=float,
        default=1.0,
        help="Seconds to sleep between videos (be nice to YouTube)",
    )
    parser.add_argument(
        "--skip-existing",
        action="store_true",
        default=True,
        help="Skip videos whose JSON already exists",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=0,
        help="Only process the first N videos (0 = all). Useful for a dry run.",
    )
    parser.add_argument(
        "--browser",
        default="auto",
        help="Browser to load YouTube cookies from (chrome, edge, firefox, brave, opera, chromium, vivaldi, auto, none).",
    )
    args = parser.parse_args()

    global _YTT
    _YTT = _build_ytt(args.browser)

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    langs = [s.strip() for s in args.langs.split(",") if s.strip()]

    print(f"[*] Listing videos from {args.channel}")
    videos = list_channel_videos(args.channel)
    print(f"[*] Found {len(videos)} videos")
    if args.limit:
        videos = videos[: args.limit]
        print(f"[*] Limiting to first {len(videos)}")

    failed: list[dict] = []
    written = 0
    skipped = 0

    for i, v in enumerate(videos, 1):
        vid = v["id"]
        out_path = out_dir / f"{vid}.json"
        prefix = f"[{i}/{len(videos)}] {vid}"

        if args.skip_existing and out_path.exists():
            skipped += 1
            print(f"{prefix}  skip (exists)")
            continue

        try:
            segments, lang, is_generated = pick_transcript(vid, langs)
        except (TranscriptsDisabled, NoTranscriptFound):
            failed.append({**v, "reason": "no_transcript"})
            print(f"{prefix}  no transcript")
            continue
        except VideoUnavailable:
            failed.append({**v, "reason": "unavailable"})
            print(f"{prefix}  unavailable")
            continue
        except CouldNotRetrieveTranscript as e:
            failed.append({**v, "reason": f"retrieve_error: {e.__class__.__name__}"})
            print(f"{prefix}  error: {e.__class__.__name__}")
            continue
        except Exception as e:
            failed.append({**v, "reason": f"unexpected: {e!r}"})
            print(f"{prefix}  unexpected: {e!r}")
            continue

        payload = {
            "video_id": vid,
            "title": v.get("title"),
            "url": v.get("url"),
            "upload_date": v.get("upload_date"),
            "duration": v.get("duration"),
            "lang": lang,
            "is_generated": is_generated,
            "segments": segments,
        }
        out_path.write_text(
            json.dumps(payload, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        written += 1
        print(f"{prefix}  ok ({lang}{', auto' if is_generated else ''}, {len(segments)} segs)")
        time.sleep(args.sleep)

    (out_dir / "_index.json").write_text(
        json.dumps(videos, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (out_dir / "_failed.json").write_text(
        json.dumps(failed, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    print()
    print(f"[*] Done. wrote={written} skipped={skipped} failed={len(failed)}")
    print(f"[*] Output: {out_dir.resolve()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
