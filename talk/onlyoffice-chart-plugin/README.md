# Datenkrake-Diagramme: ONLYOFFICE plugin for the talk deck

A side panel in the ONLYOFFICE presentation editor on slides.internal.fernbedient.com. It finds
any chart of the audit (`analysis/audit-2026-09-12/figures/simple/`), of the Datenkrake app and
of Grafana, or draws a new one in the audit's style, and puts it on the current slide. Existing
charts are never changed.

## Finding a chart

- **Start page** (empty search): *Eigene Abbildung zeichnen*, *Empfohlen* (the charts pinned in
  `plugin/data/curation.json`, then the best-scored chart of each topic), *Nach Frage*
  (`plugin/data/questions.json`), *Zuletzt benutzt* (this browser), *Schon im Deck* (every
  Datenkrake chart on the slides of the open presentation; a click jumps to the slide),
  *Favoriten* and *Mappen* (shared by the whole team).
- **One card per chart idea.** A family is the same quantity for different channels or videos:
  `m:<metric>` for audit metrics (all channels, each channel, custom charts), `v:<kind>` for the
  video charts, `ch:<template>` for the older channel figures, `app:c/<tab>/<title>`,
  `app:v/<tab>/<title>`, `app:g/<page>/<title>` for app screenshots, `grafana:<panel>`. The card
  shows the best member; the preview has a member picker (channel search, videos by views) and a
  strip of thumbnails. *Einzelne Abbildungen zeigen* switches back to one row per chart.
- **Search** (`plugin/scripts/search.js`): channel names ("simon42", "c't"), channel groups
  ("große Kanäle"), level words ("Video", "Kanal", "alle Kanäle") and source words ("Grafana",
  "App", "Eigene") become removable chips. Every other word must match the headline, metric
  label, claim, channel, video title, page, topic/form labels or (lower weight) the caveat.
  Synonym groups from `plugin/data/synonyms.json` widen a word ("auch gesucht"); a word of five
  or more letters that occurs nowhere accepts one typo. The matched words are marked in the card.
  The vocabulary is built once at load; a query is a loop over the prepared charts, and while a
  word is typed further only the previous hits are searched again.
- **Filters:** Quelle, Ebene, Kanal visible; Themenbereich, Messgröße, Diagrammart, Kanalgruppe,
  Videobild, Hinweis, Datenpunkte and Sortierung under *Mehr Filter*. Active filters show as chips.
- **Aussagekraft** (`ranking.py`, all weights in `WEIGHTS`): a score per chart from the
  deviation of a channel's value from the corpus (the channel value is computed with the audit
  registry by `build_channel_values.py`), support (log n), closeness to the gate, a claim with a
  comparison, artefact penalties (collector bookkeeping, punctuation-based sentence metrics),
  video rank in the channel, curation, and team signals (favourites, inserts, capped). The card
  shows it as words ("deutlich über dem Gesamtbestand", "wenige Datenpunkte"), never as a number.
  `build_index.py` prints the weights and the top charts per level; `test/ranking_report.mjs`
  prints the top 10 of *Empfohlen* and of questions with every input.

## Putting it on a slide

- **Insert:** image fitted into the deck's figure box, source line as its own text box
  (JetBrains Mono 13 pt, `ink3`), caveat in the speaker notes as `[chart name] headline. Hinweis: …`.
- **Re-edit:** the image is an OLE object whose data (`kind: datenkrake-chart`, `v: 2`) holds
  path, chart name, variant, metric, sha256 and footer. Double-clicking it opens the panel on that
  chart. Switching the variant or picking another chart replaces it in place and rewrites the
  source line and the note.
- **Stale:** if the stored sha256 differs from the current index, the panel says
  "Diese Abbildung wurde neu erzeugt" and offers to update the slide.
- **Stand einfrieren:** a per-deck switch, stored as the custom document property
  `datenkrake-freeze` (survives save and reload). While it is on, inserting an app or Grafana
  chart stores a content-addressed copy on the server (`archive/<sha256>.png`, never touched by
  the nightly job) and the slide points at it (`frozen: true`). A frozen chart shows no stale
  warning; the preview offers *Neue Fassung ansehen*.
- **Mappen:** ordered lists of charts with a note. *Alle einfügen* puts them one by one on the
  current and the following slides (missing slides are appended) after a confirmation.

## Drawing your own chart

*Eigene Abbildung* (start page, or *Mit anderem Umfang zeichnen* in the preview of any metric
chart): metric (only status `charted`), scope, form, preview. The service draws it with the
audit's own code from the frozen snapshot of 2026-09-12, in both variants, with the metric's
caveat and a footer `Eigene Abbildung · Stand 2026-09-12 · …`; the parameters are stored so the
chart can be drawn again. Identical requests return the existing chart.

| Scope | Form | How |
|---|---|---|
| Alle Kanäle | the metric's census form | like `94_corpus_charts.py` |
| ein Kanal gegen den Gesamtbestand | the census form (pairs: hexbin > 500 values, else scatter) | like `95_channel_charts.py`, corpus reference line |
| ein Kanal ohne Vergleich | the census form | channel payload, no reference |
| eine Kanalgruppe gegen den Gesamtbestand | the census form | channels of the group, corpus reference line |
| mehrere Kanäle (2–4) | `ecdf_groups` | one number per entity only |
| Kanalgruppen (2–4) | `ecdf_groups` | one number per entity only |
| ein Kanal gegen eine Kanalgruppe | `ecdf_groups` | the group without that channel |
| ein Video | `trajectory` / `position` / `timeline` | `98_video_charts.draw()`: Aufrufe, Likes, Wiedergabe-Intensität, Werbeblöcke, neue Kommentare |

Not possible with the existing forms: comparisons of category, share, word-list, time-series,
position or cross-table metrics between channels or groups (no grouped form for those shapes),
a channel or group scope for metrics with one value per channel (n would be the number of
channels), and a group reference line (the renderers label a channel chart's line "im
Gesamtbestand"). Below the gates (20 values, 30 for pairs and cross tables, 20 per group) the
request is refused with the actual count.

## Layout

| Path | What |
|---|---|
| `build_index.py` | manifest + census + tokens + deck geometry + curation + channel values → `dist/index.json` (schema 3: claim, family, score, score words), `dist/thumbs/*.webp`, `dist/SHA256SUMS`, `dist/build_report.json`. Fails if a PNG is missing or its hash differs from the manifest, or a pinned chart does not exist. |
| `build_channel_values.py` | channel value per `cx_` chart with the audit registry → `data/channel_values.json` (with a digest of its inputs; `build_index.py` ignores a stale file) |
| `ranking.py` | the Aussagekraft formula and its weights |
| `make_icons.py` | toolbar icons in `plugin/resources/` |
| `plugin/` | the plugin: `config.json`, `index.html`, `styles.css`, `scripts/model.js` (index → charts and families), `scripts/search.js` (search), `scripts/app.js` (panel), `data/{curation,questions,synonyms}.json` |
| `server/deploy.sh` | `plugin`, `charts`, `server`, `snapshot` or `api` deploy to VM 100 |
| `server/docker-compose.yml`, `server/nginx-datenkrake-charts.conf`, `server/login.html` | the gate in front of the chart library and the API |
| `server/api/` | `datenkrake-charts-api`: `server.mjs` (Node 22, no dependencies), `render_worker.py`, `Dockerfile`, `docker-compose.yml` |
| `server/authentik_charts.py` | creates the authentik app `datenkrake-charts` (run on VM 103) |
| `render/` | nightly screenshots of the app and Grafana (VM 102) |
| `test/` | `search.test.mjs`, `api_smoke.mjs`, `render_isolation.py`, `ranking_report.mjs`, `browser/*.mjs` |

Geometry comes from `talk/deck_lib.py` (`s_figure`), colours and font from `talk/tokens.json`,
both read at build time. The build fails if `s_figure` no longer has the expected shape.

## The API: datenkrake-charts-api

`https://office.internal.fernbedient.com/datenkrake-charts/api/v1/`, only behind the chart
library's oauth2-proxy gate. nginx takes the user from the auth answer
(`OAUTH2_PROXY_SET_XAUTHREQUEST=true`, `X-Auth-Request-Preferred-Username`) and passes it as
`X-Datenkrake-User`; the service trusts that header only from loopback and refuses requests
without it. JSON, German error messages.

| Endpoint | |
|---|---|
| `GET charts/search?q&source&level&channel&group&topic&metric&form&kind&caveat&minn&sort&families&limit&cursor` | the panel's search and ranking; family cards with title, claim, caveat, footer, thumbnail and PNG URLs, score words, matched words |
| `GET charts/:name`, `GET families/:key` | one chart; all members of a family |
| `GET metrics` | label, unit, table, topic, level, allowed scopes and forms, status and reason |
| `GET channels` | handle, title, groups; every group with its channels |
| `GET questions`, `GET signals`, `GET me`, `GET health` | question list; team signals and weights; user; health (no user needed) |
| `GET/PUT/DELETE favorites` | shared stars (`PUT {chart}`, `DELETE ?chart=`) |
| `GET/PUT collections`, `GET/PUT/DELETE collections/:id` | Mappen: name, note, ordered items `{chart, variant, note}` |
| `POST usage` | `{events: [{event: preview\|insert, chart, variant}]}` |
| `POST archive` | `{chart}` → archived copy of an app/Grafana chart for frozen decks |
| `POST custom-charts`, `GET custom-charts/:id`, `GET custom-charts?mine=1` | `{metric, scope: all\|channel\|channels\|group\|groups\|video, channels, group, groups, compare: corpus\|none\|group, video}`; 202 while queued/drawing, 200 when done, refused or cached |

One render process draws one chart at a time (a queue, 180 s per job, restarted after a
crash). It imports `cx_registry`, `cx_metrics`, `93_render_lib` and `dk` from a read-only copy
of the audit and only redirects `dk.save_simple`'s destination and footer at runtime;
`test/render_isolation.py` draws 50 charts against this checkout and checks that `analysis/`
(including `manifest.csv`) is byte-identical afterwards. SQLite (favourites, collections, usage,
custom-chart records) in `/opt/datenkrake-charts-api/data`. When the API is down the panel says
so; search and insert keep working.

## Updating

After charts were regenerated:

```bash
.venv-analysis/Scripts/python.exe talk/onlyoffice-chart-plugin/build_channel_values.py   # when cx_ charts changed
talk/onlyoffice-chart-plugin/server/deploy.sh charts
```

This rebuilds the index (the manifest's **last** row per path is current), uploads the PNGs,
checks every hash on the server and only then publishes the new index. Slides that carry an
older version show the stale warning on the next double-click.

After changing the plugin (including `data/*.json`): `server/deploy.sh plugin`. The editor's
service worker keeps plugin files in the browser per editor version path and never asks the
server again, so the script also rotates that path (`documentserver-flush-cache.sh`, no
restart) and restarts the API (it loads `model.js` and `search.js` from the plugin folder).
Users get the new code after reloading the editor tab. Curation changes need `deploy.sh charts`
too (the score is part of the index).

After changing the service: `server/deploy.sh api`. After the snapshot or the audit scripts
changed: `server/deploy.sh snapshot` (root-owned copy in `/srv/datenkrake-charts-snapshot`,
group 10001, not served).

## Tests

```bash
node talk/onlyoffice-chart-plugin/test/search.test.mjs              # search, chips, families, filters, timing (no browser)
node talk/onlyoffice-chart-plugin/test/api_smoke.mjs                # the API against a local instance (or API_BASE through an ssh tunnel)
.venv-analysis/Scripts/python.exe talk/onlyoffice-chart-plugin/test/render_isolation.py   # 50 renders, analysis/ unchanged
LOCAL_PLUGIN=1 node talk/onlyoffice-chart-plugin/test/browser/insert_edit.mjs   # insert, re-edit, stale, double-click, saved file
LOCAL_PLUGIN=1 node talk/onlyoffice-chart-plugin/test/browser/phase1.mjs        # start page, search, families, favourites, Mappen, freeze, API down, outside user
LOCAL_PLUGIN=1 node talk/onlyoffice-chart-plugin/test/browser/custom.mjs        # custom charts in the editor
node talk/onlyoffice-chart-plugin/test/browser/harness.mjs --cleanup            # remove test users after a crash
```

The browser tests create throwaway authentik users (`dk-test-*`, random passwords that stay in
the test process), copy `talk/out/CCC-Talk-v1.pptx` into the test user's own Nextcloud home and
delete users, Nextcloud accounts and data folders at the end. `LOCAL_PLUGIN=1` serves this
checkout's plugin to the test browser only. Screenshots in `test/out/`.

## Charts from the Datenkrake app and Grafana

The web app, the kiosk and Grafana draw their charts live in the browser, so there are no files
for them. `render/render_app.py` takes screenshots of them every night on VM 102:

- inside the Playwright image (`render/Dockerfile`) on the compose network, so it opens
  `http://web:3010` and `http://grafana:3000` directly, without SSO and without exposing anything;
- all-channel pages (dashboard, network maps, kiosk tabs), the kiosk channel tabs for all 47
  channels, the kiosk video tabs for the 1,014 videos that also have audit charts
  (`render/targets.json`), and 23 Grafana time series (read-only service account `charts-render`);
- every chart card is shot without its heading and note; the heading becomes the title, the note
  the caveat, and the source line reads `Datenkrake-App · Stand <date time> · <page>`;
- a page that fails keeps its charts from the previous night;
- `run.sh` pushes `png/`, `thumbs/`, then `index.json` to VM 100 through the account `chartsync`
  (rrsync, can only write `/var/lib/datenkrake-charts/public/app`).

The panel loads `app/index.json` next to the audit index; the filter "Quelle" separates
Audit-Abbildungen, Datenkrake-App, Grafana and Eigene. App charts have one variant. Because the
data changes every night, a chart on a slide shows "Diese Abbildung wurde neu erzeugt" after the
next render unless the deck is frozen.

## Where it runs

- Plugin: `/opt/datenkrake-charts/plugin` on VM 100, bind-mounted into the document server
  container as `sdkjs-plugins/{92168885-74FD-4B53-9EA5-FAE07376A2D6}`. The host nginx serves the
  same folder with `Cache-Control: no-cache`, because the document server would send it as
  immutable for a year.
- Charts: `/var/lib/datenkrake-charts/public/` at `https://office.internal.fernbedient.com/datenkrake-charts/`
  (`custom/` and `archive/` written by the API), gated by oauth2-proxy against the authentik
  group `realm-datenkrake`. The first time, the panel shows a login button that opens a small popup.
- API: container `datenkrake-charts-api` (`/opt/datenkrake-charts-api`, host network,
  `127.0.0.1:4183`, 3 GB memory limit, user 10001, read-only root file system).
- The Nextcloud folder `/Abbildungen` shows the audit PNGs.

Details and server gotchas are in the rathli-server handbook under slides.internal.fernbedient.com.

## Known limits (ONLYOFFICE 9.4)

- `AddOleObject` always centres the object; the plugin moves it into the figure box afterwards.
- The callback of `EditOleObject` does not return in 9.4. The plugin watches the slide for the
  new object instead (30 s timeout).
- Double-clicking a chart while the panel is already open closes the panel (the editor toggles
  the plugin). Close it and double-click again, or click the chart and use "Bearbeiten" in the
  panel.
- The plugin method `GoToSlide` counts slides from 1 (the panel checks the current slide index
  after the first jump). `ApiPresentation` has no `GoToSlide`.
- `ApiCustomProperties` has only `Add` and `Get`; `Add` overwrites an existing property.
- The source line is found again by its text when a chart is replaced. If someone edited that
  text box by hand, the old one stays and a new one is added.
- The older figures (`ch_`, `gl_`, `b_`, `fx_`, `f1_`) have English claims in the manifest; the
  panel shows headline and caveat for them instead.
- In PowerPoint the chart shows as a static picture.
