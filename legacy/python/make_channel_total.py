"""Channel-wide aggregate text analysis across all transcripts in a folder.

Usage:
    python make_channel_total.py --transcripts-dir flotomation/transcripts --out-dir flotomation --title "Flotomation"

Writes:
    <out-dir>/total_report.html
"""
from __future__ import annotations

import argparse
import html
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from analyze_phrases import STOPWORDS, head_text, is_substantive, ngrams, tail_text, tokenize  # noqa: E402
from make_single_report import full_text, fmt_ts  # noqa: E402


SENTENCE_END = re.compile(r"[.!?]+")
FILLERS = {"äh", "ähm", "ah", "ähh", "ehm", "öh", "öhm", "hm", "hmm", "halt", "eben", "mal", "wohl", "ja", "so", "also", "quasi"}


def normalize_phrase(text: str, max_words: int = 12) -> str:
    return " ".join(tokenize(text)[:max_words])


def load_all(folder: Path) -> list[dict]:
    EXCLUDE = {"_index", "_failed"}
    out: list[dict] = []
    for f in sorted(folder.glob("*.json")):
        if f.stem in EXCLUDE:
            continue
        try:
            data = json.loads(f.read_text(encoding="utf-8"))
        except Exception:
            continue
        if "segments" not in data:
            continue
        out.append(data)
    return out


def build(transcripts: list[dict]) -> dict:
    per_video = []
    word_counts = Counter()
    word_video_sets: dict[str, set] = defaultdict(set)

    phrase_counters: dict[int, Counter] = {n: Counter() for n in range(2, 7)}
    phrase_video_sets: dict[int, dict[tuple, set]] = {n: {} for n in range(2, 7)}

    opener_counter = Counter()
    closer_counter = Counter()
    opener_ngrams = Counter()
    closer_ngrams = Counter()

    filler_total = Counter()

    for t in transcripts:
        vid = t["video_id"]
        text = full_text(t)
        tokens = tokenize(text)
        sentences = [s.strip() for s in SENTENCE_END.split(text) if s.strip()]
        segments = t["segments"]
        last = segments[-1] if segments else {"start": 0, "duration": 0}
        duration = (last.get("start") or 0) + (last.get("duration") or 0)
        minutes = duration / 60.0 if duration else 1

        word_counts.update(tokens)
        for w in set(tokens):
            word_video_sets[w].add(vid)

        for n in range(2, 7):
            for ng in ngrams(tokens, n):
                if not is_substantive(ng):
                    continue
                phrase_counters[n][ng] += 1
                phrase_video_sets[n].setdefault(ng, set()).add(vid)

        op = normalize_phrase(head_text(t, 15.0), 15)
        cl = normalize_phrase(tail_text(t, 15.0), 15)
        if op:
            opener_counter[op] += 1
        if cl:
            closer_counter[cl] += 1

        for n in (3, 4, 5):
            for ng in ngrams(tokenize(head_text(t, 8.0)), n):
                opener_ngrams[ng] += 1
            for ng in ngrams(tokenize(tail_text(t, 12.0)), n):
                closer_ngrams[ng] += 1

        for w in tokens:
            if w in FILLERS:
                filler_total[w] += 1

        per_video.append({
            "id": vid,
            "title": t.get("title") or vid,
            "url": t.get("url") or f"https://www.youtube.com/watch?v={vid}",
            "duration": duration,
            "duration_human": fmt_ts(duration),
            "words": len(tokens),
            "unique": len(set(tokens)),
            "ttr": round(len(set(tokens)) / len(tokens), 3) if tokens else 0,
            "wpm": round(len(tokens) / minutes, 1) if minutes else 0,
            "sentences": len(sentences),
            "avg_sent_len": round(sum(len(s.split()) for s in sentences) / len(sentences), 1) if sentences else 0,
            "lang": t.get("lang"),
        })

    content_words = Counter({w: c for w, c in word_counts.items() if w not in STOPWORDS and len(w) > 2})

    top_content = []
    for w, c in content_words.most_common(120):
        top_content.append({"word": w, "count": c, "videos": len(word_video_sets[w])})

    ngram_rows: dict[int, list[dict]] = {}
    for n in range(2, 7):
        scored = sorted(
            phrase_counters[n].items(),
            key=lambda kv: (len(phrase_video_sets[n][kv[0]]), kv[1]),
            reverse=True,
        )
        rows = []
        for ng, c in scored:
            videos = len(phrase_video_sets[n][ng])
            if videos < 2 and n > 2:
                continue
            rows.append({"phrase": " ".join(ng), "count": c, "videos": videos})
            if len(rows) >= 60:
                break
        ngram_rows[n] = rows

    total_words = sum(word_counts.values())
    total_duration = sum(v["duration"] for v in per_video)
    overall_unique = sum(1 for _ in word_counts)

    return {
        "video_count": len(transcripts),
        "total_words": total_words,
        "total_duration": total_duration,
        "total_duration_human": fmt_ts(total_duration),
        "overall_unique": overall_unique,
        "avg_wpm": round(total_words / (total_duration / 60), 1) if total_duration else 0,
        "per_video": per_video,
        "top_content_words": top_content,
        "ngrams": ngram_rows,
        "opener_ngrams": [{"phrase": " ".join(ng), "count": c} for ng, c in opener_ngrams.most_common(40) if c >= 2],
        "closer_ngrams": [{"phrase": " ".join(ng), "count": c} for ng, c in closer_ngrams.most_common(40) if c >= 2],
        "verbatim_openers": [[p, c] for p, c in opener_counter.most_common(20) if c >= 2],
        "verbatim_closers": [[p, c] for p, c in closer_counter.most_common(20) if c >= 2],
        "fillers": filler_total.most_common(20),
    }


HTML_TEMPLATE = """<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>__CHANNEL__ — Gesamtanalyse</title>
<style>
  :root {
    --bg: #0f1115; --panel: #171a21; --panel-2: #1f232c;
    --text: #e8ecf1; --muted: #8b95a5;
    --accent: #f5a524; --accent-2: #4cc9f0; --border: #2a2f3a;
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text);
    font: 15px/1.45 -apple-system, "Segoe UI", system-ui, sans-serif; }
  header { padding: 26px 32px 14px; border-bottom: 1px solid var(--border); }
  header h1 { margin: 0 0 4px; font-size: 24px; }
  header .meta { color: var(--muted); font-size: 13px; }
  header a { color: var(--accent-2); text-decoration: none; }
  header a:hover { text-decoration: underline; }

  .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: 10px; padding: 18px 32px; border-bottom: 1px solid var(--border); }
  .stat { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 10px 14px; }
  .stat .v { font-size: 20px; font-weight: 600; color: var(--accent); }
  .stat .l { font-size: 12px; color: var(--muted); margin-top: 2px; }

  nav { position: sticky; top: 0; z-index: 10; background: var(--bg);
    border-bottom: 1px solid var(--border); padding: 10px 32px;
    display: flex; flex-wrap: wrap; gap: 6px; }
  nav button { background: var(--panel); color: var(--text);
    border: 1px solid var(--border); border-radius: 999px;
    padding: 6px 14px; cursor: pointer; font-size: 13px; }
  nav button.active { background: var(--accent); color: #1a1a1a;
    border-color: var(--accent); font-weight: 600; }

  main { padding: 24px 32px 80px; max-width: 1400px; }
  section { display: none; }
  section.active { display: block; }
  section h2 { margin: 0 0 14px; font-size: 18px; color: var(--accent-2); }
  section .hint { color: var(--muted); font-size: 13px; margin: 0 0 18px; }

  .cloud { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: baseline; line-height: 1.5; }
  .cloud .item { display: inline-flex; align-items: baseline; gap: 6px;
    padding: 4px 10px; border-radius: 8px;
    background: var(--panel); border: 1px solid var(--border); }
  .cloud .item .count { color: var(--muted); font-size: 11px; }
  .cloud .item .vids { color: var(--accent); font-size: 10px; }

  .bars { display: grid; gap: 4px; }
  .bar { display: grid; grid-template-columns: 56px 1fr 70px;
    align-items: center; gap: 10px; padding: 6px 10px; border-radius: 6px;
    background: var(--panel); border: 1px solid var(--border); }
  .bar .num { color: var(--accent); font-variant-numeric: tabular-nums; font-weight: 600; text-align: right; font-size: 13px; }
  .bar .label { font-size: 14px; }
  .bar .vid { color: var(--muted); font-size: 11px; text-align: right; }
  .bar .track { grid-column: 1 / -1; height: 3px;
    background: linear-gradient(90deg, var(--accent), var(--accent-2));
    border-radius: 2px; margin-top: 2px; }

  table.cmp { width: 100%; border-collapse: collapse; }
  table.cmp th, table.cmp td {
    padding: 8px 10px; border-bottom: 1px solid var(--border);
    text-align: right; font-variant-numeric: tabular-nums; font-size: 13px;
  }
  table.cmp th { background: var(--panel); color: var(--muted); font-weight: 500;
    cursor: pointer; user-select: none; position: sticky; top: 50px; }
  table.cmp th.sorted { color: var(--accent); }
  table.cmp td.t, table.cmp th.t { text-align: left; }
  table.cmp td.t a { color: var(--accent-2); text-decoration: none; font-size: 12px; }
  table.cmp tr:hover td { background: var(--panel-2); }

  .quote { background: var(--panel); border-left: 3px solid var(--accent);
    padding: 12px 16px; border-radius: 6px; margin: 0 0 8px;
    font-size: 13px; line-height: 1.5; }
  .quote .q-meta { color: var(--muted); font-size: 11px; margin-bottom: 4px;
    text-transform: uppercase; letter-spacing: .5px; }

  .grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(420px, 1fr)); gap: 24px; }
</style>
</head>
<body>
<header>
  <h1>__CHANNEL__ — Gesamtanalyse</h1>
  <div class="meta">
    <a href="index.html">← Übersicht</a>
    · __VIDEO_COUNT__ Videos
    · __TOTAL_WORDS__ Wörter
    · __OVERALL_UNIQUE__ unique
    · gesamt __DURATION__
  </div>
</header>

<div class="stats" id="stats"></div>
<nav id="nav"></nav>
<main id="main"></main>

<script>
const DATA = __PAYLOAD__;

const STAT_CARDS = [
  { v: DATA.video_count, l: 'Videos' },
  { v: DATA.total_words.toLocaleString('de-DE'), l: 'Wörter gesamt' },
  { v: DATA.overall_unique.toLocaleString('de-DE'), l: 'Unique Wörter' },
  { v: DATA.avg_wpm.toFixed(0), l: 'Ø Wörter/Min' },
  { v: DATA.total_duration_human, l: 'Gesamt-Dauer' },
];
const statsEl = document.getElementById('stats');
STAT_CARDS.forEach(s => {
  const d = document.createElement('div'); d.className = 'stat';
  d.innerHTML = `<div class="v">${s.v}</div><div class="l">${s.l}</div>`;
  statsEl.appendChild(d);
});

const TABS = [
  { id: 'cmp',     label: 'Video-Vergleich' },
  { id: 'words',   label: 'Aggregat Wörter' },
  { id: 'reach',   label: 'Wort-Reichweite' },
  { id: 'n2',      label: '2-Gramme' },
  { id: 'n3',      label: '3-Gramme' },
  { id: 'n4',      label: '4-Gramme' },
  { id: 'n5',      label: '5-Gramme' },
  { id: 'n6',      label: '6-Gramme' },
  { id: 'frame',   label: 'Intro / Outro' },
  { id: 'fillers', label: 'Füllwörter' },
];

const nav = document.getElementById('nav');
const main = document.getElementById('main');
TABS.forEach((t, i) => {
  const b = document.createElement('button');
  b.textContent = t.label;
  if (i === 0) b.classList.add('active');
  b.onclick = () => {
    document.querySelectorAll('nav button').forEach(x => x.classList.remove('active'));
    document.querySelectorAll('section').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    document.getElementById('sec-' + t.id).classList.add('active');
  };
  nav.appendChild(b);
});

function makeSection(id, title, hint, active=false) {
  const s = document.createElement('section');
  s.id = 'sec-' + id;
  if (active) s.classList.add('active');
  const h = document.createElement('h2'); h.textContent = title; s.appendChild(h);
  if (hint) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = hint; s.appendChild(p); }
  main.appendChild(s);
  return s;
}
function escape(s) { return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

// ---- video comparison table ----
{
  const sec = makeSection('cmp', 'Video-Vergleich', 'Klick auf eine Spalte zum Sortieren. Klick auf den Titel öffnet den Pro-Video Report.', true);
  const COLS = [
    { k: 'title',     l: 'Titel', t: true },
    { k: 'duration',  l: 'Dauer',     fmt: (v, r) => r.duration_human },
    { k: 'words',     l: 'Wörter',    fmt: v => v.toLocaleString('de-DE') },
    { k: 'unique',    l: 'Unique',    fmt: v => v.toLocaleString('de-DE') },
    { k: 'ttr',       l: 'TTR',       fmt: v => v.toFixed(3) },
    { k: 'wpm',       l: 'wpm',       fmt: v => v.toFixed(0) },
    { k: 'sentences', l: 'Sätze',     fmt: v => v.toLocaleString('de-DE') },
    { k: 'avg_sent_len', l: 'Ø Wörter/Satz', fmt: v => v.toFixed(1) },
  ];
  const table = document.createElement('table'); table.className = 'cmp';
  const thead = document.createElement('thead');
  const trh = document.createElement('tr');
  COLS.forEach(c => {
    const th = document.createElement('th');
    th.textContent = c.l;
    if (c.t) th.className = 't';
    th.dataset.k = c.k;
    th.onclick = () => sortBy(c.k);
    trh.appendChild(th);
  });
  thead.appendChild(trh); table.appendChild(thead);
  const tbody = document.createElement('tbody');
  table.appendChild(tbody);
  sec.appendChild(table);

  let sortKey = 'duration', sortDesc = true;
  function sortBy(k) {
    if (sortKey === k) sortDesc = !sortDesc;
    else { sortKey = k; sortDesc = true; }
    render();
  }
  function render() {
    document.querySelectorAll('table.cmp th').forEach(th => th.classList.toggle('sorted', th.dataset.k === sortKey));
    const rows = DATA.per_video.slice().sort((a, b) => {
      const va = a[sortKey], vb = b[sortKey];
      if (typeof va === 'string') return sortDesc ? vb.localeCompare(va) : va.localeCompare(vb);
      return sortDesc ? vb - va : va - vb;
    });
    tbody.innerHTML = '';
    rows.forEach(r => {
      const tr = document.createElement('tr');
      COLS.forEach(c => {
        const td = document.createElement('td');
        if (c.t) {
          td.className = 't';
          td.innerHTML = `<div>${escape(r.title)}</div><a href="single_report_${escape(r.id)}.html">Report</a> · <a href="${escape(r.url)}" target="_blank">YouTube</a>`;
        } else {
          td.textContent = c.fmt ? c.fmt(r[c.k], r) : r[c.k];
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }
  render();
}

// ---- words cloud ----
{
  const sec = makeSection('words', 'Top Inhaltswörter (aggregiert)', 'Schriftgröße ∝ √Häufigkeit. Stoppwörter & Worte ≤ 2 Zeichen ausgeschlossen.');
  const cloud = document.createElement('div'); cloud.className = 'cloud';
  const max = DATA.top_content_words[0]?.count || 1;
  DATA.top_content_words.forEach(item => {
    const size = 12 + 28 * Math.sqrt(item.count / max);
    const el = document.createElement('span'); el.className = 'item';
    el.style.fontSize = size.toFixed(1) + 'px';
    el.innerHTML = `<span>${escape(item.word)}</span><span class="count">${item.count}</span><span class="vids">${item.videos} vids</span>`;
    cloud.appendChild(el);
  });
  sec.appendChild(cloud);
}

// ---- word reach (in how many videos) ----
{
  const sec = makeSection('reach', 'Wort-Reichweite', 'Wörter sortiert nach: in wie vielen Videos sie vorkommen, dann Häufigkeit.');
  const items = DATA.top_content_words.slice().sort((a, b) => (b.videos - a.videos) || (b.count - a.count)).slice(0, 60);
  const wrap = document.createElement('div'); wrap.className = 'bars';
  const max = items[0]?.count || 1;
  items.forEach(it => {
    const row = document.createElement('div'); row.className = 'bar';
    row.innerHTML = `
      <div class="num">${it.count}</div>
      <div class="label">${escape(it.word)}</div>
      <div class="vid">${it.videos} / ${DATA.video_count} vids</div>
      <div class="track" style="width:${(it.count/max*100).toFixed(1)}%"></div>
    `;
    wrap.appendChild(row);
  });
  sec.appendChild(wrap);
}

// ---- n-grams ----
[2,3,4,5,6].forEach(n => {
  const list = DATA.ngrams[n] || [];
  const sec = makeSection('n' + n, `Top ${n}-Gramme`,
    list.length ? 'Sortiert nach Anzahl Videos, dann Gesamthäufigkeit.' : 'Keine wiederkehrenden Phrasen.');
  if (!list.length) return;
  const wrap = document.createElement('div'); wrap.className = 'bars';
  const max = list[0].count;
  list.forEach(r => {
    const row = document.createElement('div'); row.className = 'bar';
    row.innerHTML = `
      <div class="num">${r.count}</div>
      <div class="label">${escape(r.phrase)}</div>
      <div class="vid">${r.videos} / ${DATA.video_count} vids</div>
      <div class="track" style="width:${(r.count/max*100).toFixed(1)}%"></div>
    `;
    wrap.appendChild(row);
  });
  sec.appendChild(wrap);
});

// ---- intro / outro ----
{
  const sec = makeSection('frame', 'Intros & Outros', 'Wiederkehrende Phrasen am Anfang/Ende und wörtliche Wiederholungen.');
  const grid = document.createElement('div'); grid.className = 'grid2';

  function side(title, ngs, verbatim) {
    const col = document.createElement('div');
    const h = document.createElement('h3'); h.textContent = title;
    h.style.cssText = 'font-size:14px;color:var(--muted);margin:0 0 8px;font-weight:500;';
    col.appendChild(h);

    if (ngs.length) {
      const wrap = document.createElement('div'); wrap.className = 'bars';
      const max = ngs[0].count;
      ngs.forEach(r => {
        const row = document.createElement('div'); row.className = 'bar';
        row.innerHTML = `<div class="num">${r.count}</div><div class="label">${escape(r.phrase)}</div><div class="vid"></div><div class="track" style="width:${(r.count/max*100).toFixed(1)}%"></div>`;
        wrap.appendChild(row);
      });
      col.appendChild(wrap);
    } else {
      const p = document.createElement('p'); p.className = 'hint'; p.textContent = 'Keine wiederkehrenden Phrasen.';
      col.appendChild(p);
    }

    if (verbatim.length) {
      const vh = document.createElement('h3'); vh.textContent = 'Wörtliche Wiederholungen';
      vh.style.cssText = 'font-size:13px;color:var(--muted);margin:14px 0 6px;font-weight:500;';
      col.appendChild(vh);
      verbatim.forEach(([phrase, count]) => {
        const q = document.createElement('div'); q.className = 'quote';
        q.innerHTML = `<div class="q-meta">${count}× wiederholt</div>${escape(phrase)}`;
        col.appendChild(q);
      });
    }
    return col;
  }

  grid.append(
    side('Intros (n-Gramme, erste 8 s)', DATA.opener_ngrams, DATA.verbatim_openers),
    side('Outros (n-Gramme, letzte 12 s)', DATA.closer_ngrams, DATA.verbatim_closers),
  );
  sec.appendChild(grid);
}

// ---- fillers ----
{
  const sec = makeSection('fillers', 'Füllwörter (aggregiert)', 'Über alle Videos summiert.');
  if (!DATA.fillers.length) {
    const p = document.createElement('p'); p.className = 'hint'; p.textContent = 'Keine erkannt.';
    sec.appendChild(p);
  } else {
    const wrap = document.createElement('div'); wrap.className = 'bars';
    const max = DATA.fillers[0][1];
    DATA.fillers.forEach(([w, c]) => {
      const row = document.createElement('div'); row.className = 'bar';
      row.innerHTML = `<div class="num">${c}</div><div class="label">${escape(w)}</div><div class="vid"></div><div class="track" style="width:${(c/max*100).toFixed(1)}%"></div>`;
      wrap.appendChild(row);
    });
    sec.appendChild(wrap);
  }
}
</script>
</body>
</html>
"""


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--transcripts-dir", required=True)
    p.add_argument("--out-dir", required=True)
    p.add_argument("--title", default="Channel")
    args = p.parse_args()

    transcripts = load_all(Path(args.transcripts_dir))
    if not transcripts:
        print("[!] No transcripts found")
        return
    report = build(transcripts)

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    payload = {**report, "ngrams": {str(n): rows for n, rows in report["ngrams"].items()}}
    out = (
        HTML_TEMPLATE
        .replace("__PAYLOAD__", json.dumps(payload, ensure_ascii=False))
        .replace("__CHANNEL__", html.escape(args.title))
        .replace("__VIDEO_COUNT__", str(report["video_count"]))
        .replace("__TOTAL_WORDS__", f"{report['total_words']:,}")
        .replace("__OVERALL_UNIQUE__", f"{report['overall_unique']:,}")
        .replace("__DURATION__", html.escape(report["total_duration_human"]))
    )
    out_path = out_dir / "total_report.html"
    out_path.write_text(out, encoding="utf-8")
    print(f"[*] Wrote {out_path} ({report['video_count']} videos, {report['total_words']:,} words)")


if __name__ == "__main__":
    main()
