"""Build a single-video text-analysis HTML for one transcript.

Usage:
    python make_single_report.py <video_id>

Writes:
    single_report_<video_id>.html
"""
from __future__ import annotations

import html
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from analyze_phrases import (  # noqa: E402
    STOPWORDS,
    head_text,
    is_substantive,
    ngrams,
    tail_text,
    tokenize,
)


def full_text(transcript: dict) -> str:
    return " ".join((s.get("text") or "").strip() for s in transcript["segments"])


def fmt_ts(seconds: float) -> str:
    h, rem = divmod(int(seconds), 3600)
    m, s = divmod(rem, 60)
    return f"{h:d}:{m:02d}:{s:02d}" if h else f"{m:d}:{s:02d}"


SENTENCE_END = re.compile(r"[.!?]+")
WORD_RE = re.compile(r"[a-zäöüß']+", re.IGNORECASE)


def tokens_with_time(segments: list[dict]) -> list[tuple[str, float]]:
    """Return [(token, start_seconds), ...] approximating per-word timestamps.

    YouTube captions don't give per-word timing, so we distribute the segment's
    tokens evenly across its duration.
    """
    out: list[tuple[str, float]] = []
    for seg in segments:
        text = seg.get("text") or ""
        start = seg.get("start") or 0.0
        dur = seg.get("duration") or 0.0
        words = [w.lower() for w in WORD_RE.findall(text)]
        if not words:
            continue
        step = dur / max(len(words), 1)
        for i, w in enumerate(words):
            out.append((w, start + i * step))
    return out


def build_report(video_id: str, transcripts_dir: Path = Path("transcripts")) -> dict:
    src = transcripts_dir / f"{video_id}.json"
    data = json.loads(src.read_text(encoding="utf-8"))
    segments = data["segments"]
    text = full_text(data)
    tokens = tokenize(text)
    timed = tokens_with_time(segments)

    last = segments[-1]
    duration = (last.get("start") or 0) + (last.get("duration") or 0)
    minutes = duration / 60.0

    # Bucket size: aim for ~40 bins so sparklines have detail but stay readable.
    bin_count = 40
    bin_size = duration / bin_count if duration > 0 else 1.0

    def bin_for(t: float) -> int:
        return min(int(t / bin_size), bin_count - 1)

    # Per-word time series
    word_times: dict[str, list[float]] = defaultdict(list)
    word_bins: dict[str, list[int]] = defaultdict(lambda: [0] * bin_count)
    for w, t in timed:
        word_times[w].append(t)
        word_bins[w][bin_for(t)] += 1

    word_counter = Counter(tokens)
    content_words = Counter({w: c for w, c in word_counter.items() if w not in STOPWORDS and len(w) > 2})

    def word_payload(items):
        return [
            {
                "word": w,
                "count": c,
                "bins": word_bins[w],
                "first": word_times[w][0] if word_times[w] else 0,
                "first_human": fmt_ts(word_times[w][0]) if word_times[w] else "0:00",
            }
            for w, c in items
        ]

    top_content = word_payload(content_words.most_common(80))

    FILLERS = {"äh", "ähm", "ah", "ähh", "ehm", "öh", "öhm", "hm", "hmm", "halt", "eben", "mal", "wohl", "ja", "so", "also", "quasi"}
    filler_counter = Counter({w: c for w, c in word_counter.items() if w in FILLERS})
    fillers = word_payload(filler_counter.most_common(20))

    # N-grams with timeline: locate each occurrence's first-token timestamp
    ngram_payload: dict[int, list[dict]] = {}
    for n in range(2, 7):
        counter = Counter()
        bin_map: dict[tuple, list[int]] = defaultdict(lambda: [0] * bin_count)
        first_t: dict[tuple, float] = {}
        for i in range(len(timed) - n + 1):
            ng = tuple(t[0] for t in timed[i:i + n])
            if not is_substantive(ng):
                continue
            t0 = timed[i][1]
            counter[ng] += 1
            bin_map[ng][bin_for(t0)] += 1
            if ng not in first_t:
                first_t[ng] = t0
        rows = []
        for ng, c in counter.most_common(60):
            if c < 2:
                continue
            rows.append({
                "phrase": " ".join(ng),
                "count": c,
                "bins": bin_map[ng],
                "first": first_t[ng],
                "first_human": fmt_ts(first_t[ng]),
            })
        ngram_payload[n] = rows

    opener = head_text(data, 15.0).strip()
    closer = tail_text(data, 15.0).strip()

    sentences = [s.strip() for s in SENTENCE_END.split(text) if s.strip()]
    longest = sorted(sentences, key=lambda s: len(s.split()), reverse=True)[:5]

    unique_tokens = len(set(tokens))
    ttr = unique_tokens / len(tokens) if tokens else 0
    wpm = len(tokens) / minutes if minutes else 0

    # Pace over time: tokens per bin → words/min for that bin
    pace_bins = [0] * bin_count
    for _, t in timed:
        pace_bins[bin_for(t)] += 1
    bin_minutes = bin_size / 60.0 if bin_size else 1
    pace_wpm = [round(c / bin_minutes, 1) for c in pace_bins]

    # Cumulative unique vocabulary growth
    seen = set()
    cum_unique = [0] * bin_count
    cum_total = [0] * bin_count
    running_u = 0
    running_t = 0
    bucket_seen: list[set] = [set() for _ in range(bin_count)]
    for w, t in timed:
        b = bin_for(t)
        bucket_seen[b].add(w)
    for i in range(bin_count):
        for w in bucket_seen[i]:
            if w not in seen:
                seen.add(w)
                running_u += 1
        # count total tokens up to and including bin i
        running_t += pace_bins[i]
        cum_unique[i] = running_u
        cum_total[i] = running_t

    # Dominant content word per bin (the "topic" of each chunk)
    bin_word_counts: list[Counter] = [Counter() for _ in range(bin_count)]
    for w, t in timed:
        if w in STOPWORDS or len(w) <= 2:
            continue
        bin_word_counts[bin_for(t)][w] += 1
    topic_per_bin = []
    for i, c in enumerate(bin_word_counts):
        if not c:
            topic_per_bin.append({"word": "", "count": 0, "t": i * bin_size})
            continue
        w, n = c.most_common(1)[0]
        topic_per_bin.append({"word": w, "count": n, "t": i * bin_size})

    # Sentence length distribution
    sent_lens = [len(s.split()) for s in sentences]
    if sent_lens:
        max_len = max(sent_lens)
        # 10 bins from 0..max_len
        hist_bins = 10
        hist = [0] * hist_bins
        for L in sent_lens:
            idx = min(int(L / max_len * hist_bins), hist_bins - 1)
            hist[idx] += 1
        hist_labels = [
            f"{int(i*max_len/hist_bins)+1}-{int((i+1)*max_len/hist_bins)}"
            for i in range(hist_bins)
        ]
    else:
        hist, hist_labels, max_len = [], [], 0

    return {
        "video_id": video_id,
        "title": data.get("title") or video_id,
        "url": data["url"],
        "lang": data.get("lang"),
        "is_generated": data.get("is_generated"),
        "duration_seconds": duration,
        "duration_human": fmt_ts(duration),
        "bin_count": bin_count,
        "bin_size": bin_size,
        "segments": len(segments),
        "total_words": len(tokens),
        "unique_words": unique_tokens,
        "ttr": round(ttr, 3),
        "wpm": round(wpm, 1),
        "top_content_words": top_content,
        "fillers": fillers,
        "ngrams": ngram_payload,
        "opener": opener,
        "closer": closer,
        "longest_sentences": longest,
        "sentence_count": len(sentences),
        "pace_bins": pace_wpm,
        "cum_unique": cum_unique,
        "cum_total": cum_total,
        "topic_per_bin": topic_per_bin,
        "sent_hist": hist,
        "sent_hist_labels": hist_labels,
        "sent_max_len": max_len,
    }


HTML_TEMPLATE = """<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>Text-Analyse — __TITLE__</title>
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
    padding: 24px 28px 16px;
    border-bottom: 1px solid var(--border);
  }
  header h1 { margin: 0 0 4px; font-size: 22px; }
  header .meta { color: var(--muted); font-size: 13px; }
  header a { color: var(--accent-2); text-decoration: none; }
  header a:hover { text-decoration: underline; }

  .stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: 10px;
    padding: 18px 28px;
    border-bottom: 1px solid var(--border);
  }
  .stat {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 10px 14px;
  }
  .stat .v { font-size: 20px; font-weight: 600; color: var(--accent); }
  .stat .l { font-size: 12px; color: var(--muted); margin-top: 2px; }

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

  /* word card grid with mini timelines */
  .grid-cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 10px;
  }
  .wcard {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 10px 12px;
    display: flex; flex-direction: column; gap: 6px;
    transition: transform .1s ease, border-color .1s ease;
  }
  .wcard:hover { border-color: var(--accent); transform: translateY(-1px); }
  .wcard .top {
    display: flex; justify-content: space-between; align-items: baseline; gap: 8px;
  }
  .wcard .w { font-size: 15px; font-weight: 600; }
  .wcard .c { color: var(--accent); font-variant-numeric: tabular-nums; font-size: 13px; font-weight: 600; }
  .wcard .first {
    font-size: 11px; color: var(--muted);
  }
  .wcard .first a { color: var(--accent-2); text-decoration: none; }
  .wcard .first a:hover { text-decoration: underline; }
  .wcard svg { width: 100%; height: 36px; display: block; }
  .wcard svg .bar { fill: var(--accent-2); }
  .wcard svg .bar:hover { fill: var(--accent); }

  /* n-gram rows */
  .ngrams { display: grid; gap: 6px; }
  .nrow {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 10px 14px;
    display: grid; grid-template-columns: 1fr 200px 60px 70px; gap: 12px; align-items: center;
  }
  .nrow .p { font-size: 14px; }
  .nrow .c { color: var(--accent); font-weight: 600; text-align: right; font-variant-numeric: tabular-nums; }
  .nrow .t { color: var(--muted); font-size: 11px; text-align: right; }
  .nrow .t a { color: var(--accent-2); text-decoration: none; }
  .nrow svg { width: 100%; height: 24px; }

  .chart-card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 14px 16px; margin-bottom: 16px;
  }
  .chart-card h3 { margin: 0 0 10px; font-size: 14px; color: var(--muted); font-weight: 500; }
  .chart-card svg { width: 100%; height: 130px; }

  .quote {
    background: var(--panel); border-left: 3px solid var(--accent);
    padding: 12px 16px; border-radius: 6px; margin: 0 0 12px;
    font-size: 14px; line-height: 1.55;
  }
  .quote .q-meta { color: var(--muted); font-size: 11px; margin-bottom: 4px; text-transform: uppercase; letter-spacing: .5px; }

  .topic-strip { display: grid; gap: 2px; }
  .topic-strip .trow {
    display: grid; grid-template-columns: 70px 1fr 1fr 50px;
    gap: 10px; align-items: center;
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 6px; padding: 6px 12px; font-size: 13px;
  }
  .topic-strip .trow .ts { color: var(--muted); font-variant-numeric: tabular-nums; font-size: 12px; }
  .topic-strip .trow .ts a { color: var(--accent-2); text-decoration: none; }
  .topic-strip .trow .w { font-weight: 600; }
  .topic-strip .trow .bar-w {
    height: 6px; background: var(--border); border-radius: 3px; position: relative; overflow: hidden;
  }
  .topic-strip .trow .bar-w span {
    position: absolute; left: 0; top: 0; bottom: 0;
    background: linear-gradient(90deg, var(--accent-2), var(--accent));
    border-radius: 3px;
  }
  .topic-strip .trow .c { color: var(--accent); text-align: right; font-variant-numeric: tabular-nums; }
</style>
</head>
<body>
<header>
  <h1>__TITLE__</h1>
  <div class="meta">
    Video <a href="__URL__" target="_blank">__VIDEO_ID__</a>
    · Sprache: __LANG__ __AUTOGEN__
    · Dauer: __DURATION__
  </div>
</header>

<div class="stats" id="stats"></div>
<nav id="nav"></nav>
<main id="main"></main>

<script>
const DATA = __PAYLOAD__;
const BIN_COUNT = DATA.bin_count;
const BIN_SIZE = DATA.bin_size;
const DURATION = DATA.duration_seconds;
const VIDEO_URL = DATA.url;

function fmtTs(s) {
  s = Math.floor(s);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const mm = m < 10 && h ? '0' + m : m;
  return h ? `${h}:${mm}:${String(ss).padStart(2,'0')}` : `${m}:${String(ss).padStart(2,'0')}`;
}

function youtubeAt(seconds) {
  return `${VIDEO_URL}&t=${Math.floor(seconds)}s`;
}

function escape(s) {
  return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}

function sparkBars(bins, width=200, height=36) {
  const max = Math.max(1, ...bins);
  const bw = width / bins.length;
  let svg = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">`;
  bins.forEach((v, i) => {
    if (v === 0) return;
    const h = (v / max) * (height - 4);
    const y = height - h;
    const x = i * bw;
    const t = i * BIN_SIZE;
    svg += `<rect class="bar" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(bw - 0.5).toFixed(2)}" height="${h.toFixed(2)}"><title>${fmtTs(t)} – ${fmtTs(t + BIN_SIZE)} : ${v}×</title></rect>`;
  });
  svg += '</svg>';
  return svg;
}

function lineChart(values, opts={}) {
  const { width=800, height=130, color=getComputedStyle(document.documentElement).getPropertyValue('--accent-2').trim(), fillBelow=true, label='' } = opts;
  const max = Math.max(1, ...values);
  const stepX = width / (values.length - 1 || 1);
  const points = values.map((v, i) => [i * stepX, height - 14 - (v / max) * (height - 30)]);
  const path = 'M ' + points.map(p => p.map(n => n.toFixed(1)).join(' ')).join(' L ');
  const fill = fillBelow
    ? `<path d="${path} L ${width} ${height-14} L 0 ${height-14} Z" fill="${color}" opacity="0.15"/>`
    : '';
  let svg = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">`;
  svg += fill;
  svg += `<path d="${path}" fill="none" stroke="${color}" stroke-width="1.6"/>`;
  values.forEach((v, i) => {
    const [x, y] = points[i];
    const t = i * BIN_SIZE;
    svg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" fill="${color}"><title>${fmtTs(t)} : ${v}${label}</title></circle>`;
  });
  // x-axis ticks: every ~25%
  for (let i = 0; i <= 4; i++) {
    const x = (i / 4) * width;
    const t = (i / 4) * DURATION;
    svg += `<text x="${x.toFixed(1)}" y="${height - 2}" font-size="9" fill="#8b95a5" text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}">${fmtTs(t)}</text>`;
  }
  // y-axis max label
  svg += `<text x="2" y="10" font-size="9" fill="#8b95a5">${max}${label}</text>`;
  svg += '</svg>';
  return svg;
}

// ---- stat cards ----
const STAT_CARDS = [
  { v: DATA.total_words.toLocaleString('de-DE'), l: 'Wörter gesamt' },
  { v: DATA.unique_words.toLocaleString('de-DE'), l: 'Unique Wörter' },
  { v: DATA.ttr.toFixed(2), l: 'Type-Token-Ratio' },
  { v: DATA.wpm.toFixed(0), l: 'Wörter / Minute' },
  { v: DATA.sentence_count.toLocaleString('de-DE'), l: 'Sätze (geschätzt)' },
  { v: DATA.segments.toLocaleString('de-DE'), l: 'Caption-Segmente' },
];
const statsEl = document.getElementById('stats');
STAT_CARDS.forEach(s => {
  const d = document.createElement('div'); d.className = 'stat';
  d.innerHTML = `<div class="v">${s.v}</div><div class="l">${s.l}</div>`;
  statsEl.appendChild(d);
});

const TABS = [
  { id: 'words',    label: 'Wörter + Timeline' },
  { id: 'pace',     label: 'Verlauf' },
  { id: 'topics',   label: 'Themen pro Abschnitt' },
  { id: 'n2',       label: '2-Gramme' },
  { id: 'n3',       label: '3-Gramme' },
  { id: 'n4',       label: '4-Gramme' },
  { id: 'n5',       label: '5-Gramme' },
  { id: 'n6',       label: '6-Gramme' },
  { id: 'fillers',  label: 'Füllwörter' },
  { id: 'sent',     label: 'Sätze' },
  { id: 'frame',    label: 'Intro / Outro' },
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
  if (hint) {
    const p = document.createElement('p'); p.className = 'hint'; p.textContent = hint;
    s.appendChild(p);
  }
  main.appendChild(s);
  return s;
}

function wordCard(item) {
  const card = document.createElement('div'); card.className = 'wcard';
  card.innerHTML = `
    <div class="top">
      <span class="w">${escape(item.word)}</span>
      <span class="c">${item.count}×</span>
    </div>
    ${sparkBars(item.bins)}
    <div class="first">Zuerst bei <a href="${youtubeAt(item.first)}" target="_blank">${item.first_human}</a></div>
  `;
  return card;
}

// ---- words tab ----
{
  const sec = makeSection('words', 'Top Inhaltswörter mit Zeitverteilung',
    'Pro Wort eine Mini-Timeline (40 Buckets über die Video-Dauer). Klick auf den Timestamp öffnet YouTube an der Stelle.', true);
  const grid = document.createElement('div'); grid.className = 'grid-cards';
  DATA.top_content_words.forEach(item => grid.appendChild(wordCard(item)));
  sec.appendChild(grid);
}

// ---- pace / vocab tab ----
{
  const sec = makeSection('pace', 'Tempo & Wortschatz über die Zeit',
    'Sprachtempo in Wörter/Minute pro Bucket, kumulative Token-Anzahl und Vokabular-Wachstum.');

  const c1 = document.createElement('div'); c1.className = 'chart-card';
  c1.innerHTML = `<h3>Sprechtempo (Wörter pro Minute)</h3>` + lineChart(DATA.pace_bins, {label: ' wpm'});
  sec.appendChild(c1);

  const c2 = document.createElement('div'); c2.className = 'chart-card';
  c2.innerHTML = `<h3>Kumulative Wörter (Gesamtanzahl)</h3>` + lineChart(DATA.cum_total, {label: ' Wörter'});
  sec.appendChild(c2);

  const c3 = document.createElement('div'); c3.className = 'chart-card';
  c3.innerHTML = `<h3>Vokabular-Wachstum (kumulative unique Wörter)</h3>` + lineChart(DATA.cum_unique, {label: ' unique', color: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()});
  sec.appendChild(c3);
}

// ---- topic strip ----
{
  const sec = makeSection('topics', 'Dominantes Wort pro Abschnitt',
    `Das häufigste Inhaltswort in jedem ${Math.round(BIN_SIZE)}-Sekunden-Bucket. Gibt einen groben Themenverlauf.`);
  const strip = document.createElement('div'); strip.className = 'topic-strip';
  const max = Math.max(1, ...DATA.topic_per_bin.map(b => b.count));
  DATA.topic_per_bin.forEach(b => {
    if (!b.word) return;
    const row = document.createElement('div'); row.className = 'trow';
    row.innerHTML = `
      <div class="ts"><a href="${youtubeAt(b.t)}" target="_blank">${fmtTs(b.t)}</a></div>
      <div class="w">${escape(b.word)}</div>
      <div class="bar-w"><span style="width:${(b.count/max*100).toFixed(1)}%"></span></div>
      <div class="c">${b.count}×</div>
    `;
    strip.appendChild(row);
  });
  sec.appendChild(strip);
}

// ---- n-grams ----
[2,3,4,5,6].forEach(n => {
  const list = DATA.ngrams[n] || [];
  const sec = makeSection('n' + n, `Top ${n}-Gramme`,
    list.length ? 'Pro Phrase: Häufigkeit, Zeit-Sparkline und Sprung zum ersten Vorkommen.' : 'Keine wiederkehrenden Phrasen dieser Länge.');
  if (!list.length) return;
  const wrap = document.createElement('div'); wrap.className = 'ngrams';
  list.forEach(row => {
    const d = document.createElement('div'); d.className = 'nrow';
    d.innerHTML = `
      <div class="p">${escape(row.phrase)}</div>
      <div>${sparkBars(row.bins, 200, 24)}</div>
      <div class="c">${row.count}×</div>
      <div class="t"><a href="${youtubeAt(row.first)}" target="_blank">${row.first_human}</a></div>
    `;
    wrap.appendChild(d);
  });
  sec.appendChild(wrap);
});

// ---- fillers ----
{
  const sec = makeSection('fillers', 'Füllwörter & Hesitationen',
    'Typische deutsche Füllwörter. Hinweis: Auto-Captions normalisieren „äh"/„ähm" oft weg.');
  if (!DATA.fillers.length) {
    const p = document.createElement('p'); p.className = 'hint'; p.textContent = 'Keine erkannt.';
    sec.appendChild(p);
  } else {
    const grid = document.createElement('div'); grid.className = 'grid-cards';
    DATA.fillers.forEach(item => grid.appendChild(wordCard(item)));
    sec.appendChild(grid);
  }
}

// ---- sentences ----
{
  const sec = makeSection('sent', 'Satz-Analyse', 'Verteilung der Satzlängen und längste Sätze.');

  if (DATA.sent_hist.length) {
    const card = document.createElement('div'); card.className = 'chart-card';
    const labels = DATA.sent_hist_labels;
    const max = Math.max(1, ...DATA.sent_hist);
    const width = 800, height = 160, padL = 30, padB = 28;
    const bw = (width - padL - 10) / DATA.sent_hist.length;
    let svg = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">`;
    DATA.sent_hist.forEach((v, i) => {
      const h = (v / max) * (height - padB - 10);
      const x = padL + i * bw;
      const y = height - padB - h;
      svg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw - 3).toFixed(1)}" height="${h.toFixed(1)}" fill="var(--accent-2)"><title>${labels[i]} Wörter : ${v} Sätze</title></rect>`;
      svg += `<text x="${(x + bw/2).toFixed(1)}" y="${height - padB + 12}" font-size="10" fill="#8b95a5" text-anchor="middle">${labels[i]}</text>`;
      if (v > 0) {
        svg += `<text x="${(x + bw/2).toFixed(1)}" y="${(y - 3).toFixed(1)}" font-size="10" fill="#e8ecf1" text-anchor="middle">${v}</text>`;
      }
    });
    svg += `<text x="2" y="12" font-size="10" fill="#8b95a5">Sätze</text>`;
    svg += `<text x="${width/2}" y="${height - 4}" font-size="10" fill="#8b95a5" text-anchor="middle">Satzlänge in Wörtern</text>`;
    svg += '</svg>';
    card.innerHTML = `<h3>Histogramm Satzlängen (max ${DATA.sent_max_len} Wörter)</h3>` + svg;
    card.querySelector('svg').style.height = '160px';
    sec.appendChild(card);
  }

  const h = document.createElement('h3');
  h.textContent = 'Längste Sätze';
  h.style.cssText = 'font-size:14px;color:var(--muted);margin:18px 0 10px;font-weight:500;';
  sec.appendChild(h);
  DATA.longest_sentences.forEach((s, i) => {
    const q = document.createElement('div'); q.className = 'quote';
    q.innerHTML = `<div class="q-meta">#${i+1} · ${s.split(/\\s+/).length} Wörter</div>${escape(s)}`;
    sec.appendChild(q);
  });
}

// ---- intro / outro ----
{
  const sec = makeSection('frame', 'Intro & Outro (jeweils ~15 s)', 'Wörtlicher Anfang und Schluss.');
  const intro = document.createElement('div'); intro.className = 'quote';
  intro.innerHTML = `<div class="q-meta">Intro · erste 15 s · <a href="${youtubeAt(0)}" target="_blank" style="color:var(--accent-2)">öffnen</a></div>${escape(DATA.opener || '—')}`;
  sec.appendChild(intro);
  const outro = document.createElement('div'); outro.className = 'quote';
  outro.innerHTML = `<div class="q-meta">Outro · letzte 15 s · <a href="${youtubeAt(Math.max(0, DURATION - 15))}" target="_blank" style="color:var(--accent-2)">öffnen</a></div>${escape(DATA.closer || '—')}`;
  sec.appendChild(outro);
}
</script>
</body>
</html>
"""


def render_html(report: dict) -> str:
    payload = {
        **report,
        "ngrams": {str(n): rows for n, rows in report["ngrams"].items()},
    }
    display_title = report.get("title") or report["video_id"]
    autogen = "(auto-generiert)" if report["is_generated"] else "(manuell)"
    return (
        HTML_TEMPLATE
        .replace("__PAYLOAD__", json.dumps(payload, ensure_ascii=False))
        .replace("__TITLE__", html.escape(display_title))
        .replace("__URL__", html.escape(report["url"]))
        .replace("__VIDEO_ID__", html.escape(report["video_id"]))
        .replace("__LANG__", html.escape(report["lang"] or "?"))
        .replace("__AUTOGEN__", html.escape(autogen))
        .replace("__DURATION__", html.escape(report["duration_human"]))
    )


def main(video_id: str, transcripts_dir: Path = Path("transcripts"), out_dir: Path = Path(".")) -> None:
    report = build_report(video_id, transcripts_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / f"single_report_{video_id}.html"
    out_path.write_text(render_html(report), encoding="utf-8")
    print(f"[*] Wrote {out_path}")


if __name__ == "__main__":
    import argparse
    p = argparse.ArgumentParser()
    p.add_argument("video_id", nargs="?", default="MdU2VD4wrbo")
    p.add_argument("--transcripts-dir", default="transcripts")
    p.add_argument("--out-dir", default=".")
    args = p.parse_args()
    main(args.video_id, Path(args.transcripts_dir), Path(args.out_dir))
