# Prompt: the Datenkrake talk at the Gastspiel on 14.11.2026

Paste everything below the line into Claude Code, from the repo root.

---

## Mission

Build the slide deck for our talk about Datenkrake, plus speaker notes for both of us
(Linus and Jan). The talk is on **14.11.2026** in the evening of the Gastspiel, the
creator meetup Andreas (Spiel und Zeug) hosts on his farm. The Datenkrake kiosk stands at
the venue, so many people in the room will have touched it already. About 40 minutes,
the two of us alternate. Many of the creators we analysed sit in the audience.

The deck has to be entertaining and make people think a little, but the tone stays light.
We do this for fun. It should look like Home Assistant, as if someone had configured
a very good HA dashboard and was clicking through it. It must not look AI-generated.
Every slide looks crafted by hand: calm, balanced, lots of dark space, sharp where it
matters.

Use subagents in parallel (see §9). Run every subagent on the `opus` model.

## 0. Settled decisions. Do not ask again.

- **Format:** an HTML deck that runs in the browser, fullscreen, offline. No PPTX.
- **Theme:** Home Assistant's default dark theme.
- **Language:** everything German. Slides, chart labels, notes, easter eggs, file names
  of the notes. German number formatting throughout (see `kiosk_nako.md`).
- **Length:** about 40 minutes of speaking, Linus and Jan alternate by chapter, Jan opens,
  both close together. That is roughly 40 to 50 slides, builds and reveals not counted.
- **Tone:** light and friendly like Jan's v2 draft. No surveillance lecture. Dry, slightly
  self-ironic jokes are welcome (the "broke students run a data octopus" kind). Hide a few
  easter eggs.
- **Interactivity:** guess first, then reveal. Call out creators who are in the room.
  A few slides with live data. No phone voting.
- **Data:** a fresh snapshot, every number recomputed. Jan's drafts and the fun-facts run
  are the idea pool, not the source of truth.
- **Attendees are not final.** The list can change minutes before the talk. The deck
  must handle that without anyone editing code (see §6).
- **Screen:** 16:9, build at 1920×1080.
- **Internet at the venue:** reliable (wired or good WiFi). The live slides may poll the
  open API during the talk. The offline fallback is still required.
- **Setup on stage:** one laptop with a second screen. The projector shows the slides,
  the laptop screen shows the presenter view with notes and timer.
- **Commits:** commit to main as you go (see §8).

**Do not ask anything.** Every decision is either above or yours to make. Where you have
to choose, pick the option that serves the talk best, write it down in one line in
`talk/vortrag-2026-11-14/ENTSCHEIDUNGEN.md`, and keep going. Do not stop for approval of
the outline or anything else; run the whole plan through to the done criteria in §10.

## 1. Read first

Jan's material, copied from the slides Nextcloud (it is in maintenance right now), is in
`talk/vortrag-2026-11-14/quellen/`. That folder is gitignored, never commit it.

- `datenkrake-vortrag-v2.pptx`: **the main draft**, 31 slides, 18.10. Four chapters
  (Videos & Shorts, Wie die Szene spricht, Kommentare & Kommentierende, Thumbnails & Titel),
  the FERNBEDIENT self-experiment, the "Danke!" ending. Every slide highlights the creators
  in the room, and the notes already have speaker tags, stage directions and a [Methode] line.
  This is the strongest input for structure, voice and humour. Read every note in full.
- `b-seite-v3.pptx`: 17 extra findings from the open-data DB (Sunday uploads, live share,
  video length, sand filter summer hit, music, links, ads, community posts). Candidates.
- `vortrag-v1.pptx`: the first draft, mostly chart screenshots. Skim it for which charts
  Jan reached for.
- `jan-README.md`: Jan's analysis of the four networks (commenters, thumbnails, keywords,
  brands) and his open questions. The brand ecosystems and the "volle Kontrolle / verloren"
  word pair are good material.
- `anwesend.xlsx`: the current guess at who comes. 15 rows, two marked "?".

Extract the pptx text and notes with a small zip/XML script (python-pptx is not installed;
the stdlib is enough). Render the v2 slides to images if you can (LibreOffice headless) so
you see Jan's layouts, not only his text.

Then the repo:

- `analysis/FUNFACTS_PROMPT.md` §1 and §2: how to get a snapshot and **the data traps**.
  Apply every trap listed there. Do not rediscover them.
- `analysis/funfacts-2026-10-18/`: `FACTS_DE_KIOSK.md`, `facts_kiosk.json`,
  `SUPERLATIVES.md`, `DEAD_ENDS.md`, `README.md`, `scripts/`. 128 verified facts. Reuse
  the scripts for the refresh.
- `OPEN_DATA.md`: every public table, JSON shapes, example queries.
- `kiosk_nako.md`: the number convention. Follow it in the deck.
- `analysis/audit-2026-09-12/CORRECTIONS.md` and `DEAD_ENDS.md`: things that are not true.

## 2. Data

1. **Snapshot now** (for building) into `data/csv-<date>/` + DuckDB, exactly as
   `FUNFACTS_PROMPT.md` §1 describes. **Final snapshot on 12.11.2026**, then re-run the
   whole pipeline and diff every number. Freeze on 13.11.
2. **One pipeline, one output.** Scripts in `talk/vortrag-2026-11-14/scripts/` write
   `talk/vortrag-2026-11-14/deck/data/deck-data.json`. Every number on a slide comes from
   that file, with its SQL or script, the snapshot timestamp and n. No number typed by hand
   into a slide.
3. **Recompute everything** from Jan's v2, the B-Seite and the fun facts that you use.
   Where a number changed, the new one wins. Log old vs new in `AENDERUNGEN.md` for Jan, so
   he is not surprised on stage.
4. **Only the 39 kiosk channels.** Eight channels are hidden from the kiosk
   (`kiosk_channel_config` on prod, last copy in
   `analysis/funfacts-2026-10-18/kiosk_hidden_channels.csv`). Re-read the table from prod
   before the final snapshot. A hidden channel never appears on a slide, in a chart, in the
   notes or in a total that names channels.
5. **Privacy stays as in v2.** No commenter names or channel IDs of private people. A short
   quote of a public comment without its author is fine, as v2 does. Comment facts stay
   aggregate.
6. Traps that bit us lately and are easy to forget: the view-count break on 24.08.2026
   (split every series there), `was_livestream` also marks premieres, the DuckDB session
   time zone is Europe/Berlin (`SET TimeZone='UTC'`), A/B winners are decided by the
   audience through clicks and watch time (YouTube only adjusts how often each version is
   shown), LLM analyses cover a subset of about 900 videos and must say so.
7. Besides the refresh, find **10 to 20 new candidates** the drafts don't have, scored like
   `FUNFACTS_PROMPT.md` §4. Prefer ones that involve people in the room.

## 3. Story

Start from v2's arc and improve it. Do not throw away what works: the room check
("15 of 39 channels, but two thirds of the views"), the first videos, "einfach" in 77 %,
Jan Pörtner at 0.75× still faster than smartrev, filler words, longest words, the comment
mood ("Danke" twice as often as disappointment), hearts, the cross-commenting creators,
simon42's eleven titles, the red thumbnails, the self-experiment, the farm slide,
the "Danke!" ending.

Rough shape (change it if you have a better one, and say why):

| Part | Who | Minutes |
|---|---|---|
| Opening: wer, was, warum, wie (the machine in one slide) | Jan, Linus | 5 |
| Ein Blick in den Raum (who is here, what share of the scene that is) | Jan | 2 |
| 01 Videos & Shorts | Linus | 6 |
| 02 Wie die Szene spricht | Jan | 7 |
| 03 Kommentare | Linus | 6 |
| 04 Thumbnails & Titel | Linus | 5 |
| 05 Rhythmus (when the scene uploads, goes live, gets longer; B-Seite material) | Jan | 4 |
| Selbstexperiment FERNBEDIENT | both | 3 |
| Danke + Fragen | both | 2 |

Rules for the arc:

- One message per slide. The headline is the finding in a full German sentence, as in v2
  ("2026 wird zum ersten Mal mehr hochkant gefilmt"), not a topic label.
- Something for the room every three to four minutes: a guess, a name, a question, a laugh.
- Alternate between two kinds of slides and say in the notes which one it is:
  - **Zusammenhang**: shows a connection. Anyone in the room must get it within five seconds.
  - **Schaufenster**: data shown because it is beautiful or funny (the thumbnail map, the
    word map, the brand network, the eleven titles). Use the existing renders in
    `analysis/woerter-karte/`, `analysis/karten/` and the thumbnail map assets. Do not
    recompute maps. Zooms or slow pans are fine if they stay calm.
- End on the strongest positive note. The last real slide is the thank-you.

## 4. Design: Home Assistant, exactly

The deck should look like a real Home Assistant installation in the current release.
Not "inspired by". Someone who uses HA daily should feel at home.

1. **Get the real design tokens from the source**, not from memory: the
   `home-assistant/frontend` repository (current release) for colours, the dark theme
   variables, typography, card radius, borders and shadows, spacing, tile cards, badges,
   the top bar with view tabs, the sidebar, toggles, more-info dialogs, and the chart style
   of history and statistics graphs (HA draws them with ECharts). Use
   `demo.home-assistant.io` as the visual reference and take screenshots of it at the deck
   resolution. Bundle Roboto and the Material Design Icons you use (`@mdi/js` subset)
   locally.
2. **Pick a small kit and keep it for the whole deck:** a few card types (tile, entity,
   graph card, big-number sensor card, markdown card), one grid, one spacing scale. Every
   slide is built from that kit. No one-off styles.
3. **HA as the metaphor, used with taste.** Ideas, not orders:
   - the deck is a dashboard, chapters are the view tabs in the top bar;
   - a channel or creator is an entity (`sensor.simon42_abonnenten`), numbers are states,
     the [Methode] is the attributes view;
   - creators in the room are `person` entities with the state "Zuhause";
   - a reveal is a toggle switching or an automation firing;
   - the question round at the end is the Assist dialog;
   - the self-experiment could be an integration with "1 Gerät, 102 Abos".
   Keep it believable. Every screen should look like something a person could have
   configured in HA, not a parody of HA.
4. **This deck overrides the repo's "plain design" rule** (2 px radius etc.): HA's own radii,
   cards and spacing apply. The spirit of that rule still holds, and HA follows it anyway:
   no gradients, no glow, no glassmorphism, no emojis, no decorative icons, no stock photos.
5. **Layout:** a lot of dark space. At most three cards on a slide, usually one or two.
   Big type that reads from the back of a barn. Left-aligned like HA. Balanced and calm;
   sharp only where a number has to hit. Check contrast for a projector that washes out
   dark greys.
6. **Fidelity check:** put a deck screenshot next to an HA demo screenshot at the same size
   and fix every difference you can see.

## 5. Charts

Read the `dataviz` skill before the first chart.

- For each finding, pick the simplest chart that shows it best. Often that is a sorted
  bar chart, a line, a slope chart or a single big number. Use other forms where they win:
  dot plot, small multiples, timeline, heat strip, waffle, a 24-hour clock strip for upload
  times, the existing maps. No pies with more than two or three parts, no 3D, no dual axes.
- Real axes: a unit on every axis, bars start at zero, round tick values, German number
  format, dates as `07.2022` or `Juli 2022`. Log scale only if the note explains it.
- Colour: one colour for "in the room", one for the record or the point of the slide,
  everything else HA grey. Map those to HA's palette. The same meaning gets the same colour
  on every slide.
- Label directly at the data instead of a legend. One short context line under the chart
  (what is counted, n, period). Annotations only where they earn their place: a labelled
  reference line or one callout, not a label on every bar.
- Charts render from `deck-data.json` in the browser (ECharts like HA, or hand-written SVG),
  so a last-minute data refresh needs no redraw.

## 6. Interactivity

**Guess first, then reveal.** Six to eight moments. The slide asks ("Wer redet am
schnellsten?", "Welche Farbe hat die Szene?", "Wie viele Titel hatte das Video?"), the
next keypress reveals the answer with a short, calm transition. The notes say how long
to let the room guess.

**Creators in the room.**

- The attendee list lives in one file, `deck/data/anwesend.json`, seeded from
  `anwesend.xlsx` (all 15, the two "?" included, marked as unsure).
- A hidden settings screen in the deck (a key such as `p`, styled as HA's people or
  presence page) shows every kiosk creator as a person card with a toggle. Toggling a
  creator updates every highlight, every count ("15 von 39 Kanälen") and the notes at once,
  and survives a reload (localStorage). This must work five minutes before the talk on the
  laptop, without a build step.
- Every callout degrades cleanly. If a creator is absent, their highlight turns grey, a
  sentence about them in the notes is marked "[nur wenn da]", and a slide that is only about
  them is skipped automatically. Each such slide names a fallback in the notes.
- "Im Raum" counts and shares (views, comments, audience) are computed from the toggles,
  not stored.

**Live data.** Two or three slides read the public PostgREST API
(`https://open.datenkrake.gastspiel.rath.li/api/`), for example "since the talk started,
your videos gained N views" or the current subscriber count of a creator in the room
ticking as a live sensor. Check CORS and the rate limit (10 requests/s per IP) first, and
poll slowly. If the network is down, the slide shows the snapshot value with its
timestamp, the way HA shows a last-known state. It never shows an error, spinner or empty
card on stage. Test with the network unplugged.

**Easter eggs.** Three to six, quiet, in HA idiom. For example a logbook entry, an
"update available" badge for the Datenkrake integration, an automation with an inside-joke
name, a hidden key. List them in `EASTER_EGGS.md` so we know where they are.

## 7. Speaker notes

Notes for Linus and Jan, in German, written as natural spoken German: full sentences,
no fragments built as mic drops, no blockquotes, no AI punchlines. The dry jokes from v2
are the voice. Where Jan's v2 note works, keep his wording (it is his voice) and only fix
numbers.

Each slide's note has:

- the speaker, and the handover (`[Übergabe an Jan]`);
- what to say, timed to the plan;
- stage directions: `[Raum raten lassen, 10 s]`, `[zu Andreas schauen]`,
  `[nur wenn smartrev da]` with the fallback line;
- a `[Methode]` line for questions afterwards: what was counted, n, snapshot date;
- the slide type (Zusammenhang / Schaufenster).

Outputs:

- a presenter view in the deck (key `s`, opens a second window for the laptop screen while
  the projector shows the slides; both stay in sync): current note in large type, next
  slide, elapsed time against the plan per part, and the attendee toggles one key away;
- `notizen-linus.md`, `notizen-jan.md` (each with only that person's parts plus their cue
  lines) and `skript-gesamt.md`, plus a printable PDF of each.

## 8. Build

- Plain HTML, CSS and JavaScript, or a small Vite build that outputs static files. The
  output folder `talk/vortrag-2026-11-14/deck/` runs from a local static server with no
  internet except the live slides. No CDN. Fonts, icons and the chart library are bundled.
- Works fullscreen in Firefox and Chromium. Arrow keys, PageUp/PageDown (presenter
  clicker), `B` for a black screen, one URL hash per slide.
- A PDF of every slide (with reveals shown) as a backup, generated by Playwright.
- A `README.md` in the folder: how to start it, refresh the data, toggle attendees, open the
  presenter view.
- **Commits:** commit to main as you go, small commits, subject only, in the style of the
  global CLAUDE.md (`feat: ...`, no scope, no attribution). The main checkout holds other
  sessions' uncommitted changes, so stage by path and only commit files under
  `talk/vortrag-2026-11-14/`. Never commit `quellen/` (Jan's files) or snapshot data under
  `/data/`. `deck/data/deck-data.json` holds only aggregate public numbers and is committed.

## 9. Subagents

Plan, roughly. Adjust the count to the work, keep it sensible.

1. **In parallel at the start:**
   - HA design researcher: tokens, component kit, reference screenshots, a one-page
     kit demo that shows every card type in the dark theme.
   - Data: snapshot, refresh of every number from v2, the B-Seite and the fun facts,
     `AENDERUNGEN.md`.
   - Explorers (two or three): new candidates (§2.7), with SQL.
2. **You** write the outline to `GLIEDERUNG.md`: slide list, headline per slide, chart
   form, speaker, minutes, interactivity. Then build from it without waiting.
3. **Builders**, one per chapter, from the kit and `deck-data.json` only.
4. **Notes writer**, after the slides stand, working from Jan's notes.
5. **Reviewers**, each with the screenshots and the files, not with your opinion:
   - numbers: every value on every slide traced back to the pipeline;
   - design: "does this look like real HA, and does anything look AI-generated?";
   - comprehension: a reader who has never heard of Datenkrake explains each Zusammenhang
     slide in one sentence; any slide they get wrong is redone.

## 10. Review loop and dates

- Screenshot every slide and every reveal state at the target resolution with Playwright
  and look at all of them yourself. Check for overflow, crowding, inconsistent spacing,
  orphan words in headlines, unreadable chart labels.
- **07.11.2026:** full draft to Linus and Jan for a run-through.
- **12.11.2026:** final snapshot, pipeline re-run, number diff.
- **13.11.2026:** freeze. Only attendee toggles change after this.

Done means:

- every slide in the HA kit, dark theme, German, no hand-typed numbers;
- every chart with proper axes, units, one context line, highlight used with restraint;
- attendee toggles work offline and update highlights, counts, skipped slides and notes;
- live slides tested with and without network;
- presenter view, the three notes files and their PDFs, the slide PDF backup;
- `AENDERUNGEN.md`, `EASTER_EGGS.md`, `ENTSCHEIDUNGEN.md`, `GLIEDERUNG.md`, `README.md`;
- everything committed.

## 11. Don't

- Don't make it look like a marketing page or a generic slide template.
- Don't show hidden kiosk channels, commenter names or anything that isn't in the open
  data unless it is aggregate.
- Don't present anything from `DEAD_ENDS.md` or `CORRECTIONS.md` as a finding.
- Don't say YouTube picks the A/B winner.
- Don't add attribution lines or co-authors to commits.
