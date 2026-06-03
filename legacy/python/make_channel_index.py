"""For every transcript in a folder, build a per-video report plus an index.html.

Usage:
    python make_channel_index.py --transcripts-dir flotomation/transcripts --out-dir flotomation --title "Flotomation"
"""
from __future__ import annotations

import argparse
import html
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from make_single_report import build_report, render_html  # noqa: E402


INDEX_TEMPLATE = """<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>__CHANNEL__ — Text-Analyse Übersicht</title>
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
    background: var(--bg); color: var(--text);
    font: 15px/1.45 -apple-system, "Segoe UI", system-ui, sans-serif;
  }
  header { padding: 28px 32px 16px; border-bottom: 1px solid var(--border); }
  header h1 { margin: 0 0 4px; font-size: 24px; }
  header .meta { color: var(--muted); font-size: 13px; }

  .agg-stats {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 10px; padding: 18px 32px; border-bottom: 1px solid var(--border);
  }
  .stat { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 10px 14px; }
  .stat .v { font-size: 20px; font-weight: 600; color: var(--accent); }
  .stat .l { font-size: 12px; color: var(--muted); margin-top: 2px; }

  main { padding: 24px 32px 80px; max-width: 1200px; }
  main h2 { font-size: 16px; color: var(--accent-2); margin: 0 0 14px; }

  .vlist { display: grid; gap: 10px; }
  .vrow {
    display: grid; grid-template-columns: 60px 1fr 90px 90px 90px;
    gap: 14px; align-items: center;
    padding: 12px 16px;
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px;
    text-decoration: none; color: var(--text);
    transition: border-color .12s, transform .12s;
  }
  .vrow:hover { border-color: var(--accent); transform: translateY(-1px); }
  .vrow .idx { color: var(--muted); font-variant-numeric: tabular-nums; font-size: 13px; }
  .vrow .title { font-size: 14px; }
  .vrow .title .id { display: block; font-size: 11px; color: var(--muted); margin-top: 2px; }
  .vrow .num { text-align: right; }
  .vrow .num .v { color: var(--accent); font-weight: 600; font-variant-numeric: tabular-nums; }
  .vrow .num .l { font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: .5px; }
</style>
</head>
<body>
<header>
  <h1>__CHANNEL__ — Text-Analyse</h1>
  <div class="meta">__VIDEO_COUNT__ Videos · __WORDS__ Wörter analysiert · gesamt __DURATION__</div>
</header>

<div class="agg-stats">__STATS__</div>

<main>
  <h2 style="display:flex;align-items:center;gap:14px;">Gesamtanalyse
    <a href="total_report.html" style="font-size:13px;font-weight:normal;color:var(--accent);text-decoration:none;border:1px solid var(--accent);padding:5px 12px;border-radius:999px;">→ total_report.html</a>
  </h2>
  <p style="color:var(--muted);font-size:13px;margin:0 0 24px;">Aggregierte Wörter, n-Gramme über alle Videos, Video-Vergleich, Intro/Outro-Muster.</p>

  <h2>Pro-Video Reports</h2>
  <div class="vlist">
    __ROWS__
  </div>
</main>
</body>
</html>
"""


def fmt_ts(seconds: float) -> str:
    h, rem = divmod(int(seconds), 3600)
    m, s = divmod(rem, 60)
    return f"{h:d}:{m:02d}:{s:02d}" if h else f"{m:d}:{s:02d}"


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--transcripts-dir", required=True)
    p.add_argument("--out-dir", required=True)
    p.add_argument("--title", default="Channel")
    args = p.parse_args()

    transcripts_dir = Path(args.transcripts_dir)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    EXCLUDE = {"_index", "_failed"}
    files = sorted(p for p in transcripts_dir.glob("*.json") if p.stem not in EXCLUDE)

    rows: list[str] = []
    total_words = 0
    total_duration = 0.0

    for i, f in enumerate(files, 1):
        video_id = f.stem
        try:
            data = json.loads(f.read_text(encoding="utf-8"))
        except Exception as e:
            print(f"[!] {video_id} skipped: {e}")
            continue
        report = build_report(video_id, transcripts_dir)
        (out_dir / f"single_report_{video_id}.html").write_text(
            render_html(report), encoding="utf-8"
        )

        total_words += report["total_words"]
        total_duration += report["duration_seconds"]
        title = data.get("title") or video_id
        rows.append(
            f"""    <a class="vrow" href="single_report_{html.escape(video_id)}.html">
      <div class="idx">#{i:02d}</div>
      <div class="title">{html.escape(title)}<span class="id">{html.escape(video_id)}</span></div>
      <div class="num"><div class="v">{report['duration_human']}</div><div class="l">Dauer</div></div>
      <div class="num"><div class="v">{report['total_words']:,}</div><div class="l">Wörter</div></div>
      <div class="num"><div class="v">{report['wpm']:.0f}</div><div class="l">wpm</div></div>
    </a>"""
        )
        print(f"[*] Wrote single_report_{video_id}.html ({title})")

    stats_html = (
        f'<div class="stat"><div class="v">{len(files)}</div><div class="l">Videos</div></div>'
        f'<div class="stat"><div class="v">{total_words:,}</div><div class="l">Wörter gesamt</div></div>'
        f'<div class="stat"><div class="v">{fmt_ts(total_duration)}</div><div class="l">Gesamt-Dauer</div></div>'
        f'<div class="stat"><div class="v">{total_words / (total_duration / 60):.0f}</div><div class="l">Ø wpm</div></div>'
    )

    index_html = (
        INDEX_TEMPLATE
        .replace("__CHANNEL__", html.escape(args.title))
        .replace("__VIDEO_COUNT__", str(len(files)))
        .replace("__WORDS__", f"{total_words:,}")
        .replace("__DURATION__", fmt_ts(total_duration))
        .replace("__STATS__", stats_html)
        .replace("__ROWS__", "\n".join(rows))
    )
    (out_dir / "index.html").write_text(index_html, encoding="utf-8")
    print(f"\n[*] Wrote {out_dir / 'index.html'}")


if __name__ == "__main__":
    main()
