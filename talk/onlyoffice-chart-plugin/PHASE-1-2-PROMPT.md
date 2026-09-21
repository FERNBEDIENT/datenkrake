# Brief: make the Datenkrake chart plugin easy to use (phase 1) and add custom charts (phase 2)

The ONLYOFFICE panel plugin **Datenkrake-Diagramme** already works: it searches about 6,900
charts, inserts them on a slide with source line and speaker note, and swaps or updates them on
double-click. The people writing the CCC talk still say it is **very hard to find good charts**.

- **Phase 1** makes finding easy: a start page, one card per chart idea instead of 48 near copies,
  a search that understands plain words, ranking by what a chart actually says, favourites and
  collections, and a way to freeze app charts for the talk.
- **Phase 2** lets people make their own chart in the house style: pick a metric, a scope
  (all channels, some channels, a channel group, a video) and a form, get both variants with
  caveat and source line, and insert it like any other chart.

Build both, deploy them, and test them in the real editor. Phase 3 (AI tools in Office-KI) is not
part of this brief, but design the API of section 5 so that phase 3 can use it unchanged.

---

## 1. What exists (read these first)

| What | Where |
|---|---|
| Plugin source, build, deploy, README | `talk/onlyoffice-chart-plugin/` (`README.md` first) |
| Plugin code | `plugin/index.html`, `plugin/styles.css`, `plugin/scripts/app.js` (one file, ~1,000 lines) |
| Audit index build | `build_index.py` → `dist/index.json` (schema 2), `dist/thumbs/`, `dist/SHA256SUMS` |
| App/Grafana screenshots | `render/render_app.py`, runs nightly on VM 102, pushes `app/index.json` + PNGs to VM 100 |
| Deploy | `server/deploy.sh plugin | charts | server` |
| Servers, gotchas | the `rathli-server` skill, `HANDBOOK.md`, section *slides.internal.fernbedient.com* (chart plugin + render job described there) |
| Audit charts and their metadata | `analysis/audit-2026-09-12/figures/simple/` (`manifest.csv`, `README.md`, `COVERAGE.md`) |
| Metric catalogue | `analysis/audit-2026-09-12/data-snapshot/metric_census.csv`, `cx-cache/corpus_refs.json` |
| Render pipeline | `analysis/audit-2026-09-12/scripts/cx_registry.py`, `cx_metrics.py`, `93_render_lib.py`, `dk.py`, drivers `94_…`, `95_…`, `98_…` |
| Snapshot data (frozen 2026-09-12) | repo root `data/csv-2026-09-12/*.csv.gz` (338 MB), `data/parquet-2026-09-12/` (298 MB), `analysis/audit-2026-09-12/data-snapshot/cx-cache/` (34 MB) |
| House style | `talk/tokens.json`, geometry from `talk/deck_lib.py` (read by `build_index.py`) |
| Python | `.venv-analysis/Scripts/python.exe` |

**Running system (all checked on 2026-09-13):**

- Editor: Nextcloud `slides.internal.fernbedient.com` + ONLYOFFICE Document Server 9.4.0 at
  `office.internal.fernbedient.com` (VM 100, `ubuntu@62.176.249.203`). Users work in **Firefox**.
- Plugin code: `/opt/datenkrake-charts/plugin` (served by host nginx with `no-cache`, also
  bind-mounted into the container). Chart library: `/var/lib/datenkrake-charts/public/`
  (`index.json`, `thumbs/`, `png/{mit-hinweisen,ohne-hinweise}/`, `app/…`), served at
  `/datenkrake-charts/` from `/etc/nginx/snippets/datenkrake-charts.conf`.
- Access: only `/datenkrake-charts/` is gated by oauth2-proxy (`/opt/datenkrake-charts/`,
  container `datenkrake-charts-oauth2-proxy`, `127.0.0.1:4182`) against the authentik group
  `realm-datenkrake`. Data requests without session get a JSON 401; the panel opens a login popup.
- App screenshots: 3,246 charts (82 all-channel app, 1,293 per channel, 1,849 per video, 22 Grafana),
  re-rendered every night at 01:30 Europe/Berlin (takes about 2 h).
- Another panel plugin, **Office-KI** (`/opt/office-ai/`), autostarts for everyone. Do not touch it.

## 2. Why charts are hard to find (the problem to solve)

Measured on the current data, not assumed:

- 3,635 audit charts + 3,246 app charts. Per-channel charts exist once per channel, so the same idea
  shows up 47 times in a result list.
- Most audit headlines are templates ("Füllwörter des Kanals: wie häufig welcher Wert vorkommt").
- Every audit chart has a readable one-line statement in `manifest.csv` column **`claim`**
  (e.g. "Die Mitte liegt bei 84, also höher als im Gesamtbestand (17)."). It is not in the index,
  not shown and not searchable. 552 of 819 channel charts compare the channel with the whole corpus.
  `callout` is only a flag; the text is in `claim`. Use the **last manifest row per path**.
- Corpus reference values per metric: `cx-cache/corpus_refs.json` (438 metrics; keys like `p50`,
  `top_cat`, `top_share`, `shares`, `curve`). The channel's own value exists only inside the claim.
- App charts carry `title`, `caveat` (the card note), `page`, `topic`, `channel`, `video`, `views`.
- Nothing is ranked or curated, except `figures/simple/README.md` (the simplified versions of the
  figures named in `FINDINGS.md`) and the 10-chart sample in `COVERAGE.md`.
- The panel has ten filter dropdowns; they help only people who already know the vocabulary.

## 3. Decisions to confirm with the user before building

Ask these in one question round at the start. The recommended default is listed first.

1. **Favourites and collections:** shared by everyone in `realm-datenkrake` (recommended: the talk
   is team work) or private per person.
2. **Freezing app charts for the talk:** a per-deck switch "Stand einfrieren" that stops stale
   warnings for app charts and keeps the exact image (recommended), or keep everything current.
3. **Custom chart data:** the frozen audit snapshot of 2026-09-12 (recommended: consistent with every
   other audit number in the talk) or live data.
4. **Snapshot data on VM 100:** phase 2 needs the snapshot on the web VM. `comments` contains
   commenter names and texts. Confirm that this copy may live there (root-only, not served).
5. **Seed list of questions** for "Nach Frage" (section 4.1): show your draft and let the user edit it.

## 4. Phase 1: finding

UI in German, plain, dark/light theme as now, no emoji in chrome, no decoration. It must work for
someone who never read the audit.

### 4.1 Start page (replaces the flat list when the search box is empty)

Sections, each a short horizontal or vertical list of cards with thumbnail, title and claim:

- **Empfohlen:** the curated set (from `figures/simple/README.md`) plus the top-ranked chart per
  topic (section 4.4). A file `curation.json` in the plugin folder lets the team pin or hide charts.
- **Nach Frage:** 10–15 plain questions, each mapping to a saved query (text + filters + optional
  chart families), e.g. „Wie wächst ein Kanal?“, „Wo sitzt die Werbung im Video?“, „Wann wird
  hochgeladen?“, „Wie unterscheiden sich große und kleine Kanäle?“, „Worüber wird kommentiert?“.
  Stored in `questions.json`; the user reviews the list (decision 5).
- **Zuletzt benutzt:** charts this person previewed or inserted (localStorage is fine).
- **Schon im Deck:** charts already on any slide of the open presentation, read from the OLE objects
  (`Api.GetPresentation()` → slides → `GetAllOleObjects()` → `GetData()`, kind `datenkrake-chart`).
  Clicking one jumps to that slide if the API allows, otherwise opens its preview.
- **Favoriten / Mappen** (section 4.5).

### 4.2 One card per chart idea ("family")

Group charts that show the same thing for different entities:

- audit `gx_`/`cx_`: family = metric id (`gx_` is the "Alle Kanäle" member);
- audit `vx_`: family = video chart kind (`aufrufe`, `likes`, …);
- app charts: family = page template + title slug without channel/video
  (e.g. `kiosk-c/*/inhalt/typische-wiederholungs-kurve`);
- Grafana: one family per panel.

A family card shows the best member (ranking) and a member picker: "Alle Kanäle", a channel list
with search, and for videos the most-viewed first. Filters still apply to members. A toggle
"Einzelne Abbildungen zeigen" restores the flat list.

### 4.3 Search that understands plain words

- Search the claim text, title/headline, metric label, channel handle and title, video title,
  page label, caveat (lower weight).
- **Entities become chips:** a token that matches a channel handle or title (case/diacritic-folded,
  also "c't" → `ct3003`) is turned into a removable channel chip instead of free text. Same for level
  words ("Video", "Kanal", "alle Kanäle"), source words ("Grafana", "App") and channel groups
  ("große Kanäle" → size over 100.000).
- **Synonyms:** `synonyms.json` (German), e.g. Werbung ↔ Sponsor, Werbeblock, Anzeige; Aufrufe ↔
  Views, Klicks; Abos ↔ Abonnenten; Uhrzeit ↔ Tageszeit; Länge ↔ Dauer. Show "auch gesucht: …".
- **Typos:** accept one edit for tokens of 5+ characters. Stay instant: build the vocabulary once
  at load; no request per keystroke.
- Show why a result matched (the matched claim fragment, highlighted).
- Filters: keep all current ones, but show only Quelle, Ebene, Kanal; the rest under
  "Mehr Filter". Active filters as chips above the results.

### 4.4 Ranking ("Aussagekraft")

Compute a score per chart in the build (documented formula, weights in one place, printed in the
build report). Inputs, all read-only from existing files:

- **Deviation from the corpus** for channel charts: channel value vs `corpus_refs.json`. Compute the
  channel value with the registry (section 6.1) during the build and store it; fall back to parsing
  the claim ("höher/niedriger als im Gesamtbestand", numbers) only where the registry cannot give it.
  Do not re-derive thresholds: `93_render_lib.py` uses `rel > 1.15` / `< 0.87` for its wording.
- **Support:** `n` (log-scaled); penalty for charts close to the gate (20 values, 30 for pairs).
- **Has a claim with a comparison**; penalty for caveats that say the chart measures an artefact
  (see `COVERAGE.md`: e.g. punctuation-based sentence metrics, pipeline bookkeeping).
- **Video charts:** channel rank by views (`video_selection.csv`).
- **Team signals:** favourites and inserts (section 4.5), capped so they cannot dominate.
- **App charts:** a small base score, higher for pages curated in `curation.json`.

Default sort is relevance (search) or Aussagekraft (no search). Show the score as plain words on
the card ("deutlich über dem Gesamtbestand", "wenige Datenpunkte") — never as a number.

### 4.5 Favourites, collections, usage

A small service (the same one as phase 2, section 5) stores favourites (star), collections
("Mappen", e.g. „Kapitel 3 · Werbung“) with ordered members and a note, and usage events
(preview, insert). Identity: the oauth2-proxy user (see section 5). Shared or private per
decision 1. The panel shows a collection as a list and can insert all members one by one onto the
current and following slides only when the user confirms.

### 4.6 Freeze app charts for the talk (decision 2)

A per-deck switch "Stand einfrieren" in the panel. When on:

- inserting an app/Grafana chart stores a content-addressed copy on the server
  (`/var/lib/datenkrake-charts/public/archive/<sha256>.png`, never deleted by the nightly job) and
  the OLE data records `frozen: true`;
- the stale warning is not shown for frozen charts; the preview offers "Neue Fassung ansehen"
  instead;
- the switch state lives in the deck (e.g. OLE data or a hidden slide-level marker you verify
  survives save/reload), not only in localStorage.

### 4.7 Preview improvements

Larger preview on demand (fit to panel width; click opens a bigger overlay), claim above the
chart, caveat and source below, members of the family as a strip, "Vergleichen" to show two
members side by side.

## 5. Service for phases 1 and 2: `datenkrake-charts-api`

One small backend on VM 100, reachable only through the existing gate:

- Path `https://office.internal.fernbedient.com/datenkrake-charts/api/…`, proxied by nginx to
  `127.0.0.1:<new port>` **behind the same `auth_request`**. Pass the user to the backend:
  enable `OAUTH2_PROXY_SET_XAUTHREQUEST=true` on the existing oauth2-proxy, then in nginx
  `auth_request_set $dk_user $upstream_http_x_auth_request_preferred_username;` (check the actual
  header name) and `proxy_set_header X-Datenkrake-User $dk_user;`. The backend trusts that header
  only from 127.0.0.1 and refuses requests without it.
- Container (docker compose in `/opt/datenkrake-charts-api/`), memory limit, restart policy,
  SQLite in a volume for favourites/collections/usage/custom-chart records.
- Endpoints (JSON, German error messages, versioned under `/api/v1/`):
  - `GET /charts/search?q&source&level&channel&group&topic&limit&cursor` — the phase 1 search and
    ranking on the server too (phase 3 will call it), returns title, claim, caveat, footer, thumb
    URL, family, score words.
  - `GET /charts/:name`, `GET /families/:key`
  - `GET /metrics` (label, unit, table, level, allowed forms, gated/skipped reason),
    `GET /channels` (handle, title, groups)
  - `GET|PUT|DELETE /favorites`, `/collections`, `/collections/:id`
  - `POST /usage` (preview/insert events)
  - phase 2: `POST /custom-charts`, `GET /custom-charts/:id`, `GET /custom-charts?mine=1`
- Keep the static files (index, thumbs, PNGs) served by nginx as now; the API is for queries and
  writes. The panel must still work (search, insert) when the API is down, with a notice.

## 6. Phase 2: custom charts

### 6.1 Render worker (house style, snapshot data)

- Reuse the audit pipeline **without modifying anything under `analysis/`**: import
  `cx_registry`, `cx_metrics`, `93_render_lib` (loaded via `cx.load_render_lib()`), `dk` read-only.
  One chart = `cx.Ctx()` → `reg.build(ctx)` → `spec.fetch(ctx)` → filter → 
  `rl.render(form, rl.Env(…, ref=corpus_refs[id]), payload)`.
- `dk.save_simple` writes into the global `SIMPLE_DIR` and appends to the shared manifest. Redirect
  both at runtime (monkeypatch in the worker) to the service's own output directory and manifest;
  prove with a test that the audit folder and `manifest.csv` are byte-identical after 50 renders.
- matplotlib state is global: exactly **one render process**, a job queue, a timeout per job.
  Load `Ctx` once per worker process (long-lived) and report memory and first/next render times.
- Gates like the drivers: at least 20 values (30 for pairs/cross), otherwise a clear German refusal
  with the actual count. No chart without the metric's caveat. Forms only from the metric's allowed
  forms; never invent a form the registry does not offer for that data shape.
- Data: copy the snapshot (parquet + cx-cache) and the needed scripts into the image or a read-only
  volume (decision 4). Not served, root-only, not in any web root.

### 6.2 What a user can ask for

- **Metric:** searchable picker (census label + unit + table topic), only status `charted`.
- **Scope:** Alle Kanäle · one channel · several channels (compare) · a channel group (from
  `channel_features.csv` groups) · one video (video-level metrics only).
- **Comparison:** channel vs Gesamtbestand (reference line, as the audit does), channel vs group,
  group vs group — use the forms that already support groups/reference lines (`ecdf_groups`,
  reference line in `hist`/`ccdf`/`timeline`); inspect `93_render_lib.py` and list in your report
  which combinations are possible. Do not build new chart forms.
- **Output:** both variants (mit/ohne Hinweise), headline/caveat/footer as PNG metadata like the
  audit; footer starts with `Eigene Abbildung · Stand 2026-09-12 · …` and the parameters are stored
  in the record so the chart can be re-rendered.
- Cache by a hash of the normalised parameters; identical requests return the existing chart.

### 6.3 In the panel

- "Eigene Abbildung" entry on the start page and in every metric preview ("Mit anderem Umfang
  zeichnen" prefilled with that metric).
- A short step form (metric → scope → form → preview). The preview shows the job state and the
  finished chart; errors explain what to change.
- Results appear as source **Eigene** in search and families (with creator and date), can be
  favourited, put in collections, inserted, and re-edited by double-click like other charts
  (OLE data `path: "custom/<id>/<variant>.png"`, sha256).

## 7. Rules

- Do not modify anything under `analysis/`, `apps/`, `infra/`, `kiosk-electron/`, or the Office-KI
  plugin/backend (`C:\Users\info\Downloads\server\onlyoffice-ai`, `/opt/office-ai/`).
- Do not change chart images, manifests or numbers. Custom charts are new files in their own place.
- Do not change the JWT secret, ONLYOFFICE or Nextcloud configuration beyond what this brief names.
- Ask the user before: DNS changes, VM resource changes, exposing anything outside the existing
  `/datenkrake-charts/` gate, and anything in section 3.
- Never read, print or copy existing passwords or `.env` contents. Secrets you create stay on the
  server, root-only.
- Browser tests use throwaway authentik users (group `realm-datenkrake` + one outside it), created
  and deleted by script, never real accounts. Delete their Nextcloud account and data directory
  at the end.
- Commit only if asked. If so: plain message, straight to main, **no Co-Authored-By line**.
- Update `README.md` and the rathli-server handbook section for everything you deploy.

## 8. Traps already hit on this stack (do not rediscover them)

- **Plugin files are cached per `/9.4.0-<hash>/` path by the editor's service worker** and never
  re-requested, no matter the headers. `server/deploy.sh plugin` rotates the hash
  (`documentserver-flush-cache.sh`); users must reload the editor tab. The nginx log after a reload
  shows whether `app.js` was fetched; headless Chrome from this PC has the user's IP, check the UA.
- The editor creates the panel iframe with `scrolling="no"`: `#app` is the scroll container
  (`position: fixed; inset: 0; overflow-y: scroll`). Keep it.
- `EditOleObject`'s callback never returns in 9.4 → the plugin watches the slide for the new data.
  `Asc.plugin.info.data` is reset shortly after `init`; capture it in `init`.
  Double-clicking an OLE object while the panel is open **closes** the panel.
- `AddOleObject` always centres; position afterwards via `callCommand`. `GetText` returns a trailing
  `\r\n`. `SetFontSize` takes half-points; colour via `SetFill(CreateSolidFill(CreateRGBColor()))`.
- One pending `callCommand` callback slot per plugin frame: queue commands.
- nginx: `return` runs before `auth_request` — a gated location must serve a file or proxy.
- `rrsync` accounts need a real shell (`/bin/sh`); `nologin` breaks the rsync protocol.
- The login popup loses `window.opener` after authentik; the panel polls `version.json`.
- Filter value `""` means "no restriction": never use `""` as a real category code.
- Test on a **copy** of a deck in the throwaway user's home, never on the CCC-Talk team folder.
  After an editing session wait until Nextcloud has the saved file before re-uploading.
- Writing JS through inline shell/python quoting has corrupted escapes (`\u0300` became a literal
  combining character). Write files with the editor tool and run `node --check`.

## 9. Done means

Test each item in the deployed editor in a real browser (Playwright with `channel: "chrome"`
is set up on this PC; also check once that Firefox gets the new plugin files).

1. With an empty search the start page shows Empfohlen, Nach Frage, Zuletzt benutzt,
   Schon im Deck (with the charts of the test deck) and Favoriten.
2. Search "simon42 werbung" turns simon42 into a chip and lists ad charts of that channel first;
   "Werbeblöcke" and a typo ("Wiedergabeintensitat") find the right families; each result shows
   its claim with the matched part highlighted. Time from keystroke to painted list under 50 ms.
3. A metric that exists for 47 channels appears as one family card; picking a channel member
   previews and inserts that exact chart.
4. The top 10 of "Empfohlen" and of three questions are listed in the report with their score
   inputs, and the user judged them.
5. A favourite and a collection made by user A are visible to user B (or not, per decision 1),
   survive a reload, and are removed when deleted.
6. With "Stand einfrieren" on, an inserted app chart shows no stale warning after the next nightly
   render (simulate by changing its sha in the app index on a test copy), and its archived image is
   still reachable.
7. A custom chart "Sprechtempo: simon42 gegen Gesamtbestand" and one for a channel group render
   both variants, insert with source line and caveat, appear under source Eigene, and re-open by
   double-click. The same request a second time returns the cached chart immediately.
8. A request below the gate is refused with the count; a metric/form combination the registry does
   not allow cannot be chosen.
9. After 50 custom renders, `analysis/` (including `manifest.csv`) is byte-identical to before.
10. The panel still searches and inserts when the API container is stopped.
11. Build and existing tests still pass: `build_index.py` hash check, the insert / re-edit / stale
    checks from the first build (69 checks), the filter checks. Put your tests under
    `talk/onlyoffice-chart-plugin/test/` so they survive this session.
12. Throwaway users and their Nextcloud data are deleted.

## 10. Report back

- What you built, where it runs, screenshots of the start page, a family card, a search with
  chips, a collection, the custom-chart form and an inserted custom chart.
- The ranking formula and weights, and the top-10 lists with the user's verdict.
- Search timings, index/API response sizes, render worker memory and render times.
- Which custom comparisons are possible with the existing forms, and which are not.
- Every ONLYOFFICE API name that behaved differently than documented.
- Decisions from section 3 and how the user answered.
- Anything in the data that looked wrong (report, do not fix).
