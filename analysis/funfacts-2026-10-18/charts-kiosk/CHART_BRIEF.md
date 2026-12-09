# Chart brief: kiosk edition of the fun facts

You are one of eight chart agents. The fun-facts mining (`analysis/funfacts-2026-10-18/`)
produced 148 verified facts and 15 charts. Now every interesting fact gets a chart, and
every chart leaves out the eight channels the kiosk hides. Read, in this order:

1. `analysis/funfacts-2026-10-18/BRIEF.md` (data access, helper tables, the data traps;
   the "Figures" section there is superseded by this file where they differ).
2. `analysis/funfacts-2026-10-18/VERIFY_BRIEF.md`, section "Traps the explorers found".
3. `analysis/funfacts-2026-10-18/charts-kiosk/FACTS_FOR_CHARTS.md`: your facts are the
   sections of your themes. Each fact carries the verifier-corrected lines, the
   explorer's sql path (relative to `analysis/funfacts-2026-10-18/<theme>/`), and
   `hidden:` with the kiosk-hidden channels it names.
4. `analysis/funfacts-2026-10-18/charts-kiosk/chartstyle.py`: the shared style. Use it.

Repo root: `C:\Users\info\Downloads\smart home dataminig`. Python:
`.venv-analysis/Scripts/python.exe`, run scripts from the repo root. DuckDB file
`data/csv-2026-10-18/datenkrake.duckdb`, **read-only** (`chartstyle.db()` does that); seven
other agents read it at the same time. Do not pip install. Do not touch Postgres.

## The hidden channels

The kiosk hides these eight (table `kiosk_hidden_channels(channel_id, title)` in the DuckDB
file, also `analysis/funfacts-2026-10-18/kiosk_hidden_channels.csv`):
Daniel Klozbücher / IT-ION GmbH, SmarterAtHome, TechLicious, Tipps, Tests & News,
WeLoveTech, appgefahren, c't 3003, pixeledi Tech Hub. They hold 9 419 of the 23 210 videos,
so corpus-wide numbers move when they are removed.

Rules:
- Every query behind a chart excludes them: `channel_id NOT IN (SELECT channel_id FROM
  kiosk_hidden_channels)` on `videos` (join through `videos` for per-video tables), on
  `channel_stats`, `analysis_channel`, `analysis_comments_channel`, `channel_posts`, and on
  both ends of `analysis_network` edges. Also the `nodes` of the channel graph.
- Recompute the headline number of each fact without the hidden channels before you draw.
  Report the new number and whether the fact still holds (same direction, similar size).
  If it no longer holds, say so and do not draw it (or draw what is true now).
- A fact that is only about hidden channels (`only_hidden`, or on inspection) gets no
  chart; list it as "not chartable for the kiosk". A fact that names a hidden channel as
  one example among others is drawn with the others.
- Never name a hidden channel in a chart, a CSV, a caption or the README.

## What to draw

Go through every fact of your themes, best score first. Draw a chart when it would make
the fact land faster than the sentence: a comparison between channels, a change over
time, a distribution with one marked point, a before/after. Most facts qualify. Skip a
fact only when the chart would be a single bar or a single number, and say so in the
README (one line). Where a fact already has a figure in `<theme>/figures/`, redraw it
for the kiosk edition (same idea, hidden channels removed, numbers recomputed); do not
copy the old file.

One message per chart. The chart shows what the German sentence says, nothing more. Pick
the plainest form that works: horizontal bars for channel rankings (sorted, the channel
the sentence is about in the accent colour, the rest muted), lines for time, dot plots
for per-channel effects, step histograms for distributions, a small multiple only when
the sentence compares several. No pies, no stacked areas, no dual axes unless the fact is
the pairing of two series (then label both axes clearly).

## Conventions (binding)

- `chartstyle.fig()` for the figure, `chartstyle.save(fig, theme, slug, title, description,
  annotate=..., data=df)` for the output. That gives 2400 px, dark background `#111`,
  both variants, PNG metadata (Title, Description, Source) and the CSV.
- Labels in German. No title, subtitle or source text inside the image.
- Numbers follow `kiosk_nako.md` in the repo root: `chartstyle.fmt_num` and `fmt_pct`
  (12.300, 1,2 Mio., 38 %, minus as −). Axis tick labels too: use a FuncFormatter with
  fmt_num. Durations as m:ss or h:mm. Dates as `4. Okt.` or `04.10.2026`.
- Channel names from `channels.title`, shortened with `chartstyle.short_channel`.
- Annotations only in the mit-hinweisen variant, only what the sentence needs: the one
  number, the one arrow, the one reference line with a short label. Never a legend box
  for one series.
- Colours from `chartstyle.COLORS`: accent for the subject, second for the comparison,
  muted grey for everything else. No gradients, no emoji, no decoration.

## Output

`analysis/funfacts-2026-10-18/charts-kiosk/<theme>/` (create it):

- `mit-hinweisen/<slug>.png`, `ohne-hinweise/<slug>.png`, `<slug>.csv` (written by save()).
- `scripts/<slug>.py`: one script per chart, run from the repo root, reproduces the PNGs
  and the CSV from the DuckDB file. Put the recomputation query in the same script.
- `README.md`: a table with one row per fact of your themes:
  `| fact id | chart (path or "none") | holds without hidden channels? | number (all 47) | number (kiosk 39) | de (kiosk edition) | note |`.
  The `de (kiosk edition)` is the German sentence with the recomputed numbers, one spoken
  sentence, natural German, no hidden channel named, numbers per kiosk_nako.md. Under the
  table, a list "Not chartable for the kiosk" with the reason per fact.

Slugs: lowercase ASCII, hyphens, German, e.g. `montag-ist-tot`, `acht-minuten-grenze`.

Check every PNG once with an image view before you finish: readable at 2400 px, nothing
cut off, no overlapping labels, no hidden channel visible. When done, reply with the
README table only.
- Run python with -X utf8 (console is cp1252; printing a minus sign or umlaut otherwise crashes).
