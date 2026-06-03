"""Build a self-contained HTML viewer for phrases_report.json."""
from __future__ import annotations

import html
import json
from pathlib import Path


def main() -> None:
    data = json.loads(Path("phrases_report.json").read_text(encoding="utf-8"))
    payload = json.dumps(data, ensure_ascii=False)

    html_doc = """<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>Jan Pörtner — Phrasen-Report</title>
<style>
  :root {
    --bg: #0f1115;
    --panel: #171a21;
    --panel-2: #1f232c;
    --text: #e8ecf1;
    --muted: #8b95a5;
    --accent: #f5a524;
    --accent-2: #4cc9f0;
    --border: #2a2f3a;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font: 15px/1.45 -apple-system, "Segoe UI", system-ui, sans-serif;
  }
  header {
    padding: 24px 28px 12px;
    border-bottom: 1px solid var(--border);
  }
  header h1 { margin: 0 0 4px; font-size: 22px; }
  header .meta { color: var(--muted); font-size: 13px; }
  nav {
    position: sticky; top: 0; z-index: 10;
    background: var(--bg);
    border-bottom: 1px solid var(--border);
    padding: 10px 28px;
    display: flex; flex-wrap: wrap; gap: 6px;
  }
  nav button {
    background: var(--panel); color: var(--text);
    border: 1px solid var(--border); border-radius: 999px;
    padding: 6px 14px; cursor: pointer; font-size: 13px;
  }
  nav button.active {
    background: var(--accent); color: #1a1a1a; border-color: var(--accent);
    font-weight: 600;
  }
  main { padding: 24px 28px 80px; max-width: 1400px; }
  section { display: none; }
  section.active { display: block; }
  section h2 { margin: 0 0 14px; font-size: 18px; color: var(--accent-2); }
  section .hint { color: var(--muted); font-size: 13px; margin: 0 0 18px; }

  /* cloud: phrase size scales with count */
  .cloud {
    display: flex; flex-wrap: wrap; gap: 6px 14px;
    align-items: baseline; line-height: 1.5;
  }
  .cloud .item {
    display: inline-flex; align-items: baseline; gap: 6px;
    padding: 4px 10px; border-radius: 8px;
    background: var(--panel); border: 1px solid var(--border);
    transition: transform .1s ease, background .1s ease;
  }
  .cloud .item:hover { background: var(--panel-2); transform: translateY(-1px); }
  .cloud .item .count { color: var(--muted); font-size: 11px; }
  .cloud .item .vids { color: var(--accent); font-size: 10px; }

  /* bar list: count shown as horizontal bar */
  .bars { display: grid; gap: 4px; }
  .bar {
    display: grid;
    grid-template-columns: 56px 1fr 60px;
    align-items: center; gap: 10px;
    padding: 6px 10px; border-radius: 6px;
    background: var(--panel); border: 1px solid var(--border);
  }
  .bar .num { color: var(--accent); font-variant-numeric: tabular-nums; font-weight: 600; text-align: right; font-size: 13px; }
  .bar .label { font-size: 14px; }
  .bar .vid { color: var(--muted); font-size: 11px; text-align: right; }
  .bar .track {
    grid-column: 1 / -1;
    height: 3px; background: linear-gradient(90deg, var(--accent), var(--accent-2));
    border-radius: 2px; margin-top: 2px;
  }
  .grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(420px, 1fr)); gap: 24px; }
</style>
</head>
<body>
<header>
  <h1>Jan Pörtner — Phrasen-Report</h1>
  <div class="meta" id="meta"></div>
</header>
<nav id="nav"></nav>
<main id="main"></main>

<script>
const DATA = __PAYLOAD__;

const TABS = [
  { id: 'words',    label: 'Wörter' },
  { id: 'n2',       label: '2-Gramme' },
  { id: 'n3',       label: '3-Gramme' },
  { id: 'n4',       label: '4-Gramme' },
  { id: 'n5',       label: '5-Gramme' },
  { id: 'n6',       label: '6-Gramme' },
  { id: 'openers',  label: 'Intros' },
  { id: 'closers',  label: 'Outros' },
];

document.getElementById('meta').textContent =
  `${DATA.video_count} Videos · ${DATA.total_words.toLocaleString('de-DE')} Wörter analysiert`;

const nav = document.getElementById('nav');
const main = document.getElementById('main');

TABS.forEach((t, i) => {
  const b = document.createElement('button');
  b.textContent = t.label;
  b.dataset.tab = t.id;
  if (i === 0) b.classList.add('active');
  b.onclick = () => {
    document.querySelectorAll('nav button').forEach(x => x.classList.remove('active'));
    document.querySelectorAll('section').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    document.getElementById('sec-' + t.id).classList.add('active');
  };
  nav.appendChild(b);
});

function makeSection(id, title, hint) {
  const s = document.createElement('section');
  s.id = 'sec-' + id;
  if (id === 'words') s.classList.add('active');
  const h = document.createElement('h2'); h.textContent = title; s.appendChild(h);
  if (hint) {
    const p = document.createElement('p'); p.className = 'hint'; p.textContent = hint;
    s.appendChild(p);
  }
  main.appendChild(s);
  return s;
}

// ---- words: cloud sized by sqrt(count) ----
{
  const sec = makeSection('words', 'Top Inhaltswörter', 'Schriftgröße ∝ √Häufigkeit. Stoppwörter ausgeschlossen.');
  const cloud = document.createElement('div'); cloud.className = 'cloud';
  const max = DATA.top_content_words[0][1];
  DATA.top_content_words.forEach(([word, count]) => {
    const size = 12 + 28 * Math.sqrt(count / max);
    const item = document.createElement('span');
    item.className = 'item';
    item.style.fontSize = size.toFixed(1) + 'px';
    item.innerHTML = `<span>${escape(word)}</span><span class="count">${count}</span>`;
    cloud.appendChild(item);
  });
  sec.appendChild(cloud);
}

// ---- n-grams: bars ----
[2,3,4,5,6].forEach(n => {
  const list = DATA.ngrams[n] || [];
  const sec = makeSection('n' + n, `Top ${n}-Gramme`, 'Sortiert nach Gesamthäufigkeit. „× Videos" = in wie vielen Videos die Phrase vorkommt.');
  const wrap = document.createElement('div'); wrap.className = 'bars';
  const max = list[0]?.count || 1;
  list.slice(0, 60).forEach(({phrase, count, videos}) => {
    const row = document.createElement('div'); row.className = 'bar';
    const pct = (count / max) * 100;
    row.innerHTML = `
      <div class="num">${count}</div>
      <div class="label">${escape(phrase)}</div>
      <div class="vid">${videos} vids</div>
      <div class="track" style="width:${pct.toFixed(1)}%"></div>
    `;
    wrap.appendChild(row);
  });
  sec.appendChild(wrap);
});

// ---- openers / closers ----
function makeListSection(id, title, hint, ngrams, verbatim) {
  const sec = makeSection(id, title, hint);
  const grid = document.createElement('div'); grid.className = 'grid2';

  const left = document.createElement('div');
  const lh = document.createElement('h3'); lh.textContent = 'Wiederkehrende Phrasen (n-Gramme)';
  lh.style.fontSize = '14px'; lh.style.color = 'var(--muted)'; lh.style.margin = '0 0 8px';
  left.appendChild(lh);
  const lwrap = document.createElement('div'); lwrap.className = 'bars';
  const lmax = ngrams[0]?.count || 1;
  ngrams.slice(0, 40).forEach(({phrase, count}) => {
    const row = document.createElement('div'); row.className = 'bar';
    row.innerHTML = `
      <div class="num">${count}</div>
      <div class="label">${escape(phrase)}</div>
      <div class="vid"></div>
      <div class="track" style="width:${(count/lmax*100).toFixed(1)}%"></div>
    `;
    lwrap.appendChild(row);
  });
  left.appendChild(lwrap);

  const right = document.createElement('div');
  const rh = document.createElement('h3'); rh.textContent = 'Wörtliche Wiederholungen';
  rh.style.fontSize = '14px'; rh.style.color = 'var(--muted)'; rh.style.margin = '0 0 8px';
  right.appendChild(rh);
  const rwrap = document.createElement('div'); rwrap.className = 'bars';
  const rmax = verbatim[0]?.[1] || 1;
  verbatim.slice(0, 30).forEach(([phrase, count]) => {
    const row = document.createElement('div'); row.className = 'bar';
    row.innerHTML = `
      <div class="num">${count}</div>
      <div class="label">${escape(phrase)}</div>
      <div class="vid"></div>
      <div class="track" style="width:${(count/rmax*100).toFixed(1)}%"></div>
    `;
    rwrap.appendChild(row);
  });
  right.appendChild(rwrap);

  grid.append(left, right);
  sec.appendChild(grid);
}

makeListSection('openers', 'Intros (erste 8–15 s)', 'Was sagt Jan in den ersten Sekunden?',
  DATA.opener_ngrams, DATA.verbatim_openers);
makeListSection('closers', 'Outros (letzte 12–15 s)', 'Wie endet ein Video typischerweise?',
  DATA.closer_ngrams, DATA.verbatim_closers);

function escape(s) {
  return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}
</script>
</body>
</html>
"""
    out = html_doc.replace("__PAYLOAD__", payload)
    Path("phrases_report.html").write_text(out, encoding="utf-8")
    print("[*] Wrote phrases_report.html")


if __name__ == "__main__":
    main()
