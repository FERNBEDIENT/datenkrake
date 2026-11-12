# Deck contract

The agreement between everyone who writes code or data for the deck. If you need to
change something here, say so in your report instead of silently diverging.

## Folder layout

```
talk/vortrag-2026-11-14/
  PROMPT.md                 the brief (read it)
  GLIEDERUNG.md             the outline: slide ids, headlines, chart forms, speakers, minutes
  ENTSCHEIDUNGEN.md         one line per decision taken without asking
  AENDERUNGEN.md            old vs new numbers for Jan
  EASTER_EGGS.md            where the easter eggs are
  README.md                 how to start, refresh, toggle attendees, open the presenter view
  quellen/                  Jan's files. gitignored. NEVER commit, never copy into deck/
  scripts/                  the data pipeline (Python, DuckDB) and build helpers
    snapshot.py             export + DuckDB load (wraps analysis/funfacts-2026-10-18/scripts)
    build_deck_data.py      runs sql/*.sql and writes deck/data/deck-data.json
    sql/<fact-id>.sql       one file per fact, DuckDB SQL against the snapshot
  kandidaten/               the explorers' new candidates
  design/                   HA design research: tokens, reference screenshots, fidelity checks
  deck/                     the static site that runs on stage
    index.html              projector view; lists the slide files (presenter and scripts read this list)
    presenter.html          presenter view (opened with key s)
    kit.html                one page showing every kit component
    ENGINE.md               how to build a slide: API, ctx, kit, charts, reveals, live, pitfalls
    serve.py, start.cmd, start.sh   local server on port 8714
    css/                    ha-theme.css (tokens), kit.css, deck.css
    js/                     fmt.js, kit.js, charts.js, engine.js, attendees.js, notes.js, live.js, presenter.js
    slides/                 one file per chapter, see "Slide API"
    data/deck-data.json     every number on a slide (pipeline output, committed)
    data/anwesend.json      attendee defaults (committed)
    data/notizen.json       speaker notes per slide id (committed)
    assets/                 map renders and other images
    vendor/                 echarts, Roboto, MDI subset (all local, no CDN)
```

Run from a local static server (`python serve.py` in `deck/`, or `start.cmd`), not from `file://`.
No build step: plain HTML, CSS and classic `<script>` tags (no ES modules, no bundler),
so that the deck works after editing a JSON file and reloading.

## Channels

Only the 39 visible kiosk channels exist for the deck. Hidden channels (list in
`scripts/kiosk_channel_config.csv`, `visible = f`) never appear anywhere: not on a slide,
not in a chart, not in the notes, not in a total that names channels. Totals that do not
name channels ("Szene gesamt") are also computed over the 39 only.

Every channel has a fixed key, written like a Home Assistant object id. Use these keys
everywhere (deck-data.json, anwesend.json, slides, notes):

| key | title on slides | channel id |
|---|---|---|
| aber_einfach | Aber Einfach | UC5skEvfXKjNRnxtd5M5Yv9Q |
| achnina | achNina | UCz2tJ0QDNx8uA189xvMyMfA |
| alex_kly | Alex Kly | UCvgSyOl0NdnpBEYF7fX7Y_A |
| alles_automatisch | Alles Automatisch | UCOyx07uWVpEgQClNRz2x-gA |
| carstens_world | Carsten’s world | UC66phreQvczj6k74rwLCqLQ |
| ctech_media | CTech&Media | UCoOZ8x60iJYz8aqpKZJ5Mkw |
| fernbedient | FERNBEDIENT | UCXHn09U_ix_Lk4URSoAiDig |
| flotomation | Flotomation | UCO7l1F-8kyiveCXyqlj96CA |
| haus_automation | haus:automation | UCRDCsZvUg75Bibp9qYbHivw |
| jan_poertner | Jan Pörtner | UCmFmdM1ZMo0xJW-A4vMrcfw |
| kleines_zuhause | Kleines Zuhause | UCl-yo1WhrZcGeCJF90jlUvg |
| marc_testet | Marc testet… | UCJJ0fiqPkZ3obx-JWU13YJQ |
| meine_smarte_welt | Meine smarte Welt | UCPpzG1lA071gQegxfKoKiqQ |
| niels_maseberg | Niels Maseberg | UCUCb8xPz36YBQrwlixHrZfw |
| powerhausai | PowerHausAI | UC78B-KYk8lu9wCpJrMfY6aA |
| richard_polzer | Richard Polzer | UCQFKC_zmRnhR3DcGL4JtWuQ |
| simon42 | simon42 | UCiU--5PKQOMdfMTG7dTKc7g |
| smart_dome | Smart Dome | UC8RvGxjoMXrUj5g6TTkJMEw |
| smart_home_more | smart home & more | UCkwdS6Kc2yibIyjM04A0bFQ |
| smart_home_nerd | Smart Home Nerd | UCiIVot3G9fFiKBTQB9THP7w |
| smart_live | Smart-Live | UC9rJWdu8-jyyxo73DPevpKg |
| smarterkram | smarterkram | UCM7eEwh4LABV-lnG2yRdVFA |
| smarthome_yourself | SmartHome yourself | UCd-TcFifNC20TrnEiESNumw |
| smarthomeassistent | SmarthomeAssistent | UCaI0fhScgG93rrjX0J5hr9w |
| smarthomefox | SmartHomeFox | UCKubwNhhZgd7tn9K8VdwxkQ |
| smarthuette | SmartHütte | UCkiS_mf8Y6YkkVThPIn8uDQ |
| smartrev | smartrev | UCNvXHh8fiVdYo4NkbHph-9w |
| smartzeug | Smartzeug | UC9GhECy9pXpEnzedm_w07wA |
| smattex | smattex | UCDkSQpc1PUXPY0ipXTDUKjA |
| spiel_und_zeug | Spiel und Zeug | UCM1jNA8DM90LE4ywxBe8RmA |
| stecker_checker | Stecker Checker | UC0zj_ofOhrOkkXgLCRpOiBw |
| steuer_dein_leben | Steuer dein Leben | UC6tOdC66bmw1PTYZ9Mxup0g |
| t_flow | T-Flow Smart Home | UCVYMlBWR5WRXQBRwWeFLn0A |
| tech_sweety | Tech_Sweety | UCbyW8m3hBRICIf4Oi4ZXN1g |
| tech_things | Tech:Things | UC-y96Krw0FjF9nJpF4Nbh9g |
| technik_inside | technik inside | UC0rgZGosPuTxo2sWM-8KLOg |
| techpool | Techpool | UCGhqHo8Qfv1WSqFvK2eLugA |
| tristan | Tristans Smartes Heim | UCe06G4hqXjUlYhB-rDmns4g |
| verdrahtet | verdrahtet | UCYh0OOdITnYFgkO_vjuvupA |

FERNBEDIENT is our own channel (Linus and Jan). It is one of the 39 but not one of "the
creators in the room": it is never counted in "N von 39 Kanälen sind hier".

Careful with names: "Jan" on its own is the speaker Jan (@Subnet_Zero). The creator is
always "Jan Pörtner".

## deck-data.json

Written only by `scripts/build_deck_data.py`. Nobody edits it by hand.

```json
{
  "meta": {
    "snapshot_utc": "2026-10-30T03:09:50Z",
    "snapshot_label": "30. Okt. 2026",
    "generated_at": "…",
    "channels_visible": 39,
    "source": "open schema replica + prod read-only for comment aggregates"
  },
  "channels": {
    "simon42": {
      "id": "UC…", "title": "simon42", "handle": "simon42",
      "subs": 0, "views": 0, "videos": 0, "shorts": 0, "long": 0,
      "comments": 0, "hours": 0, "first_video": "2020-01-03", "...": "per-channel values that
      room calculations need"
    }
  },
  "facts": {
    "<fact-id>": {
      "value": 0, "values": {}, "series": [], "rows": [],
      "n": 0, "window": "2008-02-21 – 2026-10-30",
      "sql": "scripts/sql/<fact-id>.sql",
      "method": "one German sentence: what was counted (goes into the [Methode] line)"
    }
  }
}
```

- Raw numbers only, never preformatted strings. Formatting happens in the browser with
  `js/fmt.js` (NAKO rules from `kiosk_nako.md`).
- Per-channel rows inside a fact use the channel key, so the deck can colour the rows of
  channels in the room: `"rows": [{"ch": "techpool", "wpm": 207}, …]`.
- Anything that the attendee toggles change ("15 von 39", "zwei Drittel der Aufrufe",
  "Publikum") is NOT stored as a result. Store the per-channel inputs and let the deck
  compute the share from the current toggles.
- Fact ids are the slide ids from GLIEDERUNG.md, plus a suffix if a slide needs more than
  one fact (`tempo`, `tempo_verlauf`).

## Attendees

`deck/data/anwesend.json`:

```json
{
  "stand": "2026-10-30",
  "channels": {
    "spiel_und_zeug": { "present": true,  "unsure": false, "person": "Andreas" },
    "smartzeug":      { "present": true,  "unsure": true,  "person": "Ugur" },
    "techpool":       { "present": false, "unsure": false, "person": null }
  }
}
```

All 39 keys are listed. The settings screen (key `p`) overrides `present` per key in
`localStorage` (`datenkrake-vortrag.anwesend`), with a reset button back to the file.
`unsure` only changes how the person card looks (state "Unterwegs?" instead of
"Zuhause"); an unsure creator counts as present while the toggle is on.

## Slide API

Each file in `deck/slides/` calls `Deck.slide({...})` once per slide, in talk order. The
files are listed in `index.html` in chapter order.

```js
Deck.slide({
  id: 'shorts',             // unique; URL hash #shorts; also the key in deck-data facts and notizen.json
  title: 'Shorts',          // optional short name for the presenter's slide list
  part: 'videos',           // start | raum | videos | sprache | kommentare | rhythmus | thumbnails | geld | experiment | danke
  speaker: 'linus',         // jan | linus | beide
  type: 'zusammenhang',     // zusammenhang | schaufenster | kapitel | titel
  minutes: 1,               // planned speaking time
  steps: 1,                 // reveal steps after the initial state (0 = none)
  requires: [],             // channel keys; the slide is skipped when any of them is absent
  sidebar: true,            // optional: keep the HA sidebar (the title slides); hidden otherwise
  tabs: ['Wetter', …],      // optional: other names for the nine chapter tabs while this slide shows
  skip(ctx) {},             // optional: return true to skip the slide (e.g. ctx.fact().pending != null);
                            // re-evaluated on every key press and attendee change, see ENGINE.md
  render(el, ctx) {},       // build the slide into el: the view area below the top bar and right of the
                            // sidebar, 1808×968 stage px (HA drawn at zoom 2), see ENGINE.md
  step(el, ctx, n) {},      // show reveal state n (0 … steps); must be idempotent, jumping to any n works
  enter(el, ctx) {},        // optional: start animations, live polling
  leave(el, ctx) {}         // optional: stop them
});
```

`ctx` gives every slide the same tools:

- `ctx.data`: deck-data.json
- `ctx.room`: attendees. `ctx.room.has(key)`, `ctx.room.keys()` (present creators,
  FERNBEDIENT excluded), `ctx.room.count()`
- `ctx.fmt`: NAKO number and date formatting (`num`, `pct`, `factor`, `date`, `dur`, …)
- `ctx.kit`: the Home Assistant component kit (cards, tiles, rows, badges, toggles, dialogs)
- `ctx.charts`: ECharts with the HA theme, plus helpers for the chart forms we use
- `ctx.color`: the three meaning colours `room` (creator in the room), `point` (the record
  or the point of the slide), `rest` (everything else, HA grey), plus `text`, `muted`
- `ctx.live`: polling helper for the open API with snapshot fallback
- `ctx.channel(key)`: `{ key, title, … }` from deck-data channels
- also `ctx.fact(id)`, `ctx.value(path, fallback)`, `ctx.title(key)`, `ctx.tone(key)`,
  `ctx.overlay` (layer for dialogs), `ctx.view`, `ctx.step`, `ctx.mode`, `ctx.now()`,
  `ctx.talkStart()`; `ctx.room` also has `get`, `total`, `sum`, `sumAll`, `share`.
  Details and examples in ENGINE.md.

The engine re-renders the current slide when the attendee toggles change. Slides do not
keep state outside `el`.

## Colour meaning (same on every slide)

- `room`: a creator who is in the room. HA's primary blue `#009ac7`.
- `point`: the one record or answer the slide is about. HA's accent orange `#ff9800`, used once per slide.
- `rest`: everything else. HA grey (neutral-40 since the design review).

No other colours in charts, except where colour is the data (thumbnail colours).

Blue only separates something when the chart mixes creators in the room with other
channels. So:

- A chart that shows **only** creators in the room has grey bars and the answer (or the
  one or two names the headline is about) in orange. No blue in it. The context line says
  „nur Kanäle im Raum“.
- A chart that mixes room and non-room channels uses blue for the room, grey for the rest,
  orange for the answer, and its context line ends with „Blau: heute hier.“
- Value labels only on the highlighted bars (and at most the first and last), not on
  every bar. At most 12 rows per ranking; more rows means a cut-out, said in the context line.

## Notes

`deck/data/notizen.json`, one entry per slide id:

```json
{
  "shorts": {
    "sprecher": "linus",
    "typ": "Zusammenhang",
    "minuten": 1,
    "absaetze": [
      "Auf diesem Chart sieht man … {{shorts.values.shorts_2026|num}} Shorts …",
      { "nurWennDa": "flotomation", "text": "Rekord im Raum: Flo …", "sonst": "Rekord: …" }
    ],
    "regie": ["[Raum raten lassen, 10 s]"],
    "uebergabe": "[Übergabe an Jan]",
    "methode": "Shorts-Kennung je Video … n = {{shorts.n|num}}, Stand {{meta.snapshot_label}}."
  }
}
```

`{{path|formatter}}` is resolved against deck-data (`facts.` is implied for fact ids,
`meta.` and `channels.` are explicit); `room.count`, `room.total`, `room.names`,
`room.share.<field>` and `room.sum.<field>` come from the attendee toggles. Rows are looked
up by a field, not by position: `{{herzen.rows[ch=flotomation].heart_share|share}}`,
`{{shorts.series[year=2021].shorts|num}}` (positional `rows.0` only where the position is the
point). The formatter names are listed in ENGINE.md (`share0` gives a whole percent for spoken
text: 0.097 → „10 %“); without one, numbers are rounded with `short`. `nurWennDa`
takes one key or a list. The engine shows a `nurWennDa` paragraph normally
when the creator is present, otherwise struck through with "[nur wenn da]" and the
`sonst` text below it. `scripts/build_notes.mjs` renders the same file to
`notizen-linus.md`, `notizen-jan.md`, `skript-gesamt.md` and their PDFs (next to them in
`talk/vortrag-2026-11-14/`); printed notes show both variants of a `nurWennDa` paragraph.

## Rules for everyone

- German on every visible surface, NAKO number format, typographic quotes „…“.
- No number typed into a slide or a note. It comes from deck-data.json.
- No commenter names, no channel ids of private people, no comment texts with authors.
  A short quote of a public comment without its author is fine.
- Never say or imply that YouTube picks the A/B winner. The audience decides through
  clicks and watch time; YouTube only adjusts how often each version is shown.
- No gradients, glow, glassmorphism, emojis as decoration, stock photos, decorative icons.
- Commits: only files under `talk/vortrag-2026-11-14/`, staged by path (`git add <paths>`,
  never `git add -A` or `git add .`), subject only, Conventional Commits without scope,
  lowercase, imperative (`feat: add the shorts slide`). No co-author or attribution lines.
  Other sessions have uncommitted changes in this checkout; never touch, stage or revert them.
