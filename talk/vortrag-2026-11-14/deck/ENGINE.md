# Deck engine and kit: how to build a slide

Read `CONTRACT.md` first (ids, channel keys, colours, data rules). This file covers the
code: the slide API, every `ctx` helper, the Home Assistant kit, the chart helpers, reveals,
live slides and the pitfalls. `kit.html` shows every component and chart rendered
(`kit.html?zoom=1` at HA's own size).

## Run it

```sh
cd talk/vortrag-2026-11-14/deck
python serve.py            # or start.cmd / start.sh; http://127.0.0.1:8714/index.html
```

Open `index.html#<slide-id>` to jump to a slide, `index.html#<slide-id>/2` for reveal step 2.
Never open the files with `file://` (the JSON fetches fail). `serve.py` sends no-cache
headers, so a reload picks up every edit.

Check your slides without clicking through:

```sh
NODE_PATH="C:/Users/info/Downloads/jmap-webmail/node_modules" \
  node talk/vortrag-2026-11-14/scripts/export_slides_pdf.mjs --png <dir>
```

It writes one PNG per slide and reveal state and lists render errors and every value a
slide could not find in deck-data.json. Look at the PNGs yourself.

## Stage geometry

- The stage is 1920×1080. Left: the HA sidebar rail (112 px). Top: the HA top bar with the
  chapter tabs (112 px). Your slide renders into the area below and right of that:
  **1808×968 px**, available as `ctx.view.width` / `ctx.view.height`.
- The kit draws HA at zoom 2 (`--deck-zoom: 2`): 1 HA pixel = 2 stage pixels. All kit sizes
  come from tokens in `css/ha-theme.css` (`--ha-space-4` = 32 px on stage, body text 28 px,
  card headers 48 px, headline 56 px). Do not set font sizes or spacing in slides.
- The active tab follows the slide's `part`. Tabs: `start` (house icon), `raum` Raum,
  `videos` Videos, `sprache` Sprache, `kommentare` Kommentare, `rhythmus` Rhythmus,
  `thumbnails` Thumbnails, `geld` Geld, `experiment` Experiment, `danke` Danke (in this order, as in
  GLIEDERUNG.md).

## Write a slide

One file per chapter in `slides/`, listed in `index.html` in talk order:

```html
<script src="slides/03-sprache.js"></script>
```

Use exactly this form (`src="slides/…"` in double quotes): the presenter view and the build
scripts read the list from `index.html`. Classic scripts, no ES modules. Wrap the file in an
IIFE so helpers stay private.

```js
(function () {
  "use strict";

  Deck.slide({
    id: "tempo",                 // unique; hash #tempo; key in deck-data facts and notizen.json
    title: "Tempo",              // short name for the presenter's list (optional, defaults to id)
    part: "sprache",             // chapter = view tab
    speaker: "jan",              // jan | linus | beide
    type: "zusammenhang",        // zusammenhang | schaufenster | kapitel | titel
    minutes: 1.25,               // planned time, the presenter's timer adds these up
    steps: 1,                    // reveal steps after the first state (0 = none)
    requires: [],                // channel keys; skipped when any of them is absent
    skip(ctx) { return ctx.fact().pending != null; },  // optional; true = skip (see below)

    render(el, ctx) {
      const { kit: K, fmt: F } = ctx;
      const fact = ctx.fact();                       // deck-data facts.tempo
      const v = K.view(el, { headline: "Wer redet am schnellsten?", fill: true });
      const g = v.add(K.graphCard({ header: "Wörter pro Minute", icon: "speedometer",
        context: "Tempo über die gesprochene Spanne der Transkripte, n = " + F.num(fact.n) + " Videos, Stand " + ctx.value("meta.snapshot_label", "–") + "." }),
        { span: 12, fill: true });
      el._chart = ctx.charts.bars(g.chartEl, {
        unit: "Wörter pro Minute", room: ctx.room,
        rows: (fact.rows || []).map((r) => ({ label: ctx.title(r.ch), key: r.ch, value: r.wpm })),
      });
      el._headline = v.headline;
    },

    step(el, ctx, n) {           // n = 0 … steps; must be idempotent (any n, any order)
      el._headline.textContent = n === 0 ? "Wer redet am schnellsten?" : "Jan Pörtner auf 0,75× ist immer noch schneller als smartrev";
      ctx.kit.reveal(el.querySelector(".ha-graph"), n >= 1);
    },

    enter(el, ctx) {},           // optional: start animations or live polling
    leave(el, ctx) {},           // optional: stop them (charts and live polls are cleaned up for you)
  });
})();
```

### Skipping

A slide is skipped, forwards and backwards, and crossed out in the presenter's list, when
a channel in `requires` is absent, or when its optional `skip(ctx)` returns true. `skip` is
evaluated again on every key press and whenever the attendee toggles change, so it can
depend on the room or on data. It receives the data part of ctx: `data`, `room`, `fmt`,
`fact`, `value`, `channel`, `title`, `tone`, `now`, `talkStart`, `mode` (no kit, charts or
live). Typical uses:

```js
skip: (ctx) => ctx.fact().pending != null,                 // fact not computed yet ("pending": "prod")
skip: (ctx) => !ctx.fact().rows || ctx.fact().rows.length === 0,
skip: (ctx) => !["haus_automation", "verdrahtet"].some((k) => ctx.room.has(k)),   // needs one of two creators
```

If `skip` throws, the slide is shown and the error appears in the presenter view. A slide
reached directly through its URL hash is shown even when it is skipped. Every skippable
slide names its fallback in the notes.

### Lifecycle

The engine calls `render`, then `step(el, ctx, n)` with the current step (also 0), then
`enter`. Going forward from the last step moves to the next slide; going back from step 0
shows the previous slide at its last step. A slide is re-rendered from scratch when the
attendee toggles change, so keep all state in `el` (e.g. `el._parts = {…}`), never in
variables of the file.

### Layout rules

- `ctx.kit.view(el, { headline, subtitle, badges, fill, wide, layout })` builds the HA view:
  the headline (one full German sentence, the finding) as the view header, an optional row of
  badges, and a 12-column grid. `v.add(node, { span: 1–12, start, row, fill })` places a
  card. `fill: true` on both the view and the cell lets a graph card take the remaining height.
- Two layouts, nothing else (design review): the chart over all 12 columns, or 8 + 4 when the
  right card carries the number from the headline. `view({ layout: "12" })` or
  `view({ layout: "8+4" })` and `v.add(card)` without `span` takes the next width
  (`"6+6"` and `"4+4+4"` exist for tiles and badge rows). A second message goes into the
  notes, not into a side card.
- At most three cards on a slide, usually one or two, left-aligned, with plenty of dark space.
- Chapter slides: no card. Use the view header itself:
  `K.view(el, { headline: "Videos & Shorts", subtitle: "…", badges: [ …number badges…, K.personBadge({ name: "Linus", stateText: "spricht" }) ] })`.
- Readable from the back row: anything the audience must read is at least 28 px on stage
  (14 HA px: body text, entity rows, tile names, `badge({ size: "l" })`). 24 px only for
  axis ticks, context lines and dense chart category labels; 20 px (badge labels) only for
  small print. Never set font sizes in a slide.
- The headline wraps at about 760 HA px (1.520 stage px) and is balanced; keep it to two
  lines. `wide: true` lifts the limit (title slides only).
- Group cards vertically with `ctx.kit.stack([a, b])`, side by side with `{ horizontal: true }`.
- A heading card (`kit.heading`) can title a group of cards inside the grid, like an HA section.

## ctx reference

| Helper | What it gives you |
|---|---|
| `ctx.data` | deck-data.json `{ meta, channels, facts }` (empty objects when the file is missing) |
| `ctx.fact(id?)` | `data.facts[id ?? slide id]` or `{}` |
| `ctx.value(path, fallback)` | value at a template path (see Notes below), else `fallback`; misses are listed by the export script. `ctx.value("shorts.values.shorts_2026", null)`, `ctx.value("meta.snapshot_label", "–")` |
| `ctx.channel(key)` | `{ key, title, present, …deck-data channel fields }` (`subs`, `views`, `videos`, `shorts`, `long`, `comments`, `hours`, `first_video`, …) |
| `ctx.title(key)` | channel title from the contract table ("Spiel und Zeug") |
| `ctx.room.has(key)` | creator in the room (FERNBEDIENT is always present) |
| `ctx.room.keys()` / `.count()` / `.total()` | present creators without FERNBEDIENT / their number / 39 |
| `ctx.room.get(key)` | `{ key, title, person, present, unsure, … }` |
| `ctx.room.sum(field)` / `.sumAll(field)` / `.share(field)` | sum over the room / over all 39 / room share in percent, e.g. `F.pct(ctx.room.share("views"))` |
| `ctx.tone(key)` | `"room"` when present, else `"rest"` |
| `ctx.fmt` | `Fmt`, see below |
| `ctx.kit` | `Kit`, see below |
| `ctx.charts` | `Charts`, see below |
| `ctx.color` | resolved hex colours `{ room, point, rest, text, muted }` |
| `ctx.live` | live polling scope of this slide, see Live slides |
| `ctx.overlay` | layer over the whole app (top bar included); put dialogs here |
| `ctx.view` | `{ width, height }` of `el` in stage px |
| `ctx.step` | current step (also passed to `step`) |
| `ctx.mode` | `"stage"`, `"preview"` (presenter thumbnails) or `"print"` (PDF/PNG export) |
| `ctx.now()` | current time; in print mode the snapshot time. Use it for anything relative ("seit N Tagen") |
| `ctx.talkStart()` | `Date` of the first advance (timer start) or `null` |

### Fmt (fmt.js, NAKO rules)

All visible numbers go through these. Never `toFixed`, never a hand-made "%".

```js
F.num(1234567)       // "1.234.567"   exact: answers, n, counters, ranks
F.short(1234567)     // "1,2 Mio."    rounded per NAKO 2.1: tiles, axes, running text
F.rate(2.44)         // "2,4"         rates and averages; F.factor(2.4) → "2,4×"
F.dec(0.624, 2)      // "0,62"
F.pct(12.3)          // "12 %"        value already in percent; F.pct(-3, { signed: true }) → "−3,0 %"
F.share(0.123)       // "12 %"        from a 0–1 share
F.pp(3)              // "+3,0 Pp."
F.signed(1200)       // "+1.200"      changes of counts
F.dur(247)           // "4:07"        video duration from seconds; F.hours(3.5) → "3,5 Std."
F.plural(1, "Aufruf", "Aufrufe")      // "1 Aufruf" (with a no-break space)
F.date("2026-10-04")                  // "4. Okt. 2026"
F.dateNum(…) "04.10.2026" · F.month(…) "10.2026" · F.monthLong(…) "Oktober 2026" · F.monthShort(…) "Okt. 2026"
F.dayMonth(…) "4. Okt." · F.time(iso) "14:05 Uhr" · F.clock(8.5) "08:30 Uhr" · F.clock(8.5, false) "08:30"
F.stand(iso)         // "Stand: 30. Okt. 2026, 04:09 Uhr"
F.ago(iso, ctx.now())                 // "vor 3 Tagen"; F.agoCap → "Vor 3 Tagen" (HA's secondary line)
F.quote("einfach")   // "„einfach“"
F.NBSP, F.NNBSP, F.MINUS, F.EMPTY ("–")
```

All dates are shown in Europe/Berlin. Typography in your own strings: „…“, ‚…‘, `–` with
spaces as dash, `…`, `×`, real minus via `F.MINUS`.

## Kit (kit.js)

Every builder returns a DOM element. Colours take a meaning (`"room"`, `"point"`, `"rest"`,
`"primary"`, `"active"`, `"home"`, `"update"`, `"sensor"`) or any CSS colour. Icons are MDI
names without prefix (`"youtube"`); add missing ones to `scripts/mdi-icons.txt` and run
`node scripts/build_mdi_subset.mjs`.

| Builder | Options | Methods |
|---|---|---|
| `view(el, o)` | `headline`, `subtitle`, `badges` (options or elements), `fill`, `wide`, `layout: "12"\|"8+4"\|"6+6"\|"4+4+4"` | returns `{ el, header, headline, grid, add(node, { span, start, row, fill }) }` |
| `stack(children, o)` | `horizontal`, `gap: "l"` | |
| `card(o)` | `header`, `icon` (left of the title, as HA's entities card), `content` (node, array or text), `footer`, `chevron` ("›" right, as HA's graph cards), `class`, `dim` | |
| `tile(o)` | `icon`, `name`, `state`, `color`, `active` (false = grey), `vertical`, `badge: { icon, color }`, `feature` (node), `person` (a person entity: `mdi:account`, blue by default), `picture` (image URL in the circle) | `setState`, `setName`, `setActive(on, color)` |
| `controlBar(o)` | `value` 0–1, `color`, `handle` | `set(v)` (animated) |
| `toggle(o)` | `checked`, `disabled`, `size: "row"` (38×20 like `ha-entity-toggle`; default 48×24), `onChange` | `set(on)` (animated), `.checked` |
| `entityRow(o)` | `icon`, `color`, `name`, `secondary` (HA "last changed" line), `state` or `toggle: bool` (row-sized switch), `dim`, `person`, `picture` | `setState`, `setSecondary`, `setDim`, `.toggle` |
| `entitiesCard(o)` | `header`, `headerIcon` (left of the title), `rows` (options or rows), `footer` | `.rows` |
| `sensorCard(o)` | `name`, `icon`, `value` (formatted string), `unit`, `secondary`, `size: "l"\|"xl"\|"hero"` (56/80/112 px), `tone: "point"\|"room"`, `color` (icon) | `setValue(v, unit)`, `setSecondary` |
| `graphCard(o)` | `header`, `context` (the one line under the chart), `chevron` (default true: "›" right of the title, as HA's history card; an `icon` is ignored), `height`, `minHeight` | `.chartEl`, `setContext` |
| `markdownCard(o)` | `title`, `text` (string or array of strings/nodes), `html`, `content`, `textOnly` | |
| `heading(o)` | `text`, `icon`, `style: "subtitle"`, `badges: [{ icon, text, color }]` | |
| `badge(o)` | `icon`, `label` (small, above, 20 px; leave it out when the icon and content already say it, e.g. calendar + date; keep it when it is the unit of a number), `content`, `color`, `size: "l"` (content 28 px: use it for names the room must read), `person` (`mdi:account` in the badge colour), `picture` | `setContent` |
| `button(o)` | `label`, `icon`, `variant: "plain"\|"neutral"`, `onClick` | |
| `personTile(o)` | `name`, `channel`, `state: "home"\|"unsure"\|"away"` (Zuhause / Unterwegs? / Abwesend), `stateText`, `vertical`, `picture` | |
| `personBadge(o)` | `name`, `state`, `stateText`, `size: "l"` (name as content in 28 px, state only as icon colour; `showState: true` adds it as small label), `picture` | |
| `updateTile(o)` | `name`, `latest`, `state` | |
| `logbookCard(o)` | `header`, `date`, `entries: [{ icon, color, name, message, time, context }]` | `addEntry(e, atTop)` |
| `dialog(o)` | `title`, `subtitle`, `content`, `action` (icon right), `wide`, `top` | `.box`, `.body` |
| `moreInfo(o)` | `title`, `icon`, `color`, `state`, `unit`, `changed`, `row`, `content`, `attributes: [[key, value]]`, `attributesTitle`, `open` | `setOpen(bool)` (animated) |
| `assist(o)` | `messages: [{ from: "user"\|"hass", text }]`, `pipeline` (default "Datenkrake"; the title is always "Assist"), `shown`, `placeholder` | `show(n)` |
| `reveal(el, visible, { gone })` | fade an element in/out without moving the layout (`gone` removes it from the flow) | |
| `icon(name, { size, color })`, `h(tag, props, ...children)`, `color(meaning)`, `userBadge(name)`, `initials(name)` | small helpers | |
| `EMOJI_FONT` | font stack for emoji shown as data: `style: { fontFamily: K.EMOJI_FONT }` | |

Persons as HA shows them: on dashboards a person without a picture is the `mdi:account` icon
in the state colour (green Zuhause, blue Unterwegs?, grey Abwesend) with HA's small state
badge on tiles. Initials (HA's rule: first letter of up to three words, "Andreas" → "A") appear
only in Settings → Personen and the sidebar user. The old `initials` option on tiles and rows
now also shows the icon; `showInitials: true` forces letters.

Emoji: body text, chart labels and tiles use Roboto with the bundled "Deck Emoji" font
(Noto Color Emoji subset) behind it, so emoji look the same on every laptop. A slide that sets
its own font stack for emoji uses `K.EMOJI_FONT`. After adding emoji to slides or after a data
refresh run `python -I scripts/build_emoji_subset.py` (it scans deck-data.json, notizen.json,
slides/*.js and kit.html).

HA idiom that works: a channel is an entity (`sensor.simon42_abonnenten` as the name of a
sensor card), numbers are states, the [Methode] is the attributes view of a more-info dialog,
creators in the room are persons ("Zuhause"), a reveal is a switch flipping or an automation
row firing, the question round is the Assist dialog. Keep it believable: something a person
could have configured in HA.

Dialogs go into `ctx.overlay`, so the HA scrim covers the top bar too:

```js
const mi = ctx.kit.moreInfo({ title: "Shorts-Anteil", icon: "phone-rotate-portrait", state: F.num(fact.value), unit: "%",
  changed: "Vor 3 Minuten", attributes: [["Gezählt", fact.method], ["n", F.num(fact.n) + " Videos"]] });
ctx.overlay.appendChild(mi);
el._mi = mi;                       // step(): el._mi.setOpen(n >= 1)
```

## Charts (charts.js)

ECharts 6.1 with the HA theme, SVG renderer. Every helper takes the target element (usually
`graphCard(...).chartEl`) and returns the ECharts instance. Colours by meaning: give a row a
channel `key` and `room: ctx.room` and present creators turn blue; `color: "point"` marks the
one record or answer (once per slide); everything else is grey (HA neutral-40). Value axes
start at 0 with round ticks, German labels, and the `unit` is the axis name: always pass it.
Labels sit at the data; no legends. The one context line goes into `graphCard({ context })`.

Rules the helpers apply for you (design review):

- **Blue only where it separates.** `roomColor: "auto"` (default in `bars`, `dots`, `slope`,
  `clock`, `smallMultiples`): if every keyed row of a chart is in the room, room colour carries
  no information and those rows are grey; orange stays on the answer, and with
  `labels: "highlight"` only the orange bar gets a number. Mark the one or two names from the
  headline with `color: "room"` yourself, or pass `roomColor: "always"` to keep the old
  behaviour. Then the context line must not say „blau: heute hier“.
- Bar value labels are 32 px on a card-coloured background (they stay readable on grid and
  reference lines); in dense lists they shrink to the row height, never below the category size.
- The y unit stands directly above the axis, as in HA. Mark labels sit above it.
- No axis name under time axes and under year/date categories (HA shows none); the period goes
  into the context line. `x.showUnit: true` brings it back.
- Category labels always include the last one (2026) and step back evenly; `x.every: 2` forces
  the step. `x.partial: "bis " + F.dayMonth(ctx.data.meta.snapshot_utc)` marks an unfinished
  last period: dashed last segment and a second line under the last label.
- Value x-axes that start at 0 next to a y-axis at 0 drop the duplicate "0" at the origin.
- Scatter points draw at full opacity in the theme, also in your own `C.init` options.

```js
C.bars(el, { rows: [{ label, value, key?, color?, labelText?, showLabel? }], unit: "Wörter pro Minute", room: ctx.room,
  format: F.num, axisFormat: F.short, sort: "desc"|"asc"|"none", labels: "highlight"|"all"|"none",
  ref: { value: 167, label: "Median 167" }, max, ticks: 5, roomColor: "auto"|"always", categoryFontSize })
  // sorted horizontal bars, value labels on room/point bars; at most about 12 rows for 28 px names,
  // more only with categoryFontSize: 12 * z (24 px) as the dense exception

C.line(el, { series: [{ name, data: [[x, y], …] | [y, …], color, area, markers, endLabel, endValue, endLabelText, step }],
  x: { type: "category"|"time"|"value", data, unit, showUnit, format, years, every, partial: "bis 30. Okt." },
  y: { unit: "Videos", format, min, max }, marks: [{ x: "2021", label: "Shorts in DE" }], yMarks: [{ y, label }] })
  // series names stand at the line ends (pushed apart when they collide)

C.slope(el, { left: "2024", right: "2026", rows: [{ label, a, b, key?, color?, endText? }], format: (v) => F.pct(v), room })

C.dots(el, { rows: [{ label, value, key?, color? } | { label, values: [{ value, color, label }] }], unit, format, room,
  ref, connect: true, labels: "highlight"|"all"|"none" })      // dot plot; two values per row = dumbbell

C.histogram(el, { values: [...], binWidth: 1, min, max, unit: "Minuten", yUnit: "Videos",
  binLabel: (b) => F.num(b.x0), labelEvery: 2, highlight: (b) => b.x0 === 8 ? "point" : null, marks: [{ x: 8, label: "8:00" }] })

C.clock(el, { rows: [{ label, key?, color?, points: [8.5, 14.25, …], mark: 8.0, markLabel? }], room, unit: "Uhrzeit (Upload)", every: 3 })
  // 24-hour strip: each upload a tick, the mark a dot, its time in a column on the right

C.smallMultiples(el, { panels: [{ title, key?, color?, data: [y, …] }], columns: 4, type: "bar"|"line",
  x: { data: ["Q1 2025", …] }, y: { unit: "Shorts" }, room })   // same scale in every panel

C.waffle(el, { total: 39, parts: [{ count: ctx.room.count(), color: "room" }], columns: 13 })  // DOM; .cells for reveals

C.init(el, option)   // any other ECharts option with the HA theme
C.color("room"), C.rowColor(row, room), C.autoRoom(rows, room, mode), C.scale(max, ticks), C.textWidth(text, px)
```

To change a chart in a reveal step, keep the instance (`el._chart = C.bars(...)`) and call
`el._chart.setOption({...})`, or render two cards and `kit.reveal` one of them. Charts are
disposed when the slide leaves.

## Reveals ("guess first, then reveal")

- `steps: n` and a `step(el, ctx, n)` that sets the whole state for step n. It runs after
  `render` with the current step and on every key press within the slide. It must not
  depend on the previous step (the presenter can jump to any step, PDF export renders the
  last step directly).
- Calm transitions only: `kit.reveal` (fade), `toggle.set` / `controlBar.set` (HA's own
  animations), `moreInfo.setOpen`, `assist.show(n)`, or updated values. No movement across
  the stage.
- The question can be the headline at step 0 and the finding at the last step (set
  `v.headline.textContent`), or a markdown card that the answer replaces.
- The notes say how long to let the room guess.

## Live slides

`ctx.live` polls the public PostgREST API only while the slide is visible and never more
than one request every 2 s for the whole deck; default interval 45 s. In preview and print
mode it makes no requests. On any failure it keeps showing the last known value with
"Stand: …", starting with your `fallback` from deck-data.json. It never shows an error or a spinner.

```js
const card = ctx.live.sensorCard({
  name: "Neue Messwerte seit Vortragsbeginn", icon: "database", unit: "Messwerte", size: "hero", tone: "point",
  every: 30, count: true,                                   // count: PostgREST exact count in rows.count
  path: () => "video_stats?select=video_id&observed_at=gte." + (ctx.talkStart() || ctx.now()).toISOString(),
  pick: (rows) => ({ value: rows.count, at: new Date().toISOString() }),
  fallback: { value: ctx.value("<fact-id>.values.<field>", 0), at: ctx.data.meta.snapshot_utc },  // snapshot value
  format: F.num,
});
const row = ctx.live.entityRow({ name: "Spiel und Zeug, neuestes Video", icon: "eye", unit: "Aufrufe",
  path: "video_stats?video_id=eq.<id>&order=observed_at.desc&limit=1&select=observed_at,views",
  pick: (r) => r[0] && { value: r[0].views, at: r[0].observed_at }, fallback: { value: …, at: … } });
ctx.live.poll({ path, pick, fallback, every, count, onUpdate(state) { /* state = { value, at, live } */ } });
```

Column names: `channel_stats(channel_id, observed_at, subscribers, total_views, video_count)`,
`video_stats(video_id, observed_at, views, likes, comments)`, `videos(id, channel_id, title,
published_at, …)`; the whole description is at `https://open.datenkrake.gastspiel.rath.li/api/`.
Subscriber counts change in steps of three significant digits, so a live subscriber sensor
rarely moves (see `kandidaten/szene/LIVE.md`). The presenter view shows whether the last
request worked ("Live-API ok 20:15" or "Snapshot").

## Notes (data/notizen.json)

Format in `CONTRACT.md`. Templates `{{path|formatter}}`:

- `shorts.values.shorts_2026|num` (facts are implied; `facts.` may be written out),
  `meta.snapshot_label`, `channels.simon42.subs|short`, `channels.simon42.title`;
- rows by key, not by position: `herzen.rows[ch=flotomation].heart_share|share`,
  `shorts.series[year=2021].shorts|num`, `besitzer.rows[ch=spiel_und_zeug].offenbar|num`. A `[field=value]`
  step picks the first element whose field equals the value (numbers compare as numbers,
  quotes around the value are optional), so the number stays with its name when the order
  changes after a refresh. `rows.0` and `rows[0]` still pick by position; use them only where
  the position is the point ("the record holder");
- from the toggles: `room.count`, `room.total`, `room.names`, `room.share.views|pct`,
  `room.sum.views|short`;
- formatters: `raw num short rate factor dec dec0 dec2 pct pct0 pct1 pctSigned share pp
  signed dur hours date dateLong dateNum dayMonth month monthLong monthShort time clock
  stamp stand upper quote`, plus for spoken text `share0` (0.097 → „10 %“), `share1`
  (0.097 → „9,7 %“), `nodec` (9.7 → „10 %“, same as `pct0`) and `int` (12.6 → „13“).
  Without a formatter numbers use `short`. On slides keep NAKO (one decimal below 10 %).
- A path that does not resolve shows as `[?path]` in red in the presenter view and the PDFs.
- `{ "nurWennDa": "smartrev" | ["a", "b"], "text": "…", "sonst": "…" }`: the presenter shows
  the text while the creator is present, otherwise struck through with "[nur wenn da]" and the
  `sonst` line below. The printed notes show both.
- `node scripts/build_notes.mjs` writes `notizen-linus.md`, `notizen-jan.md`,
  `skript-gesamt.md` and their PDFs (next to them in `talk/vortrag-2026-11-14/`).

## Keys

| Key | Projector (`index.html`) | Presenter (`presenter.html`) |
|---|---|---|
| → ↓ PageDown Space Enter | next step / slide | same, the projector follows |
| ← ↑ PageUp Backspace Shift+Space | back | same |
| Home / End | first / last slide | same |
| b or . | black screen on/off | same, shown as a badge |
| f | fullscreen | fullscreen |
| p | Settings → Personen (attendee toggles), Esc closes | same |
| s | open the presenter view | – |
| t | reset the timer | same |

## Pitfalls

- Not `file://`, not ES modules, no bundler, no CDN. Everything you load must be in `deck/`.
- No hand-typed numbers: everything from deck-data.json through `ctx.value` / `ctx.fact` and
  `Fmt`. A fallback is only for missing data during development; write `// DUMMY` next to it.
- Hidden channels never appear. Only the 39 keys from CONTRACT.md exist.
- Do not keep state outside `el`; the slide is re-rendered when attendees change.
- `step` must be idempotent and complete.
- A chart needs a sized element: put it in a `graphCard` and give the cell `fill: true` (with
  `view({ fill: true })`), or a fixed `height`.
- Long category labels eat the plot width; shorten channel titles only through deck-data.
- Text below 20 px on stage is not allowed; the kit's smallest text is the badge label (20 px).
  Do not override sizes.
- Use `ctx.now()` for time calculations so the PDF export is stable.
- Images: put them in `deck/assets/` and use `<img src="assets/...">`; the export waits until
  they are decoded. Large map renders: prefer WebP or JPEG at stage size.
- Errors in `render`/`step`/`enter` are caught: the projector shows what was built so far, the
  presenter view and the export print the error.
- "Überspringen" never appears on the projector; skipped slides are only greyed out in the
  presenter's list.
