"""Collect every candidate block from the explorer CANDIDATES.md files.

Usage: collect_candidates.py <funfacts dir> [--split N] [--json out.json]
Writes ALL_CANDIDATES.md and, with --split, verify/part-<k>.md with the blocks
assigned round-robin by score so each verifier gets a comparable mix.
"""
import sys, re, json, pathlib

root = pathlib.Path(sys.argv[1])
split = int(sys.argv[sys.argv.index("--split") + 1]) if "--split" in sys.argv else 0
json_out = sys.argv[sys.argv.index("--json") + 1] if "--json" in sys.argv else None

block_re = re.compile(r"^### (.+?)\n((?:- .*\n?)+)", re.M)
facts = []
for cand in sorted(root.glob("*/CANDIDATES.md")):
    theme = cand.parent.name
    text = cand.read_text(encoding="utf-8")
    # only the part before "## Superlatives" holds scored blocks
    main = text.split("\n## Superlatives")[0]
    for m in block_re.finditer(main):
        title, body = m.group(1).strip(), m.group(2)
        fields = {}
        for line in body.splitlines():
            mm = re.match(r"- (\w+):\s?(.*)", line)
            if mm:
                fields[mm.group(1)] = mm.group(2).strip()
        sm = re.search(r"=\s*(\d+)", fields.get("score", ""))
        score = int(sm.group(1)) if sm else None
        facts.append({"theme": theme, "title": title, "score": score, "fields": fields,
                      "raw": "### " + title + "\n" + body.rstrip() + "\n"})

facts.sort(key=lambda f: (-(f["score"] or 0), f["theme"]))
out = [f"# All candidates ({len(facts)})\n"]
for i, f in enumerate(facts, 1):
    f["id"] = f"{f['theme'].split('-')[0]}{i:03d}"
    out.append(f"<!-- {f['id']} {f['theme']} -->\n" + f["raw"])
(root / "ALL_CANDIDATES.md").write_text("\n".join(out), encoding="utf-8")
print(len(facts), "candidates from", len(set(f["theme"] for f in facts)), "themes")
from collections import Counter
print(Counter(f["theme"] for f in facts))
print("score histogram", sorted(Counter(f["score"] for f in facts).items(), key=lambda x: str(x[0])))

if split:
    (root / "verify").mkdir(exist_ok=True)
    parts = [[] for _ in range(split)]
    for i, f in enumerate(facts):
        parts[i % split].append(f)
    for k, part in enumerate(parts, 1):
        p = root / "verify" / f"part-{k}.md"
        p.write_text(f"# Verification part {k} ({len(part)} facts)\n\n" +
                     "\n".join(f"<!-- {f['id']} {f['theme']} -->\n" + f["raw"] for f in part), encoding="utf-8")
        print(p, len(part))
if json_out:
    json.dump(facts, open(json_out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
