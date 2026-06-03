"""Analyze downloaded Jan Pörtner transcripts for recurring phrases.

Output: prints a report with top words, n-grams (2-6), video openers and closers.
Also writes `phrases_report.json` with the full data.
"""
from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

# Basic German stopword list, plus YouTube auto-caption noise.
STOPWORDS = {
    "der", "die", "das", "den", "dem", "des", "ein", "eine", "einen", "einem", "einer", "eines",
    "und", "oder", "aber", "denn", "weil", "dass", "daß", "ob", "wenn", "als", "wie", "was", "wer",
    "ich", "du", "er", "sie", "es", "wir", "ihr", "mich", "dich", "ihn", "uns", "euch",
    "mein", "dein", "sein", "ihr", "unser", "euer", "meine", "deine", "seine", "ihre",
    "in", "im", "an", "am", "auf", "aus", "bei", "mit", "nach", "von", "vom", "zu", "zum", "zur",
    "über", "unter", "vor", "nach", "für", "gegen", "ohne", "um", "durch",
    "ist", "sind", "war", "waren", "bin", "bist", "sein", "habe", "hat", "hatte", "hatten",
    "wird", "werden", "wurde", "wurden", "kann", "können", "konnte", "muss", "müssen",
    "soll", "sollen", "will", "wollen", "darf", "dürfen", "mag", "möchte",
    "auch", "noch", "schon", "nur", "doch", "ja", "nein", "halt", "eben", "mal", "wohl",
    "nicht", "kein", "keine", "keinen", "keiner",
    "so", "dann", "jetzt", "hier", "da", "dort", "heute", "gestern", "morgen", "immer",
    "sehr", "ganz", "viel", "viele", "mehr", "weniger", "etwa", "etwas",
    "alle", "alles", "jede", "jeder", "jedes", "manche", "andere", "anderen",
    "diese", "dieser", "dieses", "diesen", "diesem", "jene", "jener",
    "vom", "zum", "zur", "ans", "aufs", "ins",
    "gibt", "geht", "macht", "machen", "sagt", "sagen", "weiß", "weiss",
    # Caption noise tokens
    "äh", "ähm", "ah", "ähh", "ehm", "öh", "öhm", "hm", "hmm",
    "the", "and", "you",  # rare english bleed
}

WORD_RE = re.compile(r"[a-zäöüß']+", re.IGNORECASE)


def load_transcripts(folder: Path) -> list[dict]:
    files = sorted(folder.glob("*.json"))
    out = []
    for f in files:
        if f.name.startswith("_"):
            continue
        try:
            data = json.loads(f.read_text(encoding="utf-8"))
        except Exception:
            continue
        if "segments" not in data:
            continue
        out.append(data)
    return out


def full_text(transcript: dict) -> str:
    return " ".join((s.get("text") or "").strip() for s in transcript["segments"])


def tokenize(text: str) -> list[str]:
    return [w.lower() for w in WORD_RE.findall(text)]


def ngrams(tokens: list[str], n: int) -> list[tuple[str, ...]]:
    return [tuple(tokens[i:i + n]) for i in range(len(tokens) - n + 1)]


def is_substantive(ng: tuple[str, ...]) -> bool:
    """Heuristic: phrase has at least one non-stopword."""
    return any(w not in STOPWORDS for w in ng)


def head_text(transcript: dict, seconds: float) -> str:
    parts = [s["text"] for s in transcript["segments"] if (s.get("start") or 0) < seconds]
    return " ".join(parts).strip()


def tail_text(transcript: dict, seconds: float) -> str:
    if not transcript["segments"]:
        return ""
    last = transcript["segments"][-1]
    end = (last.get("start") or 0) + (last.get("duration") or 0)
    cutoff = end - seconds
    parts = [s["text"] for s in transcript["segments"] if (s.get("start") or 0) >= cutoff]
    return " ".join(parts).strip()


def normalize_phrase(text: str, max_words: int = 12) -> str:
    toks = tokenize(text)[:max_words]
    return " ".join(toks)


def main() -> None:
    folder = Path("transcripts")
    transcripts = load_transcripts(folder)
    print(f"[*] Loaded {len(transcripts)} transcripts")
    if not transcripts:
        return

    # ---- single-word frequencies ----
    word_counts = Counter()
    for t in transcripts:
        word_counts.update(tokenize(full_text(t)))
    content_words = Counter({w: c for w, c in word_counts.items() if w not in STOPWORDS and len(w) > 2})

    # ---- n-grams ----
    phrase_counters: dict[int, Counter] = {n: Counter() for n in range(2, 7)}
    phrase_video_sets: dict[int, dict[tuple, set]] = {n: {} for n in range(2, 7)}

    for t in transcripts:
        toks = tokenize(full_text(t))
        vid = t["video_id"]
        for n in range(2, 7):
            for ng in ngrams(toks, n):
                if not is_substantive(ng):
                    continue
                phrase_counters[n][ng] += 1
                phrase_video_sets[n].setdefault(ng, set()).add(vid)

    # ---- openers and closers ----
    opener_counter = Counter()
    closer_counter = Counter()
    for t in transcripts:
        op = normalize_phrase(head_text(t, 15.0), 15)
        cl = normalize_phrase(tail_text(t, 15.0), 15)
        if op:
            opener_counter[op] += 1
        if cl:
            closer_counter[cl] += 1

    # ---- short opener n-grams (first 8 seconds, 3-5 words) ----
    opener_ngrams = Counter()
    for t in transcripts:
        toks = tokenize(head_text(t, 8.0))
        for n in (3, 4, 5):
            for ng in ngrams(toks, n):
                opener_ngrams[ng] += 1

    closer_ngrams = Counter()
    for t in transcripts:
        toks = tokenize(tail_text(t, 12.0))
        for n in (3, 4, 5):
            for ng in ngrams(toks, n):
                closer_ngrams[ng] += 1

    # ---- print report ----
    def show(title: str, items, fmt=lambda k: k):
        print(f"\n=== {title} ===")
        for k, v in items:
            print(f"  {v:>4}  {fmt(k)}")

    show("Top content words (excl. stopwords)", content_words.most_common(40))

    for n in range(2, 7):
        # rank by appearances in distinct videos × total count
        scored = sorted(
            phrase_counters[n].items(),
            key=lambda kv: (len(phrase_video_sets[n][kv[0]]), kv[1]),
            reverse=True,
        )
        top = []
        for ng, count in scored:
            videos = len(phrase_video_sets[n][ng])
            if videos < 3 and n > 3:  # phrases appearing in <3 videos aren't really "recurring"
                continue
            top.append((ng, count, videos))
            if len(top) >= 25:
                break
        print(f"\n=== Top {n}-grams (count, videos) ===")
        for ng, count, videos in top:
            print(f"  {count:>4} ×  in {videos:>2} vids   {' '.join(ng)}")

    show(
        "Recurring opener n-grams (first 8s, 3-5 words)",
        [(ng, c) for ng, c in opener_ngrams.most_common(30) if c >= 3],
        fmt=lambda ng: " ".join(ng),
    )

    show(
        "Recurring closer n-grams (last 12s, 3-5 words)",
        [(ng, c) for ng, c in closer_ngrams.most_common(30) if c >= 3],
        fmt=lambda ng: " ".join(ng),
    )

    show(
        "Verbatim openers (first 15s) — repeated",
        [(p, c) for p, c in opener_counter.most_common(15) if c >= 2],
    )
    show(
        "Verbatim closers (last 15s) — repeated",
        [(p, c) for p, c in closer_counter.most_common(15) if c >= 2],
    )

    # ---- write JSON report ----
    report = {
        "video_count": len(transcripts),
        "total_words": sum(word_counts.values()),
        "top_content_words": content_words.most_common(100),
        "ngrams": {
            n: [
                {"phrase": " ".join(ng), "count": c, "videos": len(phrase_video_sets[n][ng])}
                for ng, c in phrase_counters[n].most_common(200)
            ]
            for n in range(2, 7)
        },
        "opener_ngrams": [{"phrase": " ".join(ng), "count": c} for ng, c in opener_ngrams.most_common(50)],
        "closer_ngrams": [{"phrase": " ".join(ng), "count": c} for ng, c in closer_ngrams.most_common(50)],
        "verbatim_openers": opener_counter.most_common(30),
        "verbatim_closers": closer_counter.most_common(30),
    }
    Path("phrases_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("\n[*] Wrote phrases_report.json")


if __name__ == "__main__":
    main()
