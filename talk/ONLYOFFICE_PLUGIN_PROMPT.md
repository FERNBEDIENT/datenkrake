# Brief: an ONLYOFFICE plugin that inserts Datenkrake charts into the talk deck

Build, deploy and test a plugin for the self-hosted ONLYOFFICE presentation editor. The
plugin lets the people writing the CCC talk find any of the audit's 3,114 charts, insert it
onto a slide with its source line already in the deck's house style, and later swap or
update it by double-clicking.

The charts are finished. **You are not changing any chart, manifest or number.** You are
building a tool that puts existing charts onto slides.

---

## 1. The environment you are working in

| What | Where |
|---|---|
| Editor (Nextcloud 34.0.3) | https://slides.internal.fernbedient.com |
| ONLYOFFICE Document Server 9.4.0 | https://office.internal.fernbedient.com, docker compose in `/opt/onlyoffice` on VM 100 |
| Server access, DNS, conventions | the `rathli-server` skill. Read its `HANDBOOK.md` first, especially the section for `slides.internal.fernbedient.com` |
| The talk deck | Team folder **CCC-Talk** in Nextcloud, source in `talk/` in this repo |
| House style | `talk/tokens.json` (colours, font), `talk/deck_lib.py` (slide geometry) |
| Charts | `analysis/audit-2026-09-12/figures/simple/` in this repo (not on the server yet) |
| Python | `.venv-analysis/Scripts/python.exe` |

Facts about the running stack, all checked:

* Login is SSO only, through authentik (`identitaet.rathblume.de`). Access is limited to the
  group `realm-datenkrake`.
* Built-in plugins live in the container at
  `/var/www/onlyoffice/documentserver/sdkjs-plugins/{GUID}/`. Anything put there without a
  volume mount is **lost on the next image update**.
* `/opt/onlyoffice` is `0700 root`. Commands that `cd` into it need
  `sudo sh -c "cd /opt/onlyoffice && …"`.
* JWT is enabled on the document server. The secret is in `/opt/onlyoffice/.env`. Do not
  change it, and do not copy it off the server.

## 2. The chart library

**Files.** Every chart exists twice, as a 1500 × 920 or 1500 × 880 px RGBA PNG:

* `figures/simple/mit-hinweisen/` has the highlight label and reference line.
* `figures/simple/ohne-hinweise/` is the same chart without them.

About 470 MB in total. The image contains only the chart. **Title, caveat and source line
are not drawn in the image.** They are in `manifest.csv` and in the PNG's text chunks
(`Title`, `Description` = caveat, `Source` = source line, `Software` = generating script).
All chart text is German, and video titles can contain emoji.

**Scope: three levels, identified by file prefix.**

| Prefix | Per variant | What it shows |
|---|---:|---|
| `gx_<metric>` | 438 | one metric across all 47 channels |
| `cx_<channel>_<metric>` | 819 | 20 key metrics per channel, with a line at the all-channel value |
| `vx_<videoId>_<kind>` | 1,857 | per-video: views/likes over time, replay heatmap, sponsor blocks, comments during collection. Each has a line at the channel's typical value |

That makes 3,114 charts per variant. **The folders also contain 521 older files per variant**
with other prefixes (`ch_` 507, `gl_` 6, `b_` 5, `fx_` 2, `f1_` 1). Leave them out of the
index by default and list them in your report. Ask the user whether they should be offered
at all.

**`figures/simple/manifest.csv`** has 17,840 rows for 7,270 files. Columns include
`figure` (path relative to `figures/simple/`, e.g.
`mit-hinweisen/vx_-0C2NoR92g4_aufrufe.png`), `variant`, `metric`, `headline` (the title),
`caveat`, `footer` (e.g. `Datenkrake-Audit · Stand 2026-09-12 · 442 Messpunkte ·
video_stats`), `level`, `scope`, `n`, `date_range`, `sha256` (first 16 hex characters),
`px_w`, `px_h` and `callout`.

> **Trap:** most paths appear several times, with **different** `sha256` values and an
> **identical** `export_ts`. You cannot pick the current row by date. **The last row in
> file order is the one that matches the file on disk.** This was checked on 300 paths,
> 300 of 300 matched. Build the index from the last row per path. Then recompute
> `sha256(file)[:16]` for every file you ship and fail the build on any mismatch.

**`data-snapshot/metric_census.csv`** (645 metrics) maps `id` (equal to the manifest's
`metric`) to a German `label` and `unit`. Use these for search and display. Metrics with
`status` other than `charted` have no chart, and `reason` says why.

**`figures/simple/COVERAGE.md` and `COVERAGE_INDEX.md`** explain what could not be charted
honestly. Read `COVERAGE.md` before writing any UI text that describes what a chart means.

## 3. What the plugin must do

The UI is in German, and it must work for someone who has never read the audit.

1. **Find.** A side panel with a search field. Search matches the metric's census `label`,
   the chart headline, the channel handle, and the video title from the headline. Filters:
   level (Alle Kanäle / Kanal / Video) and channel. Results show a thumbnail and the
   headline. Search must stay instant over 3,114 entries, with no request per keystroke.
2. **Preview.** Selecting a result shows the chart larger, with its headline, caveat and
   source line, and a toggle **mit Hinweisen / ohne Hinweise**.
3. **Insert.** One button puts the chart on the current slide:
   * **Image:** fitted inside the deck's figure box, keeping its aspect ratio, and centred.
   * **Source line** below it, as a separate text box in the house style (see §4).
   * **Caveat** into the slide's speaker notes. The caveat is the part that stops a chart
     being misread, so it must travel with the chart. If the notes API is not available
     in 9.4, say so in your report. Do not drop the caveat silently.
4. **Re-edit.** Insert the image as an **OLE object** that stores the chart's identity.
   Double-clicking it reopens the panel with that chart and variant selected. The user can
   switch variant or pick a different chart, and the replacement keeps the object's
   position and size.
5. **Stale warning.** The OLE data stores the chart's `sha256`. When the panel reopens and
   the current index has a different hash for that path, show *"Diese Abbildung wurde neu
   erzeugt"* and offer to update it in place.

Out of scope: editing charts, generating charts, and anything that writes to the audit
folder.

## 4. Technical design

**Plugin mechanics.** Check every field and method name against the current docs at
https://api.onlyoffice.com for Docs 9.4. APIs in this family have changed between versions.

* `config.json`: a fresh `asc.{GUID}`, `EditorsSupport: ["slide"]`, a visual variation that
  opens as a side panel, and an OLE-capable variation so double-click reopens the plugin.
* Insert and replace with `window.Asc.plugin.executeMethod("AddOleObject", …)` and the
  matching edit method, passing `data` (JSON: `path`, `variant`, `metric`, `sha256`),
  `imgSrc`, `guid`, `width`, `height`, `widthPix` and `heightPix`.
* In `init(info)`, branch on `info.objectId`: defined means re-edit, undefined means insert.
* Create the source-line text box and write the speaker notes with
  `window.Asc.plugin.callCommand(…)`, passing values in through `Asc.scope`.
* Pass **`imgSrc` as a base64 data URI**, not a URL. That way the saved `.pptx` still
  renders when the chart host is unreachable: PDF export, other machines, PowerPoint.
  In real PowerPoint the OLE object shows as a static picture, which is acceptable.
* Follow the editor's light/dark theme (`onThemeChanged`). Keep the panel plain: no
  gradients, no emoji in UI chrome, no decoration.

**Geometry.** Take it from `talk/deck_lib.py`. Do not invent new values. The slide is
13.333 × 7.5 in (914,400 EMU per inch).

| Element | Position |
|---|---|
| Figure box | x 0.70 in, y 1.32 in, w 11.93 in, h 4.92 in |
| Source line | x 0.70 in, y 6.36 in, w 11.93 in, h 0.42 in |
| Footer rule (exists on slides) | y 6.72 in. **Nothing may be placed below it**: that area is the c3voc lower third |

**House style** comes from `talk/tokens.json`. Read the values at build time, do not copy
them by hand. Source line: JetBrains Mono, 13 pt, `ink3` (#8a8a80). The accent colour
`#cfb88c` is for layout only and is never used on or next to data.

**The index.** A build script (Python, in the plugin's folder) turns the manifest and census
into one compact, versioned JSON index, plus a thumbnail per chart (≈ 320 px wide, WebP or
PNG). The full PNG is fetched only on preview and insert. Report the index and thumbnail
sizes.

**Serving the charts.** The plugin runs in an iframe on `office.internal.fernbedient.com`.
Serve the index, thumbnails and PNGs from the **same origin** under a dedicated path (for
example `/datenkrake-charts/`), so there is no CORS. That host is not currently behind SSO.
The charts are internal, so **confirm access control with the user before deploying.** The
recommended option is to gate only that path with an oauth2-proxy `auth_request` against the
authentik group `realm-datenkrake`, if it works inside the editor iframe. If it does not,
report why and propose an alternative. Do not deploy the charts ungated without an explicit
yes.

Separately, the Nextcloud folder `/Abbildungen` currently points at the **old**
`figures/` directory, not `figures/simple/`. Ask whether it should be switched.

**Code location.** `talk/onlyoffice-chart-plugin/` in this repo. Deploy it into the
container **by a volume mount** added to `/opt/onlyoffice/docker-compose.yml`, so image
updates do not remove it.

## 5. Rules

* Do not modify anything under `analysis/`.
* Do not touch Nextcloud or ONLYOFFICE configuration beyond the plugin mount and the chart
  path, and do not change the JWT secret.
* **Ask the user first** before DNS changes, VM resource changes, or exposing anything new
  to the internet. The session's permission classifier will block these anyway.
* **Never read, print or copy existing passwords** (the Nextcloud `admin` password,
  `.env` files). For browser tests, create a throwaway Nextcloud user with a password you
  generate, add it to `realm-datenkrake`, and delete it when done:
  `sudo -u www-data bash -c "cd /var/www/nextcloud-slides && php occ user:add …"`.
* Do not commit unless the user asks. If they do: plain messages, no co-author line.
* Record the plugin, its mount, the chart path and its access control in the
  `rathli-server` handbook under `slides.internal.fernbedient.com`.

## 6. Traps already hit on this stack

* **Frontend silently does nothing** → check the browser console first, before the
  backend. nginx served `.mjs` as `application/octet-stream` until `text/javascript mjs;`
  was added to `/etc/nginx/mime.types`. Make sure every file type you serve (`.json`,
  `.webp`, `.mjs`, `.wasm`) gets the correct `Content-Type`.
* `pkill -f "<pattern>"` inside an `ssh '…'` command matches the SSH command itself and
  kills the session (exit 255). Use `fuser -k <port>/tcp` or a PID file.
* The Nextcloud first-run wizard modal blocks clicks in automated tests. It is already
  disabled on this instance. If a test click times out, look for a modal first.
* In the Files app, file names render as two elements (basename and `.pptx`). Select by
  basename.
* A Playwright setup already works on this machine: `playwright-core` with
  `chromium.launch({ channel: 'chrome' })`. Log in via `/login?direct=1`.

## 7. Done means

Test each item in a real browser against the deployed editor, not only by reading code.

1. The plugin appears in the presentation editor for a `realm-datenkrake` user, and not
   for someone outside the group, if you implemented gating.
2. Searching "Helligkeit", a channel handle, and a word from a video title each return the
   expected charts quickly.
3. Inserting a `gx_`, a `cx_` and a `vx_` chart each places the image inside the figure
   box with its aspect ratio kept, the source line at the specified position, and the
   caveat in the speaker notes.
4. Double-click reopens the panel with that chart selected. Switching to *ohne Hinweise*
   replaces the image in place.
5. Changing the stored hash in a test object triggers the stale warning.
6. Save the deck, reload, and export to PDF through the document server's ConvertService.
   Inserted charts render in the PDF. Look at the PDF pages, don't just check that the
   export succeeded.
7. The index build fails loudly when a shipped file's hash does not match its index entry.
8. The throwaway test user has been deleted.

## 8. Report back

* What you built and where it runs, with screenshots of search, preview, an inserted
  chart, and the re-edit panel.
* Index size, thumbnail total size, and time to first search result.
* Every API name you had to change from this brief because 9.4 differs, and anything that
  is not possible in 9.4 (for example, speaker notes).
* The access-control decision and how it was confirmed with the user.
* The 521 legacy files per variant, and whether the user wants them offered.
* Any chart whose headline, caveat or source line looked wrong or empty in the manifest.
  Report these; do not fix them.
