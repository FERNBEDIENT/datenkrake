# Prompt: from Datenkrake data to a slide or a kiosk page

Use this as the brief when you build or change anything that shows Datenkrake data to people:
a talk slide (`talk/vortrag-2026-11-14/deck/`), a kiosk page (`apps/web/src/app/kiosk/`) or a
fun fact. It collects what worked while building the Gastspiel talk (November 2026) and the
kiosk, and the traps that cost time. Put your concrete task below and keep the rest as the
rules you work by.

```
TASK: <what to build or change, for which screen, and who looks at it>
```

## 1. Who looks at it

- **Kiosk:** a 55" portrait touch TV at a convention, 1440 × 2560 CSS px with the sidebar
  docked (content pane about 1184 × 2504). People walk up, read for ten seconds, tap once
  or twice and leave. Many of them are the creators whose channels are shown.
- **Talk:** a projector at 1920 × 1080, read from the back of a room, one presenter clicking.
  The creators sit in the audience.
- Neither audience knows what a Gini coefficient, Shannon entropy or a Lorenz curve is, and
  none of them will read a legend. Write for a smart person who has five seconds.

## 2. Rules that are not up for discussion

- **Only kiosk-visible channels.** `kiosk_channel_config.visible = false` channels are never
  named, never a bar, never a label in a picture. Aggregates may include them only when the
  text says "alle erfassten Kanäle". In images (word maps, networks) blur their names and any
  first name that cannot be placed. The kiosk filters at request time (`lib/kioskFilters.ts`,
  `lib/kioskChannels.ts`); static artefacts must be rebuilt or filtered by title.
- **No private people.** No commenter names or channel IDs of private people in new
  features. Comment facts are aggregates ("Kommentare mit Herz vom Creator: 91 %"). The
  existing opt-in lookups (Finde dich selbst) are the exception, not a pattern to copy.
- **A/B tests:** the audience decides which title or thumbnail wins (clicks, watch time).
  Never write that YouTube picks the winner; YouTube only shifts how much each variant is
  shown.
- **Numbers** go through `apps/web/src/lib/fmt.ts` (kiosk) or `deck/js/fmt.js` (deck), the
  rules are in `kiosk_nako.md`: `fmtNum` exact, `fmtShort` rounded (12.300, 1,2 Mio.),
  `fmtRate` for factors, `fmtPct` with a narrow no-break space, units `Tage`, `Std.`, `Min.`,
  `Sek.` behind a no-break space, empty value `–`. Never `toFixed`, never "k", "Tsd." or "h".
- **Dates and times** are shown in Europe/Berlin: "30. Okt. 2026", "17:00 Uhr".
- **German UI text**, plain and active (section 7). Code comments and docs in English.
- **Secrets** only through `vw`, never printed. Prod data is read from a snapshot, not live
  (section 3).

## 3. Getting the data

Work on a snapshot, never on the live database:

- `data/csv-YYYY-MM-DD/` is an export of the public `open` schema (open-data endpoint,
  read-only replica) plus `datenkrake.duckdb` built from it. `EXPORT.txt` has the export
  time; that is the "Stand" of every number you compute from it.
- Analysis runs in DuckDB from Python (`.venv-analysis`). Run `SET TimeZone='UTC'` first;
  the session default on this machine is Europe/Berlin.
- For the kiosk UI you can run the whole stack locally against the snapshot: start
  `infra/compose.dev.yml` (move the ports if 5433/6380 are taken), apply the migrations with
  `packages/db` `src/migrate.ts`, `COPY` the CSVs in with foreign keys off
  (`session_replication_role = replica`) and fill `kiosk_channel_config` from
  `talk/vortrag-2026-11-14/scripts/kiosk_channel_config.csv`. Comments are private and not
  in the snapshot, so comment panels stay empty locally.

How the talk pipeline works, and how to build a new fact the same way:

- **One fact, one SQL file** (`talk/vortrag-2026-11-14/scripts/sql/<fact>.sql`). The first
  line is `-- method:` in German: what was counted, the filters, the thresholds, the source
  table. Sections `-- @rows`, `-- @values`, `-- @rows <name>` become JSON. The build
  (`scripts/build_deck_data.py`) adds `n`, the time window and the snapshot label and writes
  `deck/data/deck-data.json`. `scripts/diff_deck_data.py OLD NEW` lists every changed number
  and flags the ones a headline reads.
- **Text is bound to data.** Headlines are built from the fact in code, speaker notes use
  `{{fact.values.x|fmt}}` placeholders and `nurWennDa` conditions, so a new snapshot can
  never leave a sentence that contradicts its chart.
- **Verify before you show it.** Recompute the headline number a second way (raw rows, a
  different query, the kiosk API). When the source only holds a top-N list (the emoji
  counts are the 15 most frequent per channel), a claim like "more than all other channels
  together" must hold against the *upper bound* the lists allow, not just against what is
  listed.

### Data traps that already cost hours

- `videos.was_livestream` marks the Streams tab and includes premieres. 15 channels have
  every long upload flagged. Never filter on it without checking.
- **View counting changed on 24.08.2026**: YouTube counts from the first frame since then.
  New long uploads get about 2 × the views and 0.4 × the likes per view at 72 hours. Split
  any time series there or say why you don't.
- **Subscriber counts are rounded by YouTube** to three significant digits. A channel with
  136.000 shows the next change after 1.000 new subscribers. haus:automation was polled
  26.625 times and changed once. Never compute daily growth for big channels from one day.
- `channel_stats` first polls can be glitches (simon42 136k, then 195k three minutes later).
- In the snapshot `uploaded_at` equals `published_at` in every row.
- Postgres CSV export trims fractional seconds; parse timestamps as ISO 8601 and never with
  `errors="coerce"`. In JavaScript append `Z` to a naive UTC string before `Date.parse`.
- DuckDB `\b` does not work next to umlauts (`\bäh\b` matches nothing).
- `unnest(from_json(...))` over all transcripts spills more than 14 GB; parse in batches.
- **Transcripts are mostly automatic captions**: mishearings ("Jammel" for YAML, "Aktor"
  heard as "Traktor"), and YouTube writes "äh"/"ähm" far more often for uploads since 2025.
  Compare filler words only within the same caption type and say so.
- **Comment analyses include the creators' own replies** (25 % of all comments). simon42's
  💙 is largely simon42 answering. Say it in the context line or exclude them.
- Emoji: merge skin tones and U+FE0F before comparing; 💙 and ❤️ are different emoji.
- "Heute noch öffentlich": deleted and private videos are gone from most tables; write that
  when you count first videos or totals per year.
- Small groups lie. Set a floor (at least 10 occurrences, 30 thumbnails, 200 comments) and
  name it in the context line.

## 4. Choosing what to show

- Every view is one of two kinds. **Zusammenhang**: a relation the viewer gets in five
  seconds ("Sonntag ist Smart-Home-Tag: 3,5 × so viele lange Videos wie am Montag").
  **Schaufenster**: something beautiful or funny to look at (the thumbnail map, the word
  map, "Mein Haus traumatisiert Kinder automatisch"). Know which one you are building.
- A finding has to survive "na und?". Prefer comparisons people can feel: 17 Mio. Wörter
  are "25 Bibeln", 8:00 is a cliff in the length histogram because of mid-roll ads, the
  Christmas video comes around the 8th of December.
- **Show what is distinctive, not what is common.** When the top item is the same almost
  everywhere (👍 leads in 9 of 15 comment sections), show each item's most over-represented
  value instead (largest share against the scene, with a minimum count, no duplicates).
- Let people guess first when they can know the answer: question as headline, the grey
  chart without names, one tap reveals names, colour and the answer headline.
- Prefer people and channels the viewer knows. On the kiosk that is all visible channels;
  in the talk it is who sits in the room (`deck/data/anwesend.json`, toggle with `p`).
- Drop what you cannot explain in one line. Jargon statistics (entropy, Gini, bimodality)
  either become a plain sentence built from the data ("Das meistgesehene 1 % der Videos
  holt so viele Aufrufe wie …") or go.

## 5. Visualising

- **The headline is the finding**, a full sentence with the number in it, built from the
  data. A chart title above the chart only when it says what is counted and the headline
  doesn't ("Uploads je Jahr"); never one that repeats the headline or the slide ("haus:automation ·
  Abonnenten" under a headline about haus:automation's subscribers).
- **One accent.** The item the sentence is about is orange (`--primary`/"point"), the rest
  grey. Use a second colour only for one stable meaning, e.g. blue = "heute hier im Raum".
  Never a rainbow of categories when a sorted list does the job.
- **Bars**: horizontal, sorted, at most about 12 rows, values written at the bar end, the
  axis starting at zero. Cut long names with an ellipsis, never wrap into the bar.
- **Lines**: smooth only noisy daily series (7-point mean), never a running total. Zoom the
  y axis only when the data sits far above zero (subscriber counts) and keep round ticks.
  Mark the one event the headline talks about (a dashed line with a short label).
- **Histograms**: pick the bin so the effect shows (10-second bins for the 8:00 cliff), mark
  the threshold, and compare the two sides in a side card with exact numbers.
- **Context line**, small and grey, under every chart: what was counted, filters, `n = …`,
  the window, "Stand 30. Okt. 2026". Two lines at most. It replaces footnotes and legends.
- No legends when direct labels work. No 3D, no pies, no gradients, no shadows on data.
- Emoji shown as data get a bundled font (`deck/vendor/emoji/`, Noto COLRv1 subset built by
  `scripts/build_emoji_subset.py`) so they look the same on every machine.
- Maps and networks: crop to what you talk about, frame the parts you zoom into, and give
  each zoom its own two-line caption.

## 6. Layout

- Keep the **Home Assistant design language**: dark theme, the top app bar with view tabs,
  the sidebar, cards (entities, sensor, graph, markdown, logbook, tile, badge), MDI icons,
  HA spacing. A visitor should think "that's a Home Assistant dashboard".
- Deck: `K.view({ headline, subtitle, badges, layout })` with grid presets `12`, `8+4`,
  `6+6`, `4+4+4`. The wide card holds the chart, the narrow one the number or the reveal
  switch. Kiosk: `.k-page` > `.k-card` with `.k-card-h` and `.k-card-note`, `k-grid-2` for
  two columns.
- **Most important thing first.** On a portrait screen the first screenful decides whether
  someone stays: the finding and its chart at the top, explanations and long lists below.
- Reserve space for anything that changes (guess headline vs answer headline, a chat that
  grows) so nothing below jumps.
- Test at the real size and in every state: each click step, going back, a direct jump,
  print/PDF, nobody in the room, API down, empty data, the longest channel name.
- Touch targets at least 48 px; nothing important behind hover only (`k-tap-only` shows the
  hover text on touch screens).

## 7. Writing the text

- Plain German, short sentences, active voice. Say what is there, not how to feel about it.
- **No filler**: no badge label the icon already says, no clause after a comma that only
  pads ("Fun Facts laufen im Kiosk, alle nachgeprüft"), no subtitle that describes what is
  visible ("Das Logbuch, die neuesten Einträge oben"), no heading that repeats the chart.
- Keep a tail only when it states a fact or carries the joke ("und bisher auch seinen
  einzigen").
- No em dashes as decoration, no "spannend", "faszinierend", "Bindegewebe der Szene", no
  marketing tone. Jokes are welcome when they are dry and true.
- Empty states say what is missing and why ("Kommentare sind privat und fehlen hier"),
  never a bare "keine Daten".
- Name channels the way they write themselves (`ctx.title(key)` / channel title), never a
  key or an ID.

## 8. Motion and interaction

- One thing moves per click, and it means something: a logbook entry slides in, a chat
  message grows, bars go from grey to coloured on the reveal.
- Animate only a single step forward on stage. Going back, jumping and print set the final
  state without animation; step functions must be idempotent.
- Respect "reduce motion" (kiosk display setting). Timers are cleared when the view leaves.

## 9. How to work

- Small steps. After each change, render it (Playwright at the real viewport), look at the
  screenshot, click through the states, then commit. One commit per step, Conventional
  Commits without scope, lowercase subject, no co-author lines.
- Stage by path. If the checkout has other people's uncommitted changes, work in a worktree
  (`C:\Users\info\worktrees\<repo>-<name>`, node_modules as a junction).
- Rebuild what depends on your change: deck data, speaker notes, PDFs, the emoji font,
  `facts.json` for the kiosk.
- Write the decision down where the next person looks (`talk/.../ENTSCHEIDUNGEN.md`,
  `kiosk_nako.md`, a README next to the code), including what you tried and dropped.
