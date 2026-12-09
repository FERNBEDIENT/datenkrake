"""Write FACTS.md, FACTS_DE.md and facts.json from verdicts_merged.json plus curation.json.

curation.json:
{
  "drop": {"<id>": "<reason>"},            # dropped by the curator (duplicates, kiosk tiles, weak)
  "kiosk_penalty": {"<id>": 1},            # subtracted from the ranking key only (score stays)
  "refreshed": ["<id>", ...],              # "from the audit, refreshed" section
  "de_override": {"<id>": "<sentence>"},   # curator's German sentence when the verified one needs a fix
  "fact_override": {"<id>": "<sentence>"},
  "top": 50
}
"""
import sys, json, pathlib, re
from collections import OrderedDict

root = pathlib.Path(sys.argv[1])
facts = json.load(open(root / "verdicts_merged.json", encoding="utf-8"))
cur = json.load(open(root / "curation.json", encoding="utf-8"))
TOP = cur.get("top", 50)
EXPORT_TS = "2026-10-18 22:08 UTC"

THEME_DE = OrderedDict([
    ("A-growth", "Wachstum und Dynamik"), ("B-titles", "Titel und A/B-Tests"), ("C-thumbnails", "Thumbnails"),
    ("D-language", "Sprache"), ("E-sponsors", "Sponsoren und Geld"), ("F-replayed", "Meistgesehene Stellen"),
    ("G-rhythm", "Upload-Rhythmus"), ("H-durations", "Länge und Format"), ("I-history", "Kanalgeschichte"),
    ("J-comments", "Kommentare"), ("K-network", "Netzwerk und Publikum"), ("L-music-posts", "Musik, Vorschaubilder, Community-Posts"),
    ("M-scale", "Die Datenkrake selbst"), ("O-what-works", "Was innerhalb eines Kanals wirkt"),
])

def field(f, k):
    v = f.get("fields_verified", {}).get(k)
    if v is None or v == "":
        v = f["fields"].get(k, "")
    return re.sub(r"\s*\(corrected\)\s*$", "", v).strip()

def final(f):
    f["de_final"] = cur.get("de_override", {}).get(f["id"]) or field(f, "de")
    f["fact_final"] = cur.get("fact_override", {}).get(f["id"]) or field(f, "fact")
    return f

keep = []
for f in facts:
    if f["id"] in cur.get("drop", {}): continue
    if f.get("verdict") not in ("SURVIVES", "WEAKENED"): continue
    if (f.get("score_final") or 0) < 6: continue
    final(f)
    sm = re.search(r"surprise\s*(\d)", field(f, "score"))
    f["surprise"] = int(sm.group(1)) if sm else 0
    f["rank_key"] = (f["score_final"] - cur.get("kiosk_penalty", {}).get(f["id"], 0) + cur.get("boost", {}).get(f["id"], 0), f["score_final"], f["surprise"])
    keep.append(f)
keep.sort(key=lambda f: (-f["rank_key"][0], -f["rank_key"][1], -f["rank_key"][2], f["theme"]))
refreshed_ids = set(cur.get("refreshed", []))
main = [f for f in keep if f["id"] not in refreshed_ids][:TOP]
rest = [f for f in keep if f["id"] not in refreshed_ids][TOP:]
refreshed = [f for f in keep if f["id"] in refreshed_ids]

def sql_path(f):
    s = field(f, "sql")
    return s

def score_line(f):
    orig = f["fields"].get("score", "")
    ver = f.get("fields_verified", {}).get("score", "")
    if ver and "=" in ver:
        return ver
    if f["score_final"] != f["score"]:
        return f"{orig} (verifier corrected to {f['score_final']})"
    return orig

def block(f, n):
    v = f.get("verdict_raw", "")
    lines = [f"### {n}. {f['title']}",
             f"- fact: {f['fact_final']}",
             f"- de: {f['de_final']}",
             f"- number: {field(f, 'number')}",
             f"- source: {field(f, 'source')}",
             f"- score: {score_line(f)}",
             f"- caveat: {field(f, 'caveat')}",
             f"- verdict: {v}",
             f"- id: {f['id']} | theme: {f['theme']} | verifier: {f.get('verifier', '')}"]
    return "\n".join(lines) + "\n"

sup = (root / "SUPERLATIVES.md").read_text(encoding="utf-8") if (root / "SUPERLATIVES.md").exists() else "(see N-records/CANDIDATES.md)"

out = [f"# Datenkrake fun facts, snapshot {EXPORT_TS}", "",
       f"The top {len(main)} verified facts, ranked by score and by distance from what the kiosk already shows, "
       "then the superlatives table and the facts that refresh an audit finding. Every number comes from "
       "`data/csv-2026-10-18/datenkrake.duckdb` (export from the DB clock: 2026-10-18 22:08:04 UTC) and has a "
       "`.sql` or `.py` next to it in the explorer's folder (paths in `sql:` are relative to `<theme>/`). "
       "Verdicts come from four independent verifiers (`verify/v1..v4/VERDICTS.md`); WEAKENED facts carry "
       "the verifier's corrected number.", "",
       "Scores: surprise, concreteness, robustness, tellability, visual, 0 to 2 each (see BRIEF.md).", "",
       f"## Top {len(main)}", ""]
for i, f in enumerate(main, 1):
    out.append(block(f, i))
out += ["## Superlatives", "", sup, "", "## From the audit, refreshed", ""]
for i, f in enumerate(refreshed, 1):
    out.append(block(f, f"R{i}"))
out += [f"## Also verified, below the top {TOP}", "",
        "One line each, same evidence standard (verdict SURVIVES or WEAKENED, score 6 or more). Full blocks in the explorer's CANDIDATES.md and the verifier's VERDICTS.md.", "",
        "| rank | id | score | verdict | fact | de |", "|---|---|---|---|---|---|"]
for i, f in enumerate(rest, TOP + 1):
    out.append(f"| {i} | {f['id']} | {f['score_final']} | {f['verdict']} | {f['fact_final'].replace('|', '/')} | {f['de_final'].replace('|', '/')} |")
out += ["", "## Dropped by the curator", "", "| id | reason |", "|---|---|"] + [f"| {k} | {v} |" for k, v in cur.get("drop", {}).items()]
out += ["", "## Broken by the verifiers", "", "| id | title | verifier note |", "|---|---|---|"] + [f"| {f['id']} | {f['title']} | {f.get('verifier_note', '').replace('|', '/')} |" for f in facts if f.get("verdict") == "BROKEN"]
(root / "FACTS.md").write_text("\n".join(out), encoding="utf-8")

# FACTS_DE.md: German sentences grouped by theme, numbered
de = [f"# Datenkrake, die Fakten auf Deutsch (Stand {EXPORT_TS})", "",
      "Nur die Sätze, nach Thema gruppiert und durchnummeriert, zum Einfügen in eine Folie oder eine Kiosk-Kachel. "
      "Die Zahl in Klammern ist die Fakten-ID aus FACTS.md.", ""]
n = 0
for theme, name in THEME_DE.items():
    items = [f for f in main if f["theme"] == theme]
    if not items: continue
    de += [f"## {name}", ""]
    for f in items:
        n += 1
        de.append(f"{n}. {f['de_final']} ({f['id']})")
    de.append("")
if refreshed:
    de += ["## Aus dem Audit, mit frischen Zahlen", ""]
    for f in refreshed:
        n += 1
        de.append(f"{n}. {f['de_final']} ({f['id']})")
(root / "FACTS_DE.md").write_text("\n".join(de), encoding="utf-8")

# facts.json
def parse_number(f):
    s = field(f, "number")
    parts = [p.strip() for p in s.split("|")]
    d = {"number": parts[0] if parts else s}
    for p in parts[1:]:
        if p.startswith("n:"): d["n"] = p[2:].strip()
        elif p.startswith("window:"): d["window"] = p[7:].strip()
    return d

def parse_source(f):
    s = field(f, "source")
    d = {"source": s, "sql": "", "figure": ""}
    for p in [p.strip() for p in s.split("|")]:
        if p.startswith("sql:"): d["sql"] = p[4:].strip()
        elif p.startswith("figure:"): d["figure"] = p[7:].strip()
        elif p.startswith("source:"): d["source"] = p[7:].strip()
        elif d["source"] == s: d["source"] = p
    return d

def rel(f, path):
    path = path.strip()
    pre = f"analysis/funfacts-2026-10-18/{f['theme']}/"
    return path[len(pre):] if path.startswith(pre) else path

js = []
for i, f in enumerate(main + refreshed, 1):
    nm = parse_number(f)
    ps = parse_source(f)
    sq = ps["sql"]
    fig = ps["figure"]
    js.append({"id": f["id"], "rank": i, "theme": f["theme"], "theme_de": THEME_DE.get(f["theme"], f["theme"]),
               "title": f["title"], "de": f["de_final"], "en": f["fact_final"], "number": nm.get("number", ""),
               "n": nm.get("n", ""), "window": nm.get("window", ""),
               "source": ps["source"], "theme_dir": f"analysis/funfacts-2026-10-18/{f['theme']}/",
               "sql": [rel(f, s.split(" ")[0]) for s in re.split(r",\s*", sq) if s.strip()],
               "figure": [rel(f, m) for m in re.findall(r"\S*figures/\S+?\.(?:png|csv)", fig)] or None,
               "score": f["score_final"], "score_detail": field(f, "score"), "verdict": f.get("verdict"),
               "verdict_note": f.get("verdict_raw", ""), "caveat": field(f, "caveat"),
               "refreshed": f["id"] in refreshed_ids, "snapshot": EXPORT_TS})
json.dump(js, open(root / "facts.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"main {len(main)}, refreshed {len(refreshed)}, kept {len(keep)} of {len(facts)}")
