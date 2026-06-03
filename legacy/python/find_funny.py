"""Find filler-heavy / stuttery / weirdly-broken sentences in a transcript."""
import json
import re
import sys

VIDEO_ID = sys.argv[1] if len(sys.argv) > 1 else "LqQ4fZJRe0g"

d = json.load(open(f"transcripts/{VIDEO_ID}.json", encoding="utf-8"))
segs = d["segments"]


def fmt(t: float) -> str:
    t = int(t)
    h, r = divmod(t, 3600)
    m, s = divmod(r, 60)
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m}:{s:02d}"


def yt_link(t: float) -> str:
    return f"https://youtu.be/{VIDEO_ID}?t={int(t)}"


# Group segments into sentence-ish chunks by gap or length
groups = []
cur = []
prev_end = 0.0
for s in segs:
    text = s["text"].strip()
    if not text:
        continue
    gap = s["start"] - prev_end
    if cur and (gap > 1.2 or sum(len(x["text"].split()) for x in cur) > 30):
        groups.append(cur)
        cur = []
    cur.append(s)
    prev_end = s["start"] + s["duration"]
if cur:
    groups.append(cur)

sentences = []
for g in groups:
    t = " ".join(x["text"].replace("\n", " ").strip() for x in g)
    t = re.sub(r"\s+", " ", t).strip()
    sentences.append((g[0]["start"], t))


FILLER_WORDS = [
    "äh", "ähm", "also", "quasi", "letztendlich", "irgendwie",
    "sozusagen", "ne", "genau", "okay", "wie gesagt", "ja gut",
    "weißt du", "im endeffekt", "im prinzip", "halt", "bisschen",
    "sag mal", "sag ich mal", "im grunde", "praktisch",
]


def fillers_in(text: str) -> int:
    tl = text.lower()
    c = 0
    for f in FILLER_WORDS:
        c += len(re.findall(rf"(?<!\w){re.escape(f)}(?!\w)", tl))
    return c


def repeats_in(words: list[str]) -> int:
    return sum(1 for i in range(len(words) - 1) if words[i] == words[i + 1])


# Stupid / wrong word indicators (German ASR mishears common in tech speak)
WEIRD_WORDS = [
    "beneigt", "beneidigt", "bene", "leer switch",  # ASR mishearings of "benachrichtigt", "layer switch"
    "unify", "unifi",  # he says "unifi" — both spellings show ASR drift
]


print(f"# {VIDEO_ID} – {d.get('lang')} (generated={d.get('is_generated')})")
print(f"# {len(sentences)} sentence-groups · {len(segs)} segments\n")

# Filler density
print("=" * 70)
print("TOP FILLER-DENSITY SENTENCES")
print("=" * 70)
scored = []
for t, txt in sentences:
    words = txt.lower().split()
    if len(words) < 8:
        continue
    fc = fillers_in(txt)
    fr = fc / len(words)
    scored.append((fr, fc, t, txt))
scored.sort(reverse=True)
for fr, fc, t, txt in scored[:15]:
    print(f"[{fmt(t)}] {fc} filler · ratio={fr:.2f}  {yt_link(t)}")
    print(f"   {txt}\n")

# Repeats
print("=" * 70)
print("TOP STUTTER / REPEAT SENTENCES")
print("=" * 70)
rep_scored = []
for t, txt in sentences:
    words = txt.lower().split()
    rp = repeats_in(words)
    if rp >= 2:
        rep_scored.append((rp, t, txt))
rep_scored.sort(reverse=True)
for rp, t, txt in rep_scored[:15]:
    print(f"[{fmt(t)}] repeats={rp}  {yt_link(t)}")
    print(f"   {txt}\n")

# Sentences with obvious ASR garbage / made-up words
print("=" * 70)
print("LIKELY ASR ERRORS (made-up / weird words)")
print("=" * 70)
weird_re = re.compile(
    r"\b("
    r"beneigt|beneidigt|benetigt|"               # mangled "benachrichtigt"
    r"leer switch|kläre switch|läär switch|"      # mangled "layer switch"
    r"jans? netzwerk news"                        # captures the show title — sometimes mangled
    r")\b", re.IGNORECASE,
)
seen_terms = set()
for t, txt in sentences:
    m = weird_re.search(txt)
    if m:
        term = m.group(1).lower()
        # Print first 5 examples per term
        key = (term, sum(1 for x in seen_terms if x[0] == term))
        if key[1] < 5:
            seen_terms.add(key)
            print(f"[{fmt(t)}] ASR slip → '{m.group(1)}'  {yt_link(t)}")
            print(f"   {txt[:280]}\n")

# Very-very-long run-on monsters
print("=" * 70)
print("RUN-ON MONSTER SENTENCES (longest groups)")
print("=" * 70)
longest = sorted(sentences, key=lambda x: -len(x[1].split()))[:8]
for t, txt in longest:
    print(f"[{fmt(t)}] {len(txt.split())} words  {yt_link(t)}")
    print(f"   {txt[:400]}{'...' if len(txt) > 400 else ''}\n")
