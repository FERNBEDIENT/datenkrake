# Home Assistant design tokens for the deck

Source: `home-assistant/frontend`, tag `20260930.5`, the frontend of the current stable
release HA 2026.10.4 (24.10.2026). The 20261028.x tags are betas for 2026.11 and were not
used. Visual reference: `demo.home-assistant.io` on 30.10.2026, default theme in dark mode
(`localStorage.demo_theme = {"theme":"default","dark":true}`), German locale, 1920×1080.

## Where each part comes from

| Deck file / component | HA source file |
|---|---|
| Size tokens: radii, spacing, borders | `src/resources/theme/core.globals.ts` |
| Font family, sizes, weights, line heights | `src/resources/theme/typography.globals.ts` |
| Header height (56 px) | `src/resources/theme/main.globals.ts` |
| Core colours (primary, neutral, orange, red, green) | `src/resources/theme/color/core.globals.ts` |
| Dark theme colours (`darkColorStyles`) and graph palette | `src/resources/theme/color/color.globals.ts` |
| Dark semantic colours (switch, fills, borders, surfaces) | `src/resources/theme/color/semantic.globals.ts` |
| Dark shadows | `src/resources/theme/semantic.globals.ts` |
| Roboto weights | `src/resources/roboto.ts`, package `roboto-fontface` 0.10.0 |
| Card | `src/components/ha-card.ts` |
| Tile card | `src/panels/lovelace/cards/hui-tile-card.ts`, `src/components/tile/ha-tile-{container,icon,info,badge}.ts` |
| Entities card, entity row | `src/panels/lovelace/cards/hui-entities-card.ts`, `src/panels/lovelace/components/hui-generic-entity-row.ts`, `src/components/entity/state-badge.ts` |
| Big-number sensor card | `src/panels/lovelace/cards/hui-entity-card.ts` |
| Markdown card | `src/panels/lovelace/cards/hui-markdown-card.ts`, `src/components/ha-markdown.ts` |
| Heading card | `src/panels/lovelace/cards/hui-heading-card.ts` |
| Badge (pill) | `src/components/ha-badge.ts` |
| Switch | `src/components/ha-switch.ts` (webawesome switch) |
| Top bar with view tabs | `src/panels/lovelace/hui-root.ts`, `src/components/ha-tab-group.ts`, `ha-tab-group-tab.ts` |
| Sidebar | `src/components/ha-sidebar.ts`, `src/components/user/ha-user-badge.ts` |
| Sections view, grid, view header | `src/panels/lovelace/views/hui-sections-view.ts`, `views/hui-view-header.ts`, `sections/hui-grid-section.ts` |
| Dialog, dialog header | `src/components/ha-dialog.ts`, `ha-dialog-header.ts` |
| Assist chat | `src/components/ha-assist-chat.ts` |
| Logbook | `src/panels/logbook/ha-logbook-entry.ts`, `ha-logbook-renderer.ts` |
| Settings page layout | `src/panels/config/person/ha-config-person.ts`, reference screenshot `referenz/08-personen.png` |
| Chart theme | `src/components/chart/ha-chart-base.ts` (`_createTheme`, `_createOptions`), `state-history-chart-line.ts`, `statistics-chart.ts`, `statistics-chart-data.ts`, `src/panels/lovelace/cards/energy/hui-energy-devices-graph-card.ts` |
| ECharts version | `package.json`: `echarts` 6.1.0 |
| Icons | `package.json`: `@mdi/js` 7.4.47 |

## The values

Dark theme, as HA renders it (checked against the reference screenshots by sampling pixels):

| Token | Value |
|---|---|
| `--primary-background-color` (page) | `#111111` |
| `--card-background-color` | HA `#1c1c1c`, deck `#202020` (see deviations) |
| `--secondary-background-color` | `#282828` |
| `--primary-text-color` | `#e1e1e1` |
| `--secondary-text-color` | `#9b9b9b` |
| `--disabled-text-color` | `#6f6f6f` |
| `--divider-color` (card borders, grid lines) | HA `rgba(225,225,225,0.12)`, deck 0.16 |
| `--primary-color` | `#009ac7` (`--ha-color-primary-40`) |
| `--accent-color` | `#ff9800` |
| `--state-icon-color` | `#44739e` |
| `--state-active-color` | `#ffc107` (amber) |
| top bar and sidebar background | card background |
| font | Roboto 300/400/500/700, base 14 px |
| font sizes | xs 10, s 12, m 14, l 16, xl 20, 2xl 24, 3xl 28, 4xl 32, 5xl 40 |
| line heights | condensed 1.2, normal 1.6 |
| card | radius 12, 1 px border in the divider colour, no shadow |
| card header | 24 px, weight 400, padding 20/16/24; history and statistics graph cards: no icon, a 24 px `chevron-right` (`ha-icon-next`) in primary text colour on the right, padding-bottom 0; entities card: optional icon left of the title, padding 0/18/0/8 |
| tile | min height 56, icon 36 px circle with the state colour at 20 %, name 14/500, state 12/400 in primary text colour |
| person without picture | `mdiAccount` icon (`account`); `ha-user-badge` initials = first letter of up to three words (`computeUserInitials`), only where HA shows a user rather than a person entity |
| entity row | 40 px state badge, name 14, secondary in secondary text colour, 8 px between rows |
| entity card value | 28 px, unit 16 px secondary, name 16/500 secondary |
| badge | 36 px high pill, label 10/500 secondary, content 12/500; person badge shows the name as content, the state only as label |
| heading card | 16 px, weight 400, icon 18 px; subtitle 14/500 secondary |
| switch | track 48×24 with 1 px border, thumb 18; off: `#202020` / border `#7a7a7a` / thumb `#989898`; on: `#002e3e` / border `#009ac7` / thumb `#37c8fd`. In entity rows (`ha-entity-toggle`): 38×20, thumb 14 |
| view tabs | 14/500, inactive opacity 0.8, active 2 px underline in the header text colour, 16 px side padding |
| header | 56 px, 1 px bottom border |
| sidebar rail | 56 px wide, items 48×40, radius 4, selected item primary colour with 12 % background |
| dialog | 580 wide, radius 24, title 20/500, backdrop `brightness(68%)` |
| Assist header | title “Assist”, next to it the pipeline name as a small neutral plain button (14/500, secondary colour) with `chevron-down` |
| Assist bubbles | 16 px text, radius 16 with one square corner; user `--primary-color` with white text, HA `--secondary-background-color` |
| spacing scale | 4 px steps, `--ha-space-1` … `--ha-space-20` |
| sections view | 12-column grid per section, 8 px gap, row height 56 |
| charts | text in primary text colour, axis names secondary, axis labels 12 px, split lines in the divider colour, no axis line, line width 1.5, tooltip on card background with divider border; statistics bars at 50 % fill with a 1.5 px border; energy device bars solid with a 4 px radius at the end |

## Scale on the projector

The stage is 1920×1080. Every size token is multiplied by `--deck-zoom`, which is 2 on the
projector: the deck looks like HA on a 960×540 screen zoomed to 200 %. Body text is then
28 px, card headers 48 px, chart labels 24 to 28 px, badge labels 20 px (the smallest text),
and the slide headline 56 px. The presenter view and the settings screen use zoom 1 because
they are read up close. `kit.html?zoom=1` renders the kit at HA's own size for the side-by-side
comparison in `vergleich/`.

## Deviations from HA, and why

- **Card background `#202020` instead of `#1c1c1c`, divider alpha 0.16 instead of 0.12.**
  The difference between page (`#111`) and card (`#1c1c1c`) is 11 grey levels; a projector in
  a lit barn shows both as black. `#202020` is HA's own `--ha-color-neutral-10` (the dark
  `--ha-color-surface-default`), and the slightly stronger border keeps the card edge visible.
- **Line width 2 px instead of 1.5 px** (times the zoom), for legibility at distance.
- **Minimum text size on stage.** Readable text (names, states, labels a sentence depends on) is
  at least 28 px on stage, i.e. 14 HA-px: HA's badge label (10) and tile state (12) are kept for
  chrome nobody has to read. 24 px (12 HA-px) is allowed only for dense chart labels such as
  axis ticks and long category lists. `K.badge({ size: "l" })` is the readable badge: content at
  14 HA-px, the name as content.
- **Meaning colours instead of HA's graph palette.** HA colours series by index
  (`--color-1` `#4269d0`, …). The deck uses three meanings on every chart: `room` = HA primary
  `#009ac7`, `point` = HA accent `#ff9800`, `rest` = HA neutral-40 `#5e5e5e`. The palette
  validator from the dataviz skill passes CVD separation and contrast for room ↔ point
  (ΔE 22.6 protan) on the dark card; it flags `#ff9800` as lighter than its categorical band,
  which is intended: the point must be the loudest mark on a slide. Rest was neutral-50
  `#7a7a7a` until the design review: on the projector it sat too close to the room blue
  (contrast 1.3:1). Neutral-40 gives 2.0:1 against room, 3.0:1 against point and still 2.5:1
  against the card, so grey bars stay visible but recede.
- **Room colour only where it separates.** `roomColor: "auto"` (the default) paints the
  channels whose people sit in the room blue only when the chart also has keyed channels that
  are not in the room; a chart where everyone present is also everyone shown stays grey.
  FERNBEDIENT is never painted as room.
- **Chart axes.** The y unit sits 14 HA-px from the tick labels (HA's own gap), also when a
  mark line is drawn; mark labels sit above the unit. Date and year x-axes get no axis name
  (the ticks say what they are); `showUnit: true` brings it back. The last tick label is
  always drawn, and a partial last period (`x.partial`) is drawn dashed and labelled. Scatter
  and dot marks are fully opaque (HA's ECharts default is 0.8, which greys the colours on a
  projector).
- **Emoji font.** HA uses the system emoji font. The deck bundles a subset of Noto Color Emoji
  (COLRv1, SIL OFL 1.1) as `vendor/emoji/deck-emoji.woff2`, first in the emoji stack, so the
  laptop that runs the talk renders the same glyphs as the build machine.
  `scripts/build_emoji_subset.py` rebuilds it from the emoji used in the slides and notes.
- **Sensor values in a tone colour.** HA writes entity card values in primary text colour; the
  deck can colour the value with a meaning colour (`tone`) to tie a number to a chart.
- **Headline letter spacing** stays at −0.012 em: with HA's 0 the longest headlines break onto
  a third line at 56 px.
- **Settings screen** gets HA's sidebar rail on the left (cog selected), so it reads as a
  settings page rather than a floating card.
- **Direct labels instead of HA's legend chips** under charts, and one context line under each
  chart. HA's history cards put a legend below; on a slide the label sits at the data.
- **Bars** use the energy-devices style (solid, 4 px radius at the end) rather than the
  translucent statistics bars, because 50 % fills wash out on a projector.
- **Slide headline.** HA has no slide title. It sits where HA puts a sections-view header
  (`hui-view-header`, a text-only markdown card with a heading): left-aligned above the cards,
  28 px bold (= 56 px on stage), at most about 760 HA-px wide, `text-wrap: balance`.
- **Person tiles** use HA's person icon (`account`) or a channel picture; initials
  (`ha-user-badge`, `computeUserInitials`) only with `showInitials`. The state badge on the tile
  follows `hui-tile-card` for person entities (home, away, plus “Unterwegs?” for unsure).
- **Settings → Personen** keeps HA's layout (intro column, list card, subpage tab) but lists all
  39 channels in three columns with a switch each, which HA's person page does not have.
- **Logbook** uses the list layout of the 2026.10 logbook (icon node on a rail, subject in medium
  weight, time below), with the message inline after the subject.
- **Top bar actions**: search and Assist only (no pencil). With the tenth tab (Geld) the tabs use
  12 instead of HA's 16 px side padding (`.ha-tab` in `kit.css`), so ten view tabs fit at zoom 2.
- **Layout presets.** HA sections views size cards freely; the deck limits itself to the
  presets `12`, `8+4`, `6+6` and `4+4+4` (`K.view({ layout })`) so slides line up with each
  other.
- **Reference screenshots that the demo cannot produce**: the logbook card (the demo has no
  logbook integration) and an Assist answer (the demo's pipeline fails to load; `07-assist.png`
  shows the dialog chrome with that error). Both are built from the source files above.

## Reference screenshots (`referenz/`)

`01` sections view (overview), `02` areas dashboard, `03` top bar with view tabs (views
injected through `lovelace.saveConfig`), `04` more-info of a sensor with the history graph,
`05` more-info of a light, `06` more-info of a switch, `07` Assist dialog, `08` Settings →
Personen, `09` sidebar expanded, `10` energy dashboard, `11` card types (entity, markdown,
entities with switches, history graphs, statistics graph, glance), `12` tiles, badges, person-like
tiles, entities with "last changed", button and gauge cards, three view tabs.

Taken with Playwright (Chromium) by `scratchpad/work/demo-ref.js` and `demo-ref2.js` of the
build session; not part of the deck.

## Fidelity check (`vergleich/`)

`01`–`05`: reference on the left, `kit.html?zoom=1` on the right at the same size. `06`: the
same reference next to the kit at stage scale. Differences fixed after the first round:
tile icon background clipped the person state badge, logbook value column wrapped oddly,
control bar track was solid, chart category labels were clipped and thinned out, slope labels
were missing, mark labels collided with axis names.
