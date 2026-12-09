# Datenkrake fun facts, snapshot 2026-10-18

The mining of the Datenkrake database for the things people will repeat: surprising
numbers, superlatives, odd patterns and a few charts. Prompt: `analysis/FUNFACTS_PROMPT.md`.
This is not an audit; the audit lives in `analysis/audit-2026-09-12/` and its corrections
and traps were applied, not re-run.

## Snapshot

- Source: the public read replica, schema `open`
  (`postgresql://open:open@open.datenkrake.gastspiel.rath.li:5432/datenkrake`).
- Export timestamp from the DB clock: **2026-10-18 22:08:04 UTC** (`data/csv-2026-10-18/EXPORT.txt`).
  Every number in FACTS.md is "as of" that moment.
- Files: `data/csv-2026-10-18/<table>.csv` (23 tables, 966 MB, timestamps written as UTC with
  six fractional digits so nothing has to guess a format) and `datenkrake.duckdb` (772 MB) with
  the 23 tables plus five helper tables: `transcript_segments` (3,69 M caption segments),
  `heatmap_markers`, `ad_segments`, `music_tracks`, `video_stats_latest`.
- `data/` is gitignored. The scripts below rebuild it in about three minutes.

## Results

| file | what |
|---|---|
| `FACTS.md` | the top 50 verified facts in the §7 block format, the superlatives table, the "from the audit, refreshed" facts, every other verified fact in one line, and what was dropped or broken |
| `FACTS_DE.md` | only the German sentences, grouped by theme and numbered, for slides and kiosk tiles |
| `facts.json` | one object per fact (id, theme, de, en, number, n, window, sql, figure, score, verdict) for the kiosk |
| `SUPERLATIVES.md` | the records table (longest, most, first ...), recounted by a separate verifier |
| `DEAD_ENDS.md` | every null from every explorer, with the reason |
| `<theme>/CANDIDATES.md` | the explorer's ranked candidates, superlatives and notes; `<theme>/sql/` the queries, `<theme>/figures/` the charts, `<theme>/dead_ends.md` |
| `verify/v1..v4/VERDICTS.md` | the verifiers' recomputation per fact, with corrected lines marked; `verify/v5-superlatives/` the records recount |
| `ALL_CANDIDATES.md`, `candidates.json`, `verdicts_merged.json`, `curation.json` | the pipeline's intermediate files |

Numbers: 176 candidates from 14 themes (theme N produced the records table instead).
Verifiers: 128 SURVIVES, 43 WEAKENED, 5 BROKEN. After the curator's drops (duplicates
between themes, facts the kiosk already shows, anecdotes) 148 facts remain above the
score-6 line; the top 50 are in FACTS.md, the rest in its "also verified" table.
Superlatives: 69 records from theme N, 63 kept after the recount (12 with a corrected value), 6 dropped.

No theme came back empty. The weakest themes were K (network: map facts depend on one
Louvain run) and L (music credits cover only 281 videos). Theme O (within-channel
what-works) delivered mostly nulls, which was the point: inside a channel, title and
thumbnail features do not predict views.

## Figures

15 charts, each in `<theme>/figures/mit-hinweisen/` (annotated) and `ohne-hinweise/`
(plain), 2400 px wide, dark background, German labels, no title text inside the image.
Title, description and source are in the PNG metadata (`Title`, `Description`, `Source`)
and the data behind each chart is the CSV next to it. The strongest ones:

- `E-sponsors/figures/*/werbung-ende-replay.png`: the replay curve aligned on the end of the sponsor read.
- `H-durations/figures/*/midroll-8-minuten.png`: the duration histogram jumps over 8:00.
- `A-growth/figures/*/aufrufe-ohne-likes.png`: 725 000 views, five new likes.
- `A-growth/figures/*/abonnenten-ueberholt.png`: Tipps, Tests & News overtakes Spiel und Zeug.
- `J-comments/figures/*/creator-antworten.png`: creator replies per 100 viewer comments.
- `C-thumbnails/figures/*/thumbnail-farben.png`: average thumbnail colour per channel and year.
- `G-rhythm/figures/*/volle-stunde.png`: share of uploads at minute :00 by year.
- `O-what-works/figures/*/within-channel-features.png`: per-channel correlations, one dot per channel.

## How to reproduce

From the repo root, with `.venv-analysis` (it has duckdb since this run):

```sh
# 1. fresh snapshot (about one minute)
.venv-analysis/Scripts/python.exe -I analysis/funfacts-2026-10-18/scripts/export_csv.py data/csv-<date>
# 2. DuckDB file with explicit timestamp parsing (about 40 s)
.venv-analysis/Scripts/python.exe -I analysis/funfacts-2026-10-18/scripts/load_duckdb.py data/csv-<date>
# 3. flattened helper tables, JSON parsed in Python batches (about 30 s)
.venv-analysis/Scripts/python.exe -I analysis/funfacts-2026-10-18/scripts/flatten_json.py data/csv-<date>
# 4. any explorer query, e.g.
.venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/D-language/run.py analysis/funfacts-2026-10-18/D-language/sql/01_alexa_kamera_aus.sql
# 5. rebuild the outputs after editing curation.json
.venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/scripts/collect_candidates.py analysis/funfacts-2026-10-18 --split 4 --json analysis/funfacts-2026-10-18/candidates.json
.venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/scripts/merge_verdicts.py analysis/funfacts-2026-10-18
.venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/scripts/write_facts.py analysis/funfacts-2026-10-18
```

The `.sql` files are DuckDB SQL against the snapshot, several statements per file; each
theme folder has a small runner (`run.py`, `run_sql.py` or `q.py`) that opens the file
read-only and runs the statements in order. `.py` files run from the repo root and open
the database read-only themselves. Always `SET TimeZone='UTC'` before converting
`published_at` to Berlin time (see traps).

## Who did what

All agents ran on `opus`, in parallel, each with `BRIEF.md` (explorers) or
`VERIFY_BRIEF.md` (verifiers) as the only instruction.

| agent | theme | candidates | notes |
|---|---|---|---|
| A | growth and dynamics | 13 | half-life, best hour, subscriber overtakes, silent surges |
| B | titles and A/B tests | 12 | 100-character wall, A/B null, title length history |
| C | thumbnails | 14 | face switches, Shorts pillarbox explains the duplicate hashes, palette |
| D | language | 15 | signature words, du/ihr, "Alexa, Kamera aus", speaking rate |
| E | sponsors and money | 11 | peak at the end of the ad, placement, discount codes |
| F | most replayed | 11 | same ad-end fact from the heatmap side, average curve |
| G | publishing rhythm | 13 | Monday, scheduled uploads at :00, showcase minute |
| H | durations and format | 12 | 8-minute bump, Shorts airtime, channel length histories |
| I | channel history | 14 | first KI, Home Assistant peak, brand rise and fall |
| J | comments (aggregate) | 14 | creator replies, hearts, sign-offs |
| K | network and audience | 13 | isolated audiences, keyword map records |
| L | music, storyboards, posts | 10 | sound logo, polls vs likes |
| M | scale and meta | 15 | corpus longer than the window, polling before publish |
| N | cross-cutting records | 0 (table of 60) | superlatives with row ids |
| O | within-channel what-works | 9 | nulls on title and thumbnail, Friday-to-Sunday, premieres trap |
| v1 to v4 | 44 facts each | | recount with own SQL, n, 24 August split, tier filter, channel fixed effect, collector gaps |
| v5 | superlatives | | recount of the records table |
| curator | | | drops, kiosk penalties, German sentences, these files |

## Traps found on the way (new, beyond the audit's list)

- **`was_livestream` includes premieres.** It is set for everything in the Streams tab, and
  15 channels put every long-form upload there (WeLoveTech 102 of 105). Filtering
  `not was_livestream` drops half the long-form corpus since May. The verifiers re-ran
  every affected fact with premieres kept.
- **DuckDB's session TimeZone on this machine is Europe/Berlin.** A naive timestamp cast to
  timestamptz is read as Berlin time, so a "conversion" to Berlin returns UTC unchanged.
- **DuckDB `\b` does not work next to umlauts.** `\bäh\b` matches almost nothing.
- **`unnest(from_json())` over the whole transcripts table** spills more than 14 GB and dies.
  The helper tables exist for that reason.
- **channel_stats first polls can be glitches** (simon42: 136 000, three minutes later 195 000).
  Subscriber comparisons use a common start day and daily maxima.
- **Tipps, Tests & News returns different view counts within the same minute** (stale
  replicas on YouTube's side); polls below 90 % of the running maximum are dropped.
- **YouTube's ASR switched to punctuated captions for 2025+ uploads**, which breaks
  readability and sentence statistics across that line.
- **`music_tracks` holds people and objects too** (17 rows with an empty artist).
- **`analysis_comments_channel` is current, `analysis_comments_video` is a May subset.**
  `totalComments` includes replies and the creator's own replies, which is why "audience"
  facts from the channel aggregates can be creator facts (J004, J047).
- The audit's "no consistent days of the week" (finding 25) was about views. Upload volume
  does have a weekday pattern (G013: Monday carries 8 % of long-form uploads per channel).

## What to look at next, with more time

- The ad-end peak (E003) is a two-channel fact because SponsorBlock covers mostly c't 3003
  and Spiel und Zeug. Transcript-based sponsor markers (`ad_segments.source = 'transcript'`)
  could extend it to more channels if their end points were estimated.
- The Alex Kly surge (A001) and the nine silent surges (A068) have no traffic-source data.
  A look at the videos' descriptions and comments around the surge dates would say whether
  they were embedded somewhere; nothing in this run says where the views came from.
- Friday-to-Sunday uploads doing better within channel (O061) weakens after 24 August.
  Another two months of data would settle it.
- The 8-minute bump (H016) could be told per channel with the mid-roll setting if
  `video_ad_segments` ever records YouTube's own ad slots (it records only pre-roll now).
- Theme N's records were recounted by v5 but not attacked with the full treatment; the
  view-rate records in particular depend on the 24 August split and on polling gaps.
- The LLM analyses now cover 5 074 videos (OPEN_DATA.md still says about 900); the sponsor
  and product facts from theme E could be redone on the full subset with the brand
  normalisation fixed (first word before a bracket merges "Philips Hue" into "philips").
- Explorer O noted that `apps/worker/src/jobs/discover-channel.ts` only ever promotes a
  video to `was_livestream`; the flag should distinguish premieres from streams.

## Kiosk edition: charts without the hidden channels (added 2026-10-19)

The kiosk hides eight channels (`kiosk_channel_config.visible = false` in production,
read once over SSH; list in `kiosk_hidden_channels.csv` and as table
`kiosk_hidden_channels` in the DuckDB file): Daniel Klozbücher / IT-ION GmbH,
SmarterAtHome, TechLicious, Tipps, Tests & News, WeLoveTech, appgefahren, c't 3003 and
pixeledi Tech Hub. They hold 9 419 of the 23 210 videos, so every kiosk number was
recomputed without them.

`charts-kiosk/` holds the result, one folder per theme, drawn by eight chart agents from
`charts-kiosk/CHART_BRIEF.md` with the shared style `charts-kiosk/chartstyle.py`:

| file | what |
|---|---|
| `charts-kiosk/CHARTS.md` | gallery: every chart with its kiosk-edition sentence, the number for all 47 and for the 39 visible channels |
| `charts-kiosk/charts.json` | the same as data (id, theme, chart paths, holds, numbers, de) |
| `charts-kiosk/contact-sheet.png` | all charts on one sheet |
| `charts-kiosk/<theme>/README.md` | per fact: chart, whether it still holds, both numbers, the kiosk sentence, a note; plus "not chartable" with reasons |
| `charts-kiosk/<theme>/mit-hinweisen/`, `ohne-hinweise/`, `*.csv`, `scripts/` | the PNGs (annotated and plain), the data, one script per chart |
| `FACTS_DE_KIOSK.md` | the German sentences in the kiosk edition, 126 facts, grouped by theme, with the chart path |
| `facts_kiosk.json` | the kiosk edition for the app (id, de, numbers, chart paths, score, verdict) |

Numbers: 148 verified facts went in; 126 hold in the kiosk edition (with recomputed
numbers, several with a different subject channel, for example the creator-reply leader
is now Smartzeug and the biggest-channel story is "a third of all new subscribers went to
simon42"); 115 of them have a chart (113 unique PNG pairs, two facts share a dot plot).
22 are out: 14 only about hidden channels (B025, C007, C074, D032, E083, F038, F085,
G092, G093, I045, I046, I103, I107, O062), 5 keyword-map facts that cannot be recomputed
without the hidden channels' documents (K112, K113, K114, K158, K161), and 3 that no
longer hold (J111, L116, M058: without the hidden channels the corpus is shorter than
the observation window).

Notes: PNG widths vary between 2 100 and 2 600 px because `bbox_inches="tight"` trims
the margins; the figure canvas is 2 400 px. One CSV
(`C-thumbnails/gleiches-thumbnail-gemeinsame-show.csv`) contains a video title that
names a hidden channel's company inside the creator's own title text; the chart does
not show it. The follow-up prompt for an outlier hunt is `analysis/OUTLIERS_PROMPT.md`.
