# .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/verify-1/sql/05_k05_codes.py
# K05: discount codes in description lines of the 39 (all description versions). Own extraction:
# a code = token right after a code word ("Code", "Rabattcode", "Gutscheincode", "Coupon", "Promo-Code",
# optionally followed by ":", "lautet", quotes or an arrow), URLs removed first; token must contain a
# letter, be 3-25 chars, and contain a digit or be all-caps (4+) or contain the channel name (from the title).
# Percentage = the percentage NEAREST to the code token on the same line (not the first one).
import sys, pathlib, re, collections, statistics
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2]))
import run_sql, duckdb
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
snap = pathlib.Path("data/csv-2026-10-30b")
ts = run_sql.snapshot_ts(snap)
con = duckdb.connect(str(snap / "datenkrake.duckdb"), read_only=True)
con.execute("SET memory_limit='2GB'"); con.execute("SET threads=4")
pre = (run_sql.SCRIPTS / "sql" / "_prelude.sql").read_text(encoding="utf-8")
pre = pre.replace("{SNAPSHOT_UTC}", ts.strftime("%Y-%m-%d %H:%M:%S")).replace("{KEYS_CSV}", (run_sql.SCRIPTS / "channel_keys.csv").as_posix())
for st in run_sql.statements(pre):
    con.execute(st)
rows = con.execute("""select v.key, ch.title, d.video_id, d.description from video_descriptions d
                      join v on v.id = d.video_id join ch on ch.key = v.key""").fetchall()
URL = re.compile(r'https?://\S+|\b[\w.-]+\.(?:de|com|to|ly|net|io|org|eu|at|ch|shop|cool|me|tv)/\S*', re.I)
CODE = re.compile(r'(?i)(?<![\w-])(?:rabatt|gutschein|coupon|promo|aktions|discount)?[- ]?code\b(?:\s*(?:lautet|ist|heißt))?[\s:=„“"\'»«▶️➡️👉→\-*]{0,8}([A-Za-z0-9][A-Za-z0-9_\-]{2,24})')
PCT = re.compile(r'(\d{1,2}(?:[.,]\d+)?)\s?(?:%|prozent)', re.I)
STOP = {"HTTPS", "YAML", "JSON", "CODE", "AMAZON", "RABATT", "EXTRA", "NUR", "FÜR", "BEI", "AUF", "HACS", "MQTT", "ESPHOME", "GITHUB", "OFF", "UND", "DER", "DIE", "DAS"}
def alias(title):
    t = re.sub(r'[^a-z0-9]', ' ', title.lower().replace('ö', 'oe').replace('ü', 'ue').replace('ä', 'ae'))
    words = [w for w in t.split() if len(w) >= 4 and w not in {"smart", "home", "media", "testet", "dein", "leben"}]
    return {re.sub(r'[^a-z0-9]', '', title.lower())} | set(words)
codes = {}   # (key, CODE) -> dict
for key, title, vid, text in rows:
    al = alias(title)
    for ln in text.splitlines():
        clean = URL.sub(" ", ln)
        for m in CODE.finditer(clean):
            tok = m.group(1).strip("-_")
            if not re.search(r'[A-Za-z]', tok) or tok.upper() in STOP:
                continue
            low = re.sub(r'[^a-z0-9]', '', tok.lower())
            named = any(a in low for a in al if a)
            if not (re.search(r'\d', tok) or (tok.isupper() and len(tok) >= 4) or named):
                continue
            # nearest percentage
            pcts = [(abs(p.start() - m.start(1)), float(p.group(1).replace(',', '.'))) for p in PCT.finditer(clean)]
            near = min(pcts)[1] if pcts else None
            c = codes.setdefault((key, tok.upper()), {"title": title, "tok": tok, "videos": set(), "pcts": collections.Counter(), "named": named, "lines": set()})
            c["videos"].add(vid); c["lines"].add(ln.strip()[:160])
            if near is not None:
                c["pcts"][near] += 1
print(f"codes (channel, code): {len(codes)} on {len({k for k, _ in codes})} channels; videos with a code: {len(set().union(*[c['videos'] for c in codes.values()]))}")
named = {k: c for k, c in codes.items() if c["named"]}
trail = {k: c for k, c in named.items() if re.search(r'\d+$', c["tok"])}
print(f"codes containing the channel name (title words): {len(named)} on {len({k for k, _ in named})} ch; ending in a number: {len(trail)} on {len({k for k, _ in trail})} ch")
withp = {k: c for k, c in trail.items() if c["pcts"]}
def tnum(c): return int(re.search(r'(\d+)$', c["tok"]).group(1))
match = {k: c for k, c in withp.items() if tnum(c) == c["pcts"].most_common(1)[0][0]}
match_any = {k: c for k, c in withp.items() if tnum(c) in c["pcts"]}
print(f"  with a nearest % : {len(withp)}; trailing number == most frequent nearest %: {len(match)} ({len(match)/len(withp):.1%}); == any nearest %: {len(match_any)} ({len(match_any)/len(withp):.1%}); channels {len({k for k, _ in match_any})}")
print("  mismatches:", [(c["tok"], dict(c["pcts"])) for k, c in withp.items() if k not in match_any])
# without the biggest channel
big = collections.Counter(k for k, _ in withp).most_common(1)[0][0]
w2 = {k: c for k, c in withp.items() if k[0] != big}; m2 = {k for k in w2 if k in match_any}
print(f"  without {big}: {len(m2)} of {len(w2)} ({len(m2)/len(w2):.1%})")
# all codes with digits at the end (not only named) and a nearest %
anyt = {k: c for k, c in codes.items() if re.search(r'[A-Za-z][A-Za-z_\-]*\d+$', c["tok"]) and c["pcts"]}
am = {k for k, c in anyt.items() if tnum(c) in c["pcts"]}
print(f"any letters+number code with a nearest %: {len(anyt)}; number == %: {len(am)} ({len(am)/len(anyt):.1%})")
# percentage distribution, three units
cp = {k: c["pcts"].most_common(1)[0][0] for k, c in codes.items() if c["pcts"]}
d = collections.Counter(cp.values())
print(f"\ncodes with a nearest %: {len(cp)} on {len({k for k, _ in cp})} ch. 5 %: {d[5.0]}, 10 %: {d[10.0]}, 5 or 10: {d[5.0]+d[10.0]} ({(d[5.0]+d[10.0])/len(cp):.1%}); median {statistics.median(cp.values())}")
print("  top:", d.most_common(8))
# per channel: share of a channel's codes at 5 or 10 (channel-balanced)
pc = collections.defaultdict(list)
for (k, _), p in cp.items(): pc[k].append(p in (5.0, 10.0))
print(f"  channel-balanced (channels with >= 3 codes): median share 5/10 {statistics.median(sum(x)/len(x) for x in pc.values() if len(x) >= 3):.1%} over {sum(len(x) >= 3 for x in pc.values())} channels")
# without spiel_und_zeug
cp2 = {k: p for k, p in cp.items() if k[0] != "spiel_und_zeug"}; d2 = collections.Counter(cp2.values())
print(f"  without spiel_und_zeug: {d2[5.0]+d2[10.0]} of {len(cp2)} ({(d2[5.0]+d2[10.0])/len(cp2):.1%})")
print("  highest:")
for k, p in sorted(cp.items(), key=lambda kv: -kv[1])[:8]:
    c = codes[k]; print(f"   {p:5.1f}% {k[0]:18s} {c['tok']:16s} v={len(c['videos']):3d} | {sorted(c['lines'])[0][:150]}")
# hand sample: 20 matching name+number codes with their line
print("\nsample of name+number codes with %:")
for k, c in list(sorted(withp.items()))[:200:9]:
    print(f"   {k[0]:18s} {c['tok']:18s} pcts={dict(c['pcts'])} | {sorted(c['lines'])[0][:130]}")
# simon42 / internxt lines in full
print("\nInternxt lines:")
for k, c in codes.items():
    for l in c["lines"]:
        if "internxt" in l.lower():
            print("  ", k, "|", l)
