"""M124: share of rows vs share of CSV bytes per exported table. Fact about the export
itself, so the full dataset (all 47 channels) is kept. Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, COLORS, fmt_num, fmt_pct
import numpy as np, pandas as pd
from matplotlib.ticker import FuncFormatter

c = db()
df = c.execute("""
  with r as (select table_name, estimated_size as n_rows from duckdb_tables()
             where table_name not in ('ad_segments','heatmap_markers','music_tracks','transcript_segments','video_stats_latest','kiosk_hidden_channels')),
  b as (select regexp_extract(filename, '([a-z_]+)\\.csv$', 1) as table_name, size as csv_bytes
        from read_blob('data/csv-2026-10-18/*.csv'))
  select r.table_name, r.n_rows, b.csv_bytes from r join b using (table_name)""").df()
df["pct_rows"] = 100 * df.n_rows / df.n_rows.sum()
df["pct_bytes"] = 100 * df.csv_bytes / df.csv_bytes.sum()
print(len(df), "tables,", int(df.n_rows.sum()), "rows,", int(df.csv_bytes.sum()), "bytes")
print(df.sort_values("csv_bytes", ascending=False).round(1).head(8).to_string(index=False))

top = df.sort_values("csv_bytes", ascending=False).head(6)
rest = pd.DataFrame([dict(table_name=f"übrige {len(df) - 6} Tabellen", n_rows=df.n_rows.sum() - top.n_rows.sum(),
                          csv_bytes=df.csv_bytes.sum() - top.csv_bytes.sum(),
                          pct_rows=100 - top.pct_rows.sum(), pct_bytes=100 - top.pct_bytes.sum())])
p = pd.concat([top, rest], ignore_index=True)[::-1].reset_index(drop=True)
y = np.arange(len(p)); h = 0.38
f, ax = fig()
ax.barh(y + h / 2, p.pct_rows, h, color=COLORS["second"])
ax.barh(y - h / 2, p.pct_bytes, h, color=COLORS["accent"])
DE = {"transcripts": "Untertitel", "video_stats": "Aufruf-Zählungen", "analysis_video": "Textanalyse je Video",
      "channel_stats": "Kanal-Zählungen", "analysis_llm_video": "KI-Analyse je Video",
      "video_descriptions": "Videobeschreibungen"}
ax.set_yticks(y); ax.set_yticklabels([DE.get(t, t) for t in p.table_name])
ax.set_axisbelow(True); ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))
ax.set_xlim(0, 100)
ax.set_xlabel("Anteil am Datensatz")
ax.text(81, len(p) - 1 + h / 2, "Zeilen", color=COLORS["second"], va="center")
ax.text(81, len(p) - 1 - h / 2, "Speicher (CSV)", color=COLORS["accent"], va="center")


def note(fg):
    for i, r in p.iterrows():
        if r.table_name in ("video_stats", "transcripts"):  # the two the sentence is about
            ax.text(r.pct_rows + 1, i + h / 2, fmt_pct(r.pct_rows, 1), color=COLORS["second"], va="center", fontsize=12)
            ax.text(r.pct_bytes + 1, i - h / 2, fmt_pct(r.pct_bytes, 0), color=COLORS["accent"], va="center", fontsize=12)


save(f, "M-scale", "zeilen-gegen-bytes",
     "Viele Zeilen, wenig Platz: Aufruf-Zählungen gegen Untertitel",
     f"Anteil jeder exportierten Tabelle an allen Zeilen ({fmt_num(df.n_rows.sum(), 0)}) und an den CSV-Bytes ({fmt_num(df.csv_bytes.sum() / 1e6, 0)} MB), "
     "ganzer Export mit allen 47 Kanälen (Kennzahl des Datensatzes), Snapshot 18.10.2026.",
     annotate=note, data=df.sort_values("csv_bytes", ascending=False).round(2))
