"""Merge verifier verdicts into the candidate list and write the curated outputs.

Usage: merge_verdicts.py <funfacts dir>
Reads candidates.json (from collect_candidates.py) and verify/v*/VERDICTS.md.
Writes verdicts_merged.json and prints a summary. FACTS.md etc. are written by
write_facts.py from the merged file after the curator's manual decisions.
"""
import sys, re, json, pathlib
from collections import Counter

root = pathlib.Path(sys.argv[1])
facts = json.load(open(root / "candidates.json", encoding="utf-8"))
by_id = {f["id"]: f for f in facts}

id_re = re.compile(r"<!--\s*([A-Z]\d{3})\s")
field_re = re.compile(r"^- (\w+)(?: \(corrected\))?:\s?(.*)", re.M)
table_re = re.compile(r"^\|\s*([A-Z]\d{3})\s*\|[^|]*\|[^|]*\|\s*(SURVIVES|WEAKENED|BROKEN)[^|]*\|\s*(\d+|[–-])\s*\|\s*(.*?)\s*\|\s*$", re.M)

for vd in sorted(root.glob("verify/v*/VERDICTS.md")):
    text = vd.read_text(encoding="utf-8")
    table = {m.group(1): (m.group(2), m.group(3), m.group(4)) for m in table_re.finditer(text)}
    pieces = id_re.split(text)
    # pieces: [pre, id1, body1, id2, body2, ...]
    for i in range(1, len(pieces), 2):
        fid, body = pieces[i], pieces[i + 1]
        if fid not in by_id:
            print("unknown id", fid, "in", vd); continue
        f = by_id[fid]
        f["verifier"] = vd.parent.name
        fields = {}
        for m in field_re.finditer(body):
            k, v = m.group(1), m.group(2).strip()
            fields.setdefault(k, []).append(v)
        verdict = next((v for v in fields.get("verdict", []) if v), "")
        f["verdict_raw"] = verdict
        v = verdict.upper()
        f["verdict"] = "SURVIVES" if v.startswith("SURVIV") else "WEAKENED" if v.startswith("WEAK") else "BROKEN" if v.startswith("BROK") else "UNKNOWN"
        # corrected block fields: take the last occurrence of each field inside the verifier block
        for k in ("fact", "de", "number", "score", "caveat", "n", "window", "source"):
            if k in fields:
                f["fields_verified"] = f.get("fields_verified", {})
                f["fields_verified"][k] = fields[k][-1]
        sm = re.search(r"=\s*(\d+)", (f.get("fields_verified", {}).get("score") or f["fields"].get("score", "")))
        f["score_final"] = int(sm.group(1)) if sm else f["score"]
        if fid in table:
            tv, ts, tn = table[fid]
            f["verdict"] = tv
            f["verifier_note"] = tn
            if ts.isdigit():
                f["score_final"] = int(ts)
            elif tv == "BROKEN":
                f["score_final"] = 0
        # verifier notes: text after the block's last "- " line
        f["verifier_notes"] = body.strip()[:4000]

json.dump(facts, open(root / "verdicts_merged.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
c = Counter(f.get("verdict", "MISSING") for f in facts)
print("verdicts:", dict(c))
missing = [f["id"] for f in facts if "verdict" not in f]
print("missing:", missing)
for f in sorted(facts, key=lambda f: -(f.get("score_final") or 0)):
    if f.get("verdict") in ("SURVIVES", "WEAKENED") and (f.get("score_final") or 0) >= 6:
        print(f["id"], f.get("score_final"), f["verdict"], "|", f["title"][:70])
