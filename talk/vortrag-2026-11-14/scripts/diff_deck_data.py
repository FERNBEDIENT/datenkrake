"""Compare two deck-data.json files and list every changed number, per fact, in German.

    .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/scripts/diff_deck_data.py ALT.json NEU.json
    ... --nur-ueberschriften      only the changes that feed a slide headline
    ... --schwelle 0.05           hide numeric changes below 5 % (headline changes are always shown)

Rows are matched by their identity (channel key, year, version, …), not by position, so a
re-sorted list shows only real changes. "!!" marks a change in a value that a slide headline
reads. Which values those are is found by reading deck/slides/*.js: the statements that build
`headline`, `question` or `answer` (and functions named …Headline), the variables they use, and
the `ctx.fact(…)` / `val.…` / `fact.…` paths in them. That is a heuristic; when a headline reads
a whole list (rows, series), every change in that list is marked.
"""
import argparse, itertools, json, math, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
SLIDES = HERE.parent / "deck" / "slides"
ID_FIELDS = ["ch", "version", "season", "year", "day", "dow", "segment", "bin_s", "author", "target",
             "intent", "id", "merkmal", "spelling", "bucket", "first_word", "label", "word", "video_id",
             "rank", "subscribers", "title"]


# ---------- which paths feed a headline ----------

def _statements(code):
    """Split JS into rough statements at ';' and newlines that end a line at bracket depth 0."""
    out, buf, depth, quote = [], [], 0, None
    i = 0
    while i < len(code):
        c = code[i]
        buf.append(c)
        if quote:
            if c == "\\":
                buf.append(code[i + 1:i + 2]); i += 1
            elif c == quote:
                quote = None
        elif c in "\"'`":
            quote = c
        elif c in "([{":
            depth += 1
        elif c in ")]}":
            depth -= 1
        elif c == ";" and depth <= 1:
            out.append("".join(buf)); buf = []
        i += 1
    if buf:
        out.append("".join(buf))
    return out


def headline_paths():
    """{fact id: set of path prefixes} that slide headlines read."""
    found = {}
    if not SLIDES.is_dir():
        return found
    for f in sorted(SLIDES.glob("*.js")):
        src = f.read_text(encoding="utf-8")
        # file-level helper functions (herzenHeadline, leader, …), by name
        funcs = {m.group(1): m.start() for m in re.finditer(r"function\s+(\w+)\s*\(", src)}
        def body(name):
            start = funcs[name]
            j = src.index("{", start); depth = 0
            for k in range(j, len(src)):
                depth += src[k] == "{"
                depth -= src[k] == "}"
                if depth == 0:
                    return src[start:k + 1]
            return src[start:]
        # each Deck.slide({ … }) object, cut at its own closing brace (helpers defined between
        # two slides belong to neither)
        blocks = []
        for m0 in re.finditer(r"Deck\.slide\(\{", src):
            j = m0.end() - 1; depth = 0
            for k in range(j, len(src)):
                depth += src[k] == "{"
                depth -= src[k] == "}"
                if depth == 0:
                    blocks.append(src[j:k + 1]); break
        for block in blocks:
            m = re.search(r"\bid:\s*\"([\w-]+)\"", block)
            if not m:
                continue
            sid = m.group(1)
            stmts = _statements(block)
            decl = {}
            for s in stmts:
                for d in re.finditer(r"(?:var|let|const)\s+([\s\S]*)", s):
                    for name in re.findall(r"(?:^|,)\s*(\w+)\s*=", d.group(1)):
                        decl.setdefault(name, []).append(s)
            seeds = [s for s in stmts if re.search(r"headline|question|answer|Headline\(", s)]
            # the slide's own statements, and every file-level function they call (transitively);
            # each function body is read on its own so its ctx.fact("…") aliases stay local
            code, seen, todo, called = [], set(), list(seeds), []
            while todo:
                s = todo.pop()
                if s in seen:
                    continue
                seen.add(s)
                (called if s.lstrip().startswith("function") else code).append(s)
                for ident in set(re.findall(r"\b([A-Za-z_]\w*)\b", s)):
                    for d in decl.get(ident, []):
                        todo.append(d)
                    if ident in funcs:
                        todo.append(body(ident))
            for text in ["\n".join(code)] + called:
                _extract(text, sid, found)
    return found


def _extract(text, sid, found):
    """Fact paths read in one piece of slide code."""
    # aliases: x = ctx.fact("id") / ctx.fact(); v = x.values / ctx.fact().values
    alias = {"fact": sid}
    for a, fid in re.findall(r"(\w+)\s*=\s*ctx\.fact\((?:\"([\w-]+)\")?\)(?!\s*\.)", text):
        alias[a] = fid or sid
    valias = {"val": alias.get("fact", sid)}
    for a, fid in re.findall(r"(\w+)\s*=\s*ctx\.fact\((?:\"([\w-]+)\")?\)\s*\.values\b", text):
        valias[a] = fid or sid
    for a, base in re.findall(r"(\w+)\s*=\s*(\w+)\.values\b", text):
        if base in alias:
            valias[a] = alias[base]

    def add(fid, p):
        # a bare "values" (the whole object handed on) is not a path of its own
        if p != "values":
            found.setdefault(fid, set()).add(p)
    for fid, key, sub in re.findall(r"ctx\.fact\(\"([\w-]+)\"\)\.(\w+)(?:\.(\w+))?", text):
        add(fid, f"values.{sub}" if key == "values" and sub else key)
    for a, fid in alias.items():
        for key, sub in re.findall(rf"\b{a}\.(\w+)(?:\.(\w+))?", text):
            add(fid, f"values.{sub}" if key == "values" and sub else key)
    for a, fid in valias.items():
        for key in re.findall(rf"\b{a}\.(\w+)", text):
            add(fid, f"values.{key}")


# ---------- comparing ----------

def de(x):
    if isinstance(x, bool) or x is None:
        return str(x).lower() if isinstance(x, bool) else "–"
    if isinstance(x, int):
        return f"{x:,}".replace(",", ".")
    if isinstance(x, float):
        s = f"{x:,.4f}".rstrip("0").rstrip(".")
        return s.replace(",", "§").replace(".", ",").replace("§", ".")
    return json.dumps(x, ensure_ascii=False)


def rel(a, b):
    if a == 0:
        return "neu, vorher 0"
    r = (b - a) / abs(a)
    return f"{'+' if r >= 0 else '−'}{abs(r) * 100:.1f} %".replace(".", ",")


def identity(rows_a, rows_b):
    """Smallest set of id fields that is unique in both lists."""
    rows = rows_a + rows_b
    present = [f for f in ID_FIELDS if rows and all(isinstance(r, dict) and f in r for r in rows)]
    for k in range(1, min(4, len(present)) + 1):
        for combo in itertools.combinations(present, k):
            ka = [tuple(r[c] for c in combo) for r in rows_a]
            kb = [tuple(r[c] for c in combo) for r in rows_b]
            if len(set(ka)) == len(ka) and len(set(kb)) == len(kb):
                return combo
    return None


def label(combo, row):
    return ",".join(f"{c}={row[c]}" for c in combo)


def walk(a, b, path, out):
    """Collect (path, old, new) for every changed scalar; lists of rows are matched by identity."""
    if isinstance(a, dict) and isinstance(b, dict):
        for k in list(a) + [k for k in b if k not in a]:
            walk(a.get(k, _MISSING), b.get(k, _MISSING), f"{path}.{k}" if path else k, out)
    elif isinstance(a, list) and isinstance(b, list):
        if (a and isinstance(a[0], dict)) or (b and isinstance(b[0], dict)):
            combo = identity(a, b)
            if combo is None:
                for i in range(max(len(a), len(b))):
                    walk(a[i] if i < len(a) else _MISSING, b[i] if i < len(b) else _MISSING, f"{path}[{i}]", out)
                return
            ia = {tuple(r[c] for c in combo): r for r in a}
            ib = {tuple(r[c] for c in combo): r for r in b}
            for key in list(ia) + [k for k in ib if k not in ia]:
                row = ia.get(key) or ib.get(key)
                walk(ia.get(key, _MISSING), ib.get(key, _MISSING), f"{path}[{label(combo, row)}]", out)
        elif all(isinstance(x, (int, float)) for x in a + b) and len(a) + len(b) > 50:
            if len(a) != len(b) or sum(a) != sum(b):
                out.append((f"{path} (Summe)", sum(a), sum(b)))
        elif any(isinstance(x, list) for x in a + b) or len(a) + len(b) > 50:
            if a != b:
                out.append((f"{path} (Einträge)", len(a), len(b)))
        elif a != b:
            out.append((path, a, b))
    elif a is _MISSING or b is _MISSING:
        if isinstance(a, (dict, list)) or isinstance(b, (dict, list)):
            out.append((path, "vorhanden" if a is not _MISSING else "fehlt", "vorhanden" if b is not _MISSING else "fehlt"))
        else:
            out.append((path, None if a is _MISSING else a, None if b is _MISSING else b))
    elif a != b:
        out.append((path, a, b))


class _Missing:
    pass


_MISSING = _Missing()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("alt"); ap.add_argument("neu")
    ap.add_argument("--nur-ueberschriften", action="store_true")
    ap.add_argument("--schwelle", type=float, default=0.0, help="relative change below which numbers are hidden")
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    old = json.load(open(a.alt, encoding="utf-8"))
    new = json.load(open(a.neu, encoding="utf-8"))
    hp = headline_paths()

    mo, mn = old.get("meta", {}), new.get("meta", {})
    print(f"deck-data: ALT Stand {mo.get('snapshot_label', '?')} → NEU Stand {mn.get('snapshot_label', '?')}")
    for k in ("channels_visible", "source"):
        if mo.get(k) != mn.get(k):
            print(f"  meta.{k}: {de(mo.get(k))} → {de(mn.get(k))}")
    if mo.get("channel_order") != mn.get("channel_order"):
        print("  !! meta.channel_order hat sich geändert (Kanäle dazu oder weg): prüfen, anwesend.json und Muster passen sonst nicht")

    fo, fn = old.get("facts", {}), new.get("facts", {})
    for fid in sorted(set(fo) - set(fn)):
        print(f"  Fakt entfällt: {fid}")
    for fid in sorted(set(fn) - set(fo)):
        print(f"  Fakt neu: {fid}")

    blocks, flagged = [], []
    for fid in sorted(set(fo) & set(fn)):
        out = []
        walk(fo[fid], fn[fid], "", out)
        prefixes = hp.get(fid, set())
        lines, hit = [], False
        for path, x, y in out:
            if path in ("sql", "method"):
                lines.append(("  ", f"{path}: geändert"))
                continue
            top = re.split(r"[.\[]", path, maxsplit=1)[0]
            sub = path.split("[")[0]
            is_head = any(sub == p or sub.startswith(p + ".") or (top == p) for p in prefixes)
            num = isinstance(x, (int, float)) and isinstance(y, (int, float)) and not isinstance(x, bool) and not isinstance(y, bool)
            if num and not is_head and x != 0 and abs((y - x) / x) < a.schwelle:
                continue
            if a.nur_ueberschriften and not is_head:
                continue
            hit |= is_head
            change = f"{de(x)} → {de(y)}" + (f" ({rel(x, y)})" if num else "")
            lines.append(("!!" if is_head else "  ", f"{path}: {change}"))
        if lines:
            blocks.append((fid, hit, lines))
            if hit:
                flagged.append(fid)

    if flagged:
        print(f"\nÜberschriften betroffen ({len(flagged)}): " + ", ".join(flagged))
    print(f"Fakten mit Änderungen: {len(blocks)} von {len(set(fo) & set(fn))}\n")
    for fid, hit, lines in blocks:
        print(f"== {fid}" + ("  [Überschrift]" if hit else ""))
        for mark, text in lines:
            print(f"   {mark} {text}")
    if not blocks:
        print("Keine Änderungen.")


if __name__ == "__main__":
    main()
