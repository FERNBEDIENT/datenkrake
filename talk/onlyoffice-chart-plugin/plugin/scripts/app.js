/* Datenkrake-Diagramme: find a chart of the audit, the app or Grafana (or draw your own), put
 * it on the current slide as an OLE object with its source line (text box) and caveat (speaker
 * notes), and swap or update it later.
 *
 * - model.js builds the chart list and families, search.js searches it (both shared with the
 *   API). Everything that finds and inserts charts works from the static files under
 *   /datenkrake-charts/ alone.
 * - The API (/datenkrake-charts/api/v1/, datenkrake-charts-api) adds favourites, collections
 *   ("Mappen"), team signals, frozen app charts and custom charts. When it is down the panel
 *   says so and keeps working without those.
 *
 * API names checked against ONLYOFFICE Docs 9.4 (sdkjs release/v9.4.0). */
(function (window, undefined) {
  "use strict";

  var Model = window.DKModel, Search = window.DKSearch;
  var BASE = "/datenkrake-charts/";
  var API = BASE + "api/v1/";
  var GUID = "asc.{92168885-74FD-4B53-9EA5-FAE07376A2D6}";
  var KIND = "datenkrake-chart";
  var PAGE = 24;
  var EMU_PER_MM = 36000;
  var STORE = "datenkrake-charts-filters-v3";
  var RECENT = "datenkrake-charts-recent-v1";
  var FREEZE_PROP = "datenkrake-freeze";
  var VARIANTS = { "mit-hinweisen": "mit Hinweisen", "ohne-hinweise": "ohne Hinweise", "app": "Screenshot" };
  var FILTERS = Search.FILTERS, DEFAULTS = Search.DEFAULTS, MIN_N = Search.MIN_N;
  var LEVEL_HELP = {
    "*": "",
    "g": "Eine Messgröße über alle 47 Kanäle. Zeigt, was üblich ist; es gibt nichts darüber, womit sich das Bild vergleichen ließe.",
    "c": "Eine Messgröße für einen Kanal. In der Fassung mit Hinweisen markiert eine Linie den Wert aller Kanäle.",
    "v": "Ein einzelnes Video. In der Fassung mit Hinweisen markiert eine Linie den üblichen Wert seines Kanals.",
    "a": "Abbildungen aus der ersten Auswertungsrunde, ohne Zuordnung zu einer Messgröße.",
    "all": "Alle Ebenen, einschließlich der älteren Abbildungen."
  };
  var VARIANT_HELP = {
    "mit-hinweisen": "Mit hervorgehobenem Wert und Vergleichslinie, soweit das Diagramm eine hat.",
    "ohne-hinweise": "Dasselbe Diagramm ohne Hervorhebung und ohne Vergleichslinie.",
    "app": "Bild aus der Datenkrake-App bzw. Grafana, jede Nacht neu aufgenommen. Überschrift und Erklärung der Karte stehen hier, nicht im Bild."
  };
  var SCOPE_LABEL = { all: "Alle Kanäle", channel: "Ein Kanal", channels: "Mehrere Kanäle vergleichen",
                      group: "Eine Kanalgruppe", groups: "Kanalgruppen vergleichen", video: "Ein Video" };

  var S = {
    M: null, X: null, vocab: null, curation: {}, questions: [],
    cards: [], shown: 0, filters: {}, sort: "relevance", flat: false, suppressed: {}, browseAll: false,
    question: null, lastRun: null,
    chart: null, variant: "mit-hinweisen", showCurrent: false, backTo: "list",
    initEdit: null, edit: null, selected: null, busy: false, t0: 0, firstResultMs: null,
    api: { ok: null, user: "", favorites: [], favSet: {}, collections: [], catalog: null, byMetric: {}, channels: null, message: "" },
    deck: { charts: [], freeze: false, scanned: 0, slideBase: null },
    collection: null, custom: null, usage: [], usageTimer: null, cmdChain: Promise.resolve()
  };

  // ------------------------------------------------------------------ helpers

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function button(text, onClick, cls) {
    var b = el("button", cls || "", text);
    b.type = "button";
    if (onClick) b.addEventListener("click", onClick);
    return b;
  }
  var VIEWS = ["view-login", "view-list", "view-preview", "view-collection", "view-custom"];
  function show(view) {
    VIEWS.forEach(function (v) { $(v).hidden = v !== view; });
    $("boot").hidden = true;
    $("deckbar").hidden = view === "view-login";
    closeOverlay();
    $("app").scrollTop = 0;
  }
  function current() {
    for (var i = 0; i < VIEWS.length; i++) if (!$(VIEWS[i]).hidden) return VIEWS[i];
    return "";
  }
  function fmt(n) { return Number(n).toLocaleString("de-DE"); }
  function dateDe(iso) {
    var d = new Date(iso);
    return isNaN(d) ? "" : d.toLocaleDateString("de-DE");
  }
  function setStatus(id, msg, isError) {
    var e = $(id);
    e.textContent = msg || "";
    e.className = "small" + (isError ? " error" : "");
  }
  function status(msg, isError) { setStatus("status", msg, isError); }
  function parseData(str) {
    if (typeof str !== "string" || !str) return null;
    try {
      var d = JSON.parse(str);
      return d && d.kind === KIND ? d : null;
    } catch (e) { return null; }
  }
  function storeGet(key) {
    try { return JSON.parse(window.localStorage.getItem(key) || "null"); } catch (e) { return null; }
  }
  function storeSet(key, v) {
    try { window.localStorage.setItem(key, JSON.stringify(v)); } catch (e) {}
  }
  function appendHighlighted(node, text, needles) {
    Search.highlight(text, needles || []).forEach(function (seg) {
      node.appendChild(seg[1] ? el("mark", "", seg[0]) : document.createTextNode(seg[0]));
    });
  }

  // ------------------------------------------------------------------ loading

  function getJson(url) {
    return fetch(url, { credentials: "same-origin", cache: "no-cache" }).then(function (r) {
      if (r.status === 401 || r.status === 403) { var e = new Error("login"); e.login = r.status; throw e; }
      if (!r.ok) throw new Error(url + ": HTTP " + r.status);
      return r.json();
    });
  }
  function optional(p, fallback) {
    return p.catch(function (e) { if (e && e.login) throw e; return fallback; });
  }

  function loadAll() {
    S.t0 = S.t0 || performance.now();
    return Promise.all([
      getJson(BASE + "index.json"),
      optional(getJson(BASE + "app/index.json"), null),
      optional(getJson("data/synonyms.json"), {}),
      optional(getJson("data/curation.json"), {}),
      optional(getJson("data/questions.json"), { questions: [] })
    ]).then(function (all) {
      S.vocab = all[2];
      S.curation = all[3] || {};
      S.questions = (all[4] && all[4].questions) || [];
      S.M = Model.prepare(all[0], all[1], { curation: S.curation });
      S.X = Search.build(S.M, S.vocab);
    });
  }

  // ------------------------------------------------------------------ API

  function api(method, path, body) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? window.setTimeout(function () { ctl.abort(); }, 12000) : null;
    return fetch(API + path, {
      method: method, credentials: "same-origin", cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined, signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      if (timer) window.clearTimeout(timer);
      return r.text().then(function (t) {
        var j = null;
        try { j = JSON.parse(t); } catch (e) {}
        if (r.status >= 500 || r.status === 502) { apiDown((j && j.error) || "HTTP " + r.status); }
        if (!r.ok) { var err = new Error((j && j.error) || "HTTP " + r.status); err.status = r.status; err.body = j; throw err; }
        apiUp();
        return j;
      });
    }, function (e) {
      if (timer) window.clearTimeout(timer);
      apiDown(e && e.name === "AbortError" ? "keine Antwort" : "nicht erreichbar");
      var err = new Error("Der Diagrammdienst ist gerade nicht erreichbar.");
      err.down = true;
      throw err;
    });
  }

  function apiDown(why) {
    S.api.ok = false;
    S.api.message = why;
    $("api-note-text").textContent = "Der Diagrammdienst ist gerade nicht erreichbar (" + why + "). Suchen und Einfügen gehen weiter; Favoriten, Mappen, eingefrorene und eigene Abbildungen nicht.";
    $("api-note").hidden = false;
  }
  function apiUp() {
    S.api.ok = true;
    $("api-note").hidden = true;
  }

  /* Team data: who is signed in, signals, custom charts, favourites, collections. */
  function apiInit() {
    return Promise.all([
      api("GET", "me"), api("GET", "signals"), api("GET", "custom-charts"), api("GET", "favorites"), api("GET", "collections")
    ]).then(function (r) {
      S.api.user = r[0].user;
      var added = [];
      (r[2].custom_charts || []).forEach(function (rec) {
        var c = Model.addCustom(S.M, rec, true);
        if (c) added.push(c);
      });
      Model.reindex(S.M);
      Model.applySignals(S.M, r[1].signals);
      Search.addCharts(S.X, added);
      setFavorites(r[3].favorites);
      S.api.collections = r[4].collections || [];
      return true;
    }).catch(function () { return false; });
  }

  function setFavorites(list) {
    S.api.favorites = list || [];
    S.api.favSet = {};
    S.api.favorites.forEach(function (f) { S.api.favSet[f.chart] = f.created_by; });
  }

  function usage(event, chart, variant) {
    if (!chart) return;
    S.usage.push({ event: event, chart: chart.name, variant: variant || "" });
    if (S.usageTimer) return;
    S.usageTimer = window.setTimeout(function () {
      var events = S.usage.splice(0, 50);
      S.usageTimer = null;
      if (events.length && S.api.ok !== false) api("POST", "usage", { events: events }).catch(function () {});
    }, 3000);
  }

  // ------------------------------------------------------------------ recently used

  function recentList() { return storeGet(RECENT) || []; }
  function addRecent(chart, variant, event) {
    var list = recentList().filter(function (r) { return r.name !== chart.name; });
    list.unshift({ name: chart.name, variant: variant, event: event, at: Date.now() });
    storeSet(RECENT, list.slice(0, 20));
  }

  // ------------------------------------------------------------------ list: filters

  function activeCount() {
    var n = 0;
    FILTERS.forEach(function (k) { if (S.filters[k] !== DEFAULTS[k]) n++; });
    return n;
  }

  function saveFilters() {
    storeSet(STORE, { filters: S.filters, sort: S.sort, flat: S.flat, open: !$("filters").hidden });
  }

  function readFilters() {
    FILTERS.forEach(function (k) { S.filters[k] = $("f-" + k).value; });
    S.sort = $("f-sort").value;
    S.flat = $("flat").checked;
    saveFilters();
  }

  function resetFilters() {
    S.filters = Object.assign({}, DEFAULTS);
    S.sort = "relevance";
    S.suppressed = {};
    S.browseAll = false;
    S.question = null;
    $("q").value = "";
    $("f-sort").value = S.sort;
    saveFilters();
    update();
  }

  function option(sel, value, label, count, cur) {
    var o = document.createElement("option");
    o.value = value;
    o.textContent = count === null ? label : label + " (" + fmt(count) + ")";
    if (value === cur) o.selected = true;
    sel.appendChild(o);
    return o;
  }

  /* Rebuild every filter select with the number of charts each choice would leave, given the
   * search text and all the other filters. Choices with no chart are left out, except the one
   * that is selected. */
  function renderFilterOptions(counts) {
    var M = S.M, F = M.index.facets, f = S.filters;
    var cnt = function (key, value) { return counts ? (counts[key][value] || 0) : null; };
    var keep = function (key, value) { return !counts || cnt(key, value) > 0 || f[key] === value; };

    var sel = $("f-source");
    sel.textContent = "";
    option(sel, "", "alle Quellen", null, f.source);
    Object.keys(M.sourceLabel).forEach(function (k) { if (keep("source", k)) option(sel, k, M.sourceLabel[k], cnt("source", k), f.source); });

    sel = $("f-level");
    sel.textContent = "";
    option(sel, "*", "alle drei", counts ? counts.level["*"] : null, f.level);
    ["g", "c", "v", "a"].forEach(function (lv) { option(sel, lv, M.index.levels[lv], cnt("level", lv), f.level); });
    option(sel, "all", "alle, auch ältere", counts ? counts.level.all : null, f.level);

    sel = $("f-topic");
    sel.textContent = "";
    option(sel, "", "alle Themen", null, f.topic);
    F.topics.forEach(function (t) { if (keep("topic", t[0])) option(sel, t[0], t[1], cnt("topic", t[0]), f.topic); });

    sel = $("f-metric");
    sel.textContent = "";
    option(sel, "", "alle Messgrößen", null, f.metric);
    var byTopic = {}, labels = {};
    M.index.metrics.forEach(function (m) {
      if (!keep("metric", m[0]) || !M.byMetric[m[0]]) return;
      var t = M.byMetric[m[0]][0].topic;
      (byTopic[t] = byTopic[t] || []).push(m);
      labels[m[1]] = (labels[m[1]] || 0) + 1;
    });
    F.topics.forEach(function (t) {
      var list = byTopic[t[0]];
      if (!list) return;
      var g = document.createElement("optgroup");
      g.label = t[1];
      list.sort(function (a, b) { return a[1].localeCompare(b[1], "de"); }).forEach(function (m) {
        var c = M.byMetric[m[0]][0];
        option(g, m[0], m[1] + (labels[m[1]] > 1 ? " [" + c.table + "]" : ""), cnt("metric", m[0]), f.metric);
      });
      sel.appendChild(g);
    });

    sel = $("f-form");
    sel.textContent = "";
    option(sel, "", "alle Diagrammarten", null, f.form);
    Object.keys(F.forms).sort(function (a, b) { return F.forms[a].localeCompare(F.forms[b], "de"); })
      .forEach(function (k) { if (keep("form", k)) option(sel, k, F.forms[k], cnt("form", k), f.form); });

    sel = $("f-channel");
    sel.textContent = "";
    option(sel, "", "alle Kanäle", null, f.channel);
    M.index.channels.slice().sort(function (a, b) { return a[0].localeCompare(b[0], "de", { sensitivity: "base" }); })
      .forEach(function (ch) {
        if (!keep("channel", ch[0])) return;
        option(sel, ch[0], ch[0] === ch[1] ? ch[0] : ch[0] + " (" + ch[1] + ")", cnt("channel", ch[0]), f.channel);
      });

    sel = $("f-group");
    sel.textContent = "";
    option(sel, "", "alle Kanalgruppen", null, f.group);
    F.groups.forEach(function (g) {
      var og = document.createElement("optgroup");
      og.label = g[1];
      g[2].forEach(function (v) {
        var key = g[0] + ":" + v[0];
        if (keep("group", key)) option(og, key, v[1], cnt("group", key), f.group);
      });
      if (og.children.length) sel.appendChild(og);
    });

    sel = $("f-kind");
    sel.textContent = "";
    option(sel, "", "alle", null, f.kind);
    Object.keys(F.kinds).forEach(function (k) { if (keep("kind", k)) option(sel, k, F.kinds[k], cnt("kind", k), f.kind); });

    sel = $("f-caveat");
    sel.textContent = "";
    option(sel, "", "alle", null, f.caveat);
    if (keep("caveat", "mit")) option(sel, "mit", "mit Hinweis", cnt("caveat", "mit"), f.caveat);
    if (keep("caveat", "ohne")) option(sel, "ohne", "ohne Hinweis", cnt("caveat", "ohne"), f.caveat);

    sel = $("f-minn");
    sel.textContent = "";
    MIN_N.forEach(function (t) {
      var v = t ? String(t) : "";
      option(sel, v, t ? "mindestens " + fmt(t) : "alle", t && counts ? (counts.minn[v] || 0) : null, f.minn);
    });

    FILTERS.forEach(function (k) { $("f-" + k).classList.toggle("on", S.filters[k] !== DEFAULTS[k]); });
    S.filtersDirty = false;
    renderFilterSummary();
  }

  function renderFilterSummary() {
    var n = activeCount();
    $("active-count").textContent = n ? (n === 1 ? "1 Filter aktiv" : n + " Filter aktiv") : "";
    $("reset-filters").disabled = !n && !$("q").value && !S.browseAll && !S.question;
  }

  function filterChipLabel(k, v) {
    var M = S.M, F = M.index.facets;
    switch (k) {
      case "source": return "Quelle: " + (M.sourceLabel[v] || v);
      case "level": return "Ebene: " + (v === "all" ? "alle, auch ältere" : M.index.levels[v] || v);
      case "topic": return "Thema: " + (M.topicLabel[v] || v);
      case "metric": return "Messgröße: " + ((M.byMetric[v] || [])[0] ? M.byMetric[v][0].metric[1] : v);
      case "form": return "Diagrammart: " + (F.forms[v] || v);
      case "channel": return "Kanal: " + v;
      case "group": return M.groupLabel[v] || v;
      case "kind": return "Videobild: " + (F.kinds[v] || v);
      case "caveat": return v === "mit" ? "mit Hinweis" : "ohne Hinweis";
      case "minn": return "mindestens " + fmt(v) + " Datenpunkte";
      default: return v;
    }
  }

  function chipEl(label, title, onRemove, cls) {
    var c = el("span", "chip" + (cls ? " " + cls : ""));
    c.appendChild(el("span", "", label));
    var x = button("×", onRemove);
    x.title = title;
    x.setAttribute("aria-label", title + ": " + label);
    c.appendChild(x);
    return c;
  }

  function renderChips(r) {
    var box = $("chips");
    box.textContent = "";
    (r ? r.parsed.chips : []).forEach(function (ch) {
      box.appendChild(chipEl(ch.label, "Als Suchwort verwenden", function () {
        S.suppressed[ch.id] = true;
        update();
      }));
    });
    FILTERS.forEach(function (k) {
      if (S.filters[k] === DEFAULTS[k]) return;
      box.appendChild(chipEl(filterChipLabel(k, S.filters[k]), "Filter entfernen", function () {
        S.filters[k] = DEFAULTS[k];
        saveFilters();
        update();
      }, "filter"));
    });
    box.hidden = !box.children.length;
    var also = $("also"), parts = [];
    if (r && r.parsed.also.length) parts.push("auch gesucht: " + r.parsed.also.slice(0, 6).join(", "));
    if (r && r.parsed.typos.length) parts.push("ähnlich geschrieben: " + r.parsed.typos.slice(0, 4).join(", "));
    also.textContent = parts.join(" · ");
    also.hidden = !parts.length;
  }

  // ------------------------------------------------------------------ list: search and cards

  function levelLabel(c) {
    var M = S.M, parts = [];
    if (c.source !== "audit") parts.push(M.sourceLabel[c.source] || c.source);
    if (c.source === "custom") parts.push(c.page || "");
    else parts.push(M.index.levels[c.level]);
    if (c.channel && c.source !== "custom") parts.push(c.channel[0]);
    if (c.level === "v" && c.videoTitle && c.headline.indexOf(c.videoTitle) < 0) parts.push(c.videoTitle);
    return parts.filter(Boolean).join(" · ");
  }

  function metaLine(c, extra) {
    var parts = [levelLabel(c)];
    if (extra) parts.push(extra);
    if (c.words && c.words.length) parts.push(c.words.join(", "));
    if (S.sort === "n" && c.n) parts.push(fmt(c.n) + " Datenpunkte");
    if (S.sort === "views" && c.views) parts.push(fmt(c.views) + " Aufrufe");
    if (c.source === "custom" && c.createdBy) parts.push("von " + c.createdBy + (c.createdAt ? ", " + dateDe(c.createdAt) : ""));
    if (S.api.favSet[c.name]) parts.push("gemerkt");
    return parts.join(" · ");
  }

  /* One card: thumbnail, title, claim (with the matched words marked), meta line. */
  function cardEl(c, o) {
    o = o || {};
    var li = el("li");
    var b = el("button", "card" + (S.chart === c ? " current" : ""));
    b.type = "button";
    b.dataset.name = c.name;
    var img = el("img");
    img.loading = "lazy";
    img.decoding = "async";
    img.alt = "";
    img.src = BASE + Model.thumbPath(c);
    img.style.aspectRatio = c.w + " / " + c.h;
    var t = el("span", "t");
    var h = el("span", "h");
    appendHighlighted(h, o.title || c.headline, o.needles);
    t.appendChild(h);
    if (o.sub) { var s = el("span", "s"); appendHighlighted(s, o.sub, o.needles); t.appendChild(s); }
    var text = c.claim || (c.source !== "audit" ? c.caveat : "");
    if (text) { var cl = el("span", "c"); appendHighlighted(cl, text, o.needles); t.appendChild(cl); }
    // The words matched a field the card does not show (page, caveat, video title …): show it.
    if (o.needles && o.needles.length && o.matchField) {
      var shown = [o.title || c.headline, o.sub || "", text].join(" \n ");
      if (!Search.highlight(shown, o.needles).some(function (seg) { return seg[1]; })) {
        var ft = fieldText(c, o.matchField);
        if (ft && Search.highlight(ft, o.needles).some(function (seg) { return seg[1]; })) {
          var hit = el("span", "s");
          hit.appendChild(document.createTextNode("Treffer in " + (FIELD_DE[o.matchField] || o.matchField) + ": "));
          appendHighlighted(hit, ft, o.needles);
          t.appendChild(hit);
        }
      }
    }
    t.appendChild(el("span", "m", o.meta || metaLine(c)));
    b.appendChild(img);
    b.appendChild(t);
    b.addEventListener("click", o.onClick || function () { openPreview(c, null, { from: "list" }); });
    li.appendChild(b);
    return li;
  }

  var FIELD_DE = { headline: "Überschrift", metric: "Messgröße", claim: "Aussage", channel: "Kanal", video: "Videotitel",
                   page: "Seite", facet: "Einordnung", caveat: "Hinweis", ident: "Name" };
  function fieldText(c, field) {
    var M = S.M, F = M.index.facets;
    switch (field) {
      case "headline": return c.headline;
      case "metric": return c.metric ? c.metric[1] : "";
      case "claim": return c.claim;
      case "channel": return c.channel ? c.channel[0] + (c.channel[1] !== c.channel[0] ? " (" + c.channel[1] + ")" : "") : "";
      case "video": return c.videoTitle;
      case "page": return c.page;
      case "facet": return [M.topicLabel[c.topic], F.forms[c.form], (F.kinds || {})[c.kind], M.sourceLabel[c.source]].filter(Boolean).join(" · ");
      case "caveat": return c.caveat;
      default: return c.name;
    }
  }

  function familyCard(g, parsed) {
    var c = g.best, total = (S.M.byFamily[g.key] || []).length;
    var ex = parsed && parsed.tokens.length ? Search.explain(S.X, c, parsed) : null;
    var title = total > 1 ? Model.familyTitle(S.M, g.key) : c.headline;
    var sub = total > 1 && title !== c.headline ? c.headline : "";
    var extra = total > 1 ? (fmt(total) + " Abbildungen dieser Art" + (g.members && g.members.length !== total ? ", " + fmt(g.members.length) + " passen" : "")) : "";
    return cardEl(c, { title: title, sub: sub, needles: ex && ex.needles, matchField: ex && ex.field, meta: metaLine(c, extra) });
  }

  var searchQueued = false;
  function onInput() {
    var t0 = performance.now();
    S.browseAll = false;
    S.question = null;
    if (!$("q").value) S.suppressed = {};
    if (searchQueued) return;
    // Search right away; only if a search is still running (slow machine) wait for a frame.
    searchQueued = true;
    update(t0);
    searchQueued = false;
  }

  function update(t0) {
    t0 = t0 || performance.now();
    var q = $("q").value;
    var showStart = !q.trim() && !activeCount() && !S.browseAll && !S.question;
    $("start").hidden = !showStart;
    $("listwrap").hidden = showStart;
    $("home").hidden = showStart;
    if (showStart) {
      renderChips(null);
      renderFilterOptions(null);
      renderStart();
      return;
    }
    if (S.question) { renderQuestion(); return; }
    $("question-head").hidden = true;
    var r = Search.run(S.X, q, S.filters, { sort: S.sort, suppressed: S.suppressed });
    S.lastRun = r;
    renderChips(r);
    // The ten filter selects (one with 440 metrics) are the slowest part of a keystroke: rebuild
    // them after the list is painted, and only while they are visible.
    S.filterCounts = r.counts;
    renderFilterSummary();
    if ($("filters").hidden) S.filtersDirty = true;
    else {
      var token = S.filterToken = (S.filterToken || 0) + 1;
      window.setTimeout(function () { if (token === S.filterToken) renderFilterOptions(S.filterCounts); }, 30);
    }
    $("level-help").textContent = LEVEL_HELP[r.filters.level] || "";
    S.cards = S.flat ? r.results.map(function (c) { return { key: c.family, best: c, members: [c], flat: true }; })
      : Search.families(r.results);
    $("results").textContent = "";
    S.shown = 0;
    renderMore();
    var nC = r.results.length, nF = S.cards.length;
    $("count").textContent = (S.flat ? (nC === 1 ? "1 Abbildung" : fmt(nC) + " Abbildungen")
      : (nF === 1 ? "1 Abbildungsidee" : fmt(nF) + " Abbildungsideen") + " mit " + fmt(nC) + " Abbildungen") +
      (nC === 0 ? (activeCount() ? " – Filter lockern oder zurücksetzen" : " – anders formulieren") : "");
    if (S.firstResultMs === null) {
      S.firstResultMs = Math.round(performance.now() - S.t0);
      window.__datenkrakeFirstResultMs = S.firstResultMs;
    }
    var searchMs = r.ms;
    window.requestAnimationFrame(function () {
      window.setTimeout(function () {
        window.__dkTiming = { inputToPaintMs: Math.round(performance.now() - t0), searchMs: searchMs, cards: nF, charts: nC, q: q };
      }, 0);
    });
  }

  function renderMore() {
    var ul = $("results"), end = Math.min(S.cards.length, S.shown + PAGE);
    var parsed = S.lastRun && !S.question ? S.lastRun.parsed : null;
    var frag = document.createDocumentFragment();
    for (var i = S.shown; i < end; i++) {
      var g = S.cards[i];
      var ex = g.flat && parsed && parsed.tokens.length ? Search.explain(S.X, g.best, parsed) : null;
      frag.appendChild(g.flat ? cardEl(g.best, { needles: ex && ex.needles, matchField: ex && ex.field }) : familyCard(g, parsed));
    }
    ul.appendChild(frag);
    S.shown = end;
    $("more").hidden = S.shown >= S.cards.length;
    $("more").textContent = "Weitere " + Math.min(PAGE, S.cards.length - S.shown) + " von " + fmt(S.cards.length - S.shown) + " anzeigen";
  }

  function listWith(filters) {
    S.filters = Object.assign({}, DEFAULTS, filters);
    S.question = null;
    S.browseAll = true;
    $("q").value = "";
    saveFilters();
    show("view-list");
    update();
  }

  // ------------------------------------------------------------------ start page

  function section(box, title, extraBtn) {
    var head = el("div", "sec-head");
    head.appendChild(el("h3", "", title));
    if (extraBtn) head.appendChild(extraBtn);
    box.appendChild(head);
    var ul = el("ul", "cards");
    box.appendChild(ul);
    return ul;
  }

  /* The curated charts, then the best-scored chart of each topic (one per family). */
  function recommended() {
    var M = S.M, pinned = [], topics = [], seen = {};
    var min = M.weights.recommend_min === undefined ? -Infinity : M.weights.recommend_min;
    (S.curation.pinned || []).forEach(function (n) {
      var c = M.byName[n];
      if (c && !seen[c.family] && !M.hidden[c.name]) { pinned.push(c); seen[c.family] = true; }
    });
    var order = M.charts.slice().sort(function (a, b) { return (b.rankScore - a.rankScore) || (a.ix - b.ix); });
    M.index.facets.topics.forEach(function (t) {
      for (var i = 0; i < order.length; i++) {
        var c = order[i];
        if (c.topic === t[0] && c.level !== "a" && !M.hidden[c.name] && !M.hidden[c.family] && !seen[c.family]) {
          // a topic whose best chart scores below the minimum (bookkeeping, monitoring) is left out
          if (c.rankScore >= min) { topics.push(c); seen[c.family] = true; }
          break;
        }
      }
    });
    topics.sort(function (a, b) { return b.rankScore - a.rankScore; });
    // pinned findings and the best chart of each topic take turns
    var out = [];
    for (var k = 0; k < Math.max(pinned.length, topics.length); k++) {
      if (pinned[k]) out.push(pinned[k]);
      if (topics[k]) out.push(topics[k]);
    }
    return out;
  }

  function renderStart() {
    var box = $("start");
    box.textContent = "";
    var M = S.M;

    var top = el("div", "actions");
    top.appendChild(button("Eigene Abbildung zeichnen", function () { openCustom(null); }));
    top.appendChild(button("Alle Abbildungen durchsuchen", function () { S.browseAll = true; update(); }));
    box.appendChild(top);

    var rec = recommended();
    var more = rec.length > 8 ? button("alle " + rec.length + " zeigen", null, "link small") : null;
    var ulRec = section(box, "Empfohlen", more);
    var fill = function (n) {
      ulRec.textContent = "";
      rec.slice(0, n).forEach(function (c) {
        var total = (M.byFamily[c.family] || []).length;
        ulRec.appendChild(cardEl(c, { title: total > 1 ? Model.familyTitle(M, c.family) : c.headline,
          sub: total > 1 ? c.headline : "", onClick: function () { openPreview(c, null, { from: "start" }); } }));
      });
    };
    fill(8);
    if (more) more.addEventListener("click", function () { fill(rec.length); more.hidden = true; });

    box.appendChild(el("h3", "", "Nach Frage"));
    var ql = el("ul", "qlist");
    S.questions.forEach(function (q) {
      var li = el("li");
      li.appendChild(button(q.label, function () { openQuestion(q); }));
      ql.appendChild(li);
    });
    box.appendChild(ql);

    var recent = recentList().map(function (r) { return { r: r, c: M.byName[r.name] }; }).filter(function (x) { return x.c; });
    var ulRecent = section(box, "Zuletzt benutzt");
    if (!recent.length) box.insertBefore(el("p", "empty", "Noch nichts angesehen oder eingefügt."), ulRecent);
    recent.slice(0, 6).forEach(function (x) {
      ulRecent.appendChild(cardEl(x.c, { meta: metaLine(x.c, x.r.event === "insert" ? "eingefügt" : "angesehen"),
        onClick: function () { openPreview(x.c, x.r.variant, { from: "start" }); } }));
    });

    var ulDeck = section(box, "Schon im Deck");
    var deckNote = el("p", "empty", "Lese die Folien …");
    box.insertBefore(deckNote, ulDeck);
    scanDeck(false).then(function (list) {
      deckNote.textContent = list.length ? "" : "Auf den Folien dieser Präsentation ist noch keine Datenkrake-Abbildung.";
      deckNote.hidden = !!list.length;
      list.forEach(function (d) {
        var extra = "Folie " + (d.slide + 1) + (d.meta.frozen ? " · eingefroren" : "");
        if (d.chart) {
          ulDeck.appendChild(cardEl(d.chart, { meta: metaLine(d.chart, extra), onClick: function () {
            goToSlide(d.slide).then(function () { openPreview(d.chart, d.ref.variant, { from: "start" }); });
          } }));
        } else {
          var li = el("li");
          li.appendChild(button(extra + ": " + (d.ref.name || d.meta.path) + " (nicht mehr in der Bibliothek)", function () { goToSlide(d.slide); }, "link small"));
          ulDeck.appendChild(li);
        }
      });
    });

    var ulFav = section(box, "Favoriten");
    var favs = S.api.favorites.filter(function (f) { return M.byName[f.chart]; });
    if (S.api.ok === false) box.insertBefore(el("p", "empty", "Favoriten sind gerade nicht erreichbar."), ulFav);
    else if (!favs.length) box.insertBefore(el("p", "empty", "Noch keine. In der Vorschau einer Abbildung auf „Merken“ klicken."), ulFav);
    favs.slice(0, 12).forEach(function (f) {
      var c = M.byName[f.chart];
      ulFav.appendChild(cardEl(c, { meta: metaLine(c, "von " + f.created_by), onClick: function () { openPreview(c, null, { from: "start" }); } }));
    });

    var newBtn = button("Neue Mappe", function () { newCollection(); }, "link small");
    newBtn.disabled = S.api.ok === false;
    section(box, "Mappen", newBtn).remove();
    var cl = el("ul", "link-list");
    box.appendChild(cl);
    if (!S.api.collections.length) box.appendChild(el("p", "empty", S.api.ok === false ? "Mappen sind gerade nicht erreichbar." : "Noch keine Mappe."));
    S.api.collections.forEach(function (c) {
      var li = el("li");
      li.appendChild(button(c.name + " · " + fmt(c.items) + (c.items === 1 ? " Abbildung" : " Abbildungen") + " · zuletzt " + c.updated_by, function () { openCollection(c.id); }));
      cl.appendChild(li);
    });
  }

  // ------------------------------------------------------------------ questions

  function openQuestion(q) {
    S.question = q;
    $("q").value = "";
    show("view-list");
    update();
  }

  function renderQuestion() {
    var q = S.question, M = S.M;
    $("start").hidden = true;
    $("listwrap").hidden = false;
    $("question-head").hidden = false;
    $("question-title").textContent = q.label;
    var extra = $("question-extra");
    extra.textContent = "";
    if (q.custom) extra.appendChild(button(q.custom.hint || "Eigene Abbildung zeichnen", function () { openCustom({ scope: q.custom.scope, dim: q.custom.dim }); }));
    renderChips(null);
    renderFilterOptions(null);
    $("level-help").textContent = "";
    var cards = [], seen = {};
    (q.families || []).forEach(function (key) {
      if (seen[key] || !M.byFamily[key]) return;
      seen[key] = true;
      cards.push({ key: key, best: Model.bestMember(M, key, function (c) { return c.level === "g" || c.source !== "audit" || key.indexOf("m:") !== 0; }),
                   members: M.byFamily[key] });
    });
    if (q.q) {
      Search.families(Search.run(S.X, q.q, q.filters || {}, {}).results).forEach(function (g) {
        if (!seen[g.key]) { seen[g.key] = true; cards.push(g); }
      });
    }
    S.lastRun = null;
    S.cards = cards;
    $("results").textContent = "";
    S.shown = 0;
    renderMore();
    $("count").textContent = fmt(cards.length) + " Abbildungsideen zu dieser Frage";
  }

  // ------------------------------------------------------------------ preview

  function openPreview(chart, variant, opts) {
    opts = opts || {};
    if (!chart) return;
    if (opts.from) S.backTo = opts.from;
    var same = S.chart === chart;
    S.chart = chart;
    if (!same) S.showCurrent = false;
    if (variant && chart.variants.indexOf(variant) >= 0) S.variant = variant;
    else if (chart.variants.indexOf(S.variant) < 0) S.variant = chart.variants[0];
    document.querySelector(".variants").hidden = chart.variants.length === 1;
    document.querySelectorAll("input[name=variant]").forEach(function (r) { r.checked = r.value === S.variant; });
    $("p-claim").textContent = chart.claim || "";
    $("p-claim").hidden = !chart.claim;
    $("p-headline").textContent = chart.headline;
    var M = S.M, F = M.index.facets;
    var meta = [levelLabel(chart)];
    if (chart.metric) meta.push("Messgröße: " + chart.metric[1] + (chart.metric[2] ? " (" + chart.metric[2] + ")" : ""));
    if (chart.page && chart.source !== "custom") meta.push(chart.page);
    if (chart.topic) meta.push(M.topicLabel[chart.topic]);
    if (F.forms[chart.form]) meta.push(F.forms[chart.form]);
    if (chart.n) meta.push(fmt(chart.n) + " Datenpunkte");
    if (chart.views) meta.push(fmt(chart.views) + " Aufrufe");
    if (chart.words && chart.words.length) meta.push(chart.words.join(", "));
    if (chart.source === "custom") meta.push("gezeichnet von " + chart.createdBy + (chart.createdAt ? " am " + dateDe(chart.createdAt) : ""));
    $("p-meta").textContent = meta.join(" · ");
    $("p-caveat").textContent = chart.caveat || "Kein Hinweis.";
    $("p-footer").textContent = chart.footer;
    status("");
    renderFamily(chart);
    renderVariant();
    renderRelated(chart);
    renderPreviewTools(chart);
    if (current() !== "view-preview") show("view-preview");
    if (!opts.keepScroll) $("app").scrollTop = 0;
    if (!opts.silent) { usage("preview", chart, S.variant); addRecent(chart, S.variant, "preview"); }
  }

  function memberLabel(c) {
    if (c.source === "custom") return "Eigene: " + (c.page || c.headline) + (c.createdBy ? " (" + c.createdBy + ")" : "");
    if (c.level === "g") return "Alle Kanäle" + (c.source !== "audit" ? " · " + (S.M.sourceLabel[c.source] || c.source) : "");
    if (c.level === "c" && c.channel) return c.channel[0] + (c.channel[1] && c.channel[1] !== c.channel[0] ? " (" + c.channel[1] + ")" : "");
    if (c.level === "v") return (c.videoTitle || c.video) + (c.views ? " · " + fmt(c.views) + " Aufrufe" : "") + (c.channel ? " · " + c.channel[0] : "");
    return c.headline;
  }

  function renderFamily(chart) {
    var M = S.M, members = Model.familyMembers(M, chart.family);
    var box = $("p-family");
    box.hidden = members.length <= 1;
    if (box.hidden) return;
    var filterInput = $("p-member-filter");
    if (box.dataset.family !== chart.family) { filterInput.value = ""; box.dataset.family = chart.family; }
    var raw = filterInput.value.trim();
    var needle = Model.norm(raw);
    // "c't", "große Kanäle": the same channel names and groups as the search box
    var chips = raw ? Search.parse(S.X, raw).chips : [];
    var chans = chips.filter(function (x) { return x.type === "channel"; }).map(function (x) { return x.value; });
    var groupChips = chips.filter(function (x) { return x.type === "group"; }).map(function (x) { return x.value; });
    var match = function (c) {
      if (c === chart) return true;
      if (chans.length || groupChips.length) {
        return !!(c.channel && (chans.indexOf(c.channel[0]) >= 0 || groupChips.some(function (g) { return c.groups.indexOf(g) >= 0; })));
      }
      return !needle || Model.norm(memberLabel(c)).indexOf(needle) >= 0;
    };
    var sel = $("p-member");
    sel.textContent = "";
    var groups = [["Alle Kanäle", function (c) { return c.level === "g" && c.source !== "custom"; }],
                  ["Kanäle", function (c) { return c.level === "c" && c.source !== "custom"; }],
                  ["Videos, meistgesehene zuerst", function (c) { return c.level === "v" && c.source !== "custom"; }],
                  ["Ältere Abbildungen", function (c) { return c.level === "a"; }],
                  ["Eigene Abbildungen", function (c) { return c.source === "custom"; }]];
    groups.forEach(function (g) {
      var list = members.filter(g[1]).filter(match);
      if (!list.length) return;
      var og = document.createElement("optgroup");
      og.label = g[0] + " (" + fmt(list.length) + ")";
      list.forEach(function (c) { option(og, c.name, memberLabel(c), null, chart.name); });
      sel.appendChild(og);
    });
    var strip = $("p-strip");
    strip.textContent = "";
    var shownList = members.filter(match);
    var start = Math.max(0, shownList.indexOf(chart) - 3);
    shownList.slice(start, start + 16).forEach(function (c) {
      var b = el("button", c === chart ? "self" : "");
      b.type = "button";
      b.title = memberLabel(c);
      var img = el("img");
      img.loading = "lazy";
      img.alt = memberLabel(c);
      img.src = BASE + Model.thumbPath(c);
      b.appendChild(img);
      b.addEventListener("click", function () { if (c !== chart) openPreview(c, null, { keepScroll: true }); });
      strip.appendChild(b);
    });
  }

  function relButton(label, chart, isSelf) {
    var b = button(label, isSelf ? null : function () { openPreview(chart); });
    if (isSelf) { b.className = "self"; b.disabled = true; }
    return b;
  }

  function renderRelated(chart) {
    var M = S.M, box = $("related");
    box.textContent = "";
    var h3 = function (text) { box.appendChild(el("h3", "", text)); };
    var link = function (text, filters) { box.appendChild(button(text, function () { listWith(filters); }, "link small")); };

    if (chart.video) {
      var vids = M.byVideo[chart.video] || [];
      if (vids.length > 1) {
        h3("Dasselbe Video");
        var vchips = el("div", "chips");
        vids.forEach(function (c) { vchips.appendChild(relButton((M.index.facets.kinds[c.kind] || c.headline), c, c === chart)); });
        box.appendChild(vchips);
      }
    }
    if (chart.channel) {
      var mine = (M.byChannel[chart.channel[0]] || []).filter(function (c) { return c !== chart && c.level === chart.level && c.family !== chart.family; });
      if (mine.length) {
        mine.sort(function (a, b) { return chart.level === "v" ? b.views - a.views : b.rankScore - a.rankScore; });
        h3((chart.level === "v" ? "Weitere Videos von " : "Aussagekräftigste Abbildungen von ") + chart.channel[0] + " (" + fmt(mine.length) + ")");
        var ul = el("ul", "rel-list");
        mine.slice(0, 8).forEach(function (c) {
          var li = el("li");
          li.appendChild(relButton(c.headline, c, false));
          ul.appendChild(li);
        });
        box.appendChild(ul);
        link("Alle in der Liste zeigen", { channel: chart.channel[0], level: chart.level });
      }
    }
    if (chart.topic && chart.level === "g") link("Alle Abbildungen im Themenbereich " + M.topicLabel[chart.topic], { topic: chart.topic, level: "g" });
  }

  function editTarget() {
    if (!S.edit || !S.edit.meta) return null;
    var meta = S.edit.meta, ref = Model.refFromData(meta);
    return { name: ref.name, variant: ref.variant || meta.variant, sha: meta.sha256, frozen: !!meta.frozen, path: meta.path, frozenAt: meta.frozen_at || "" };
  }

  function renderVariant() {
    var c = S.chart, t = editTarget();
    $("variant-help").textContent = VARIANT_HELP[S.variant];
    var img = $("p-img");
    img.style.aspectRatio = c.w + " / " + c.h;
    var frozenHere = t && t.frozen && t.name === c.name && !S.showCurrent;
    img.src = frozenHere ? BASE + t.path : BASE + Model.pngPath(c, S.variant);
    updateActions();
  }

  function updateActions() {
    var t = editTarget(), c = S.chart;
    $("stale").hidden = true;
    $("frozen").hidden = true;
    $("missing").hidden = true;
    $("edit-banner").hidden = !S.edit;
    if (!t) {
      $("insert").hidden = false;
      $("replace").hidden = true;
      $("insert-extra").hidden = true;
      return;
    }
    var same = c && c.name === t.name && S.variant === t.variant;
    var changed = same && c.sha[S.variant] !== t.sha;
    var stale = changed && !t.frozen;
    if (same && t.frozen) {
      $("frozen").hidden = false;
      $("frozen-text").textContent = S.showCurrent
        ? "Auf der Folie steht die eingefrorene Fassung" + (t.frozenAt ? " vom " + dateDe(t.frozenAt) : "") + ". Du siehst die aktuelle."
        : "Eingefroren" + (t.frozenAt ? " am " + dateDe(t.frozenAt) : "") + ": Diese Abbildung bleibt so, wie sie eingefügt wurde.";
      $("frozen-current").textContent = S.showCurrent ? "Eingefrorene Fassung zeigen" : "Neue Fassung ansehen";
    }
    $("stale").hidden = !stale;
    $("insert").hidden = true;
    $("replace").hidden = false;
    var canUpdate = stale || (same && t.frozen && S.showCurrent && changed);
    $("replace").disabled = S.busy || (same && !canUpdate);
    $("replace").textContent = same ? (canUpdate ? "Auf der Folie aktualisieren" : "Steht so auf der Folie") : "Abbildung ersetzen";
    $("insert-extra").hidden = false;
  }

  function renderPreviewTools(chart) {
    var fav = $("p-fav");
    fav.disabled = S.api.ok === false;
    var by = S.api.favSet[chart.name];
    fav.textContent = by ? "Gemerkt" : "Merken";
    fav.title = by ? "Gemerkt von " + by + ". Klicken zum Entfernen." : "Für das ganze Team merken";

    var sel = $("p-collection");
    sel.textContent = "";
    sel.disabled = S.api.ok === false;
    option(sel, "", S.api.ok === false ? "Mappen nicht erreichbar" : "In Mappe legen …", null, "");
    S.api.collections.forEach(function (c) { option(sel, c.id, c.name + " (" + c.items + ")", null, ""); });
    option(sel, "__new", "Neue Mappe …", null, "");
    $("p-newcoll").hidden = true;

    var canCustom = chart.metric && (!S.api.catalog || S.api.byMetric[chart.metric[0]]);
    $("p-custom").hidden = !canCustom || S.api.ok === false;
  }

  function toggleFavorite() {
    var c = S.chart;
    if (!c) return;
    var on = !S.api.favSet[c.name];
    api(on ? "PUT" : "DELETE", on ? "favorites" : "favorites?chart=" + encodeURIComponent(c.name), on ? { chart: c.name } : null)
      .then(function () { return api("GET", "favorites"); })
      .then(function (r) { setFavorites(r.favorites); renderPreviewTools(c); status(on ? "Gemerkt. Das ganze Team sieht die Abbildung unter „Favoriten“." : "Nicht mehr gemerkt."); })
      .catch(function (e) { status(e.message, true); });
  }

  function addToCollection(id, chart) {
    return api("GET", "collections/" + id).then(function (col) {
      var items = col.items.filter(function (i) { return i.chart !== chart.name; });
      items.push({ chart: chart.name, variant: S.variant });
      return api("PUT", "collections/" + id, { name: col.name, note: col.note, items: items });
    }).then(function (col) {
      return api("GET", "collections").then(function (r) { S.api.collections = r.collections; return col; });
    });
  }

  function onCollectionSelect() {
    var sel = $("p-collection"), id = sel.value, chart = S.chart;
    if (!id) return;
    if (id === "__new") { $("p-newcoll").hidden = false; $("p-newcoll-name").focus(); return; }
    addToCollection(id, chart).then(function (col) {
      renderPreviewTools(chart);
      status("In die Mappe „" + col.name + "“ gelegt (" + col.items.length + " Abbildungen).");
    }).catch(function (e) { status(e.message, true); renderPreviewTools(chart); });
  }

  function createCollectionWith(chart) {
    var name = $("p-newcoll-name").value.trim();
    if (!name) { status("Die Mappe braucht einen Namen.", true); return; }
    api("PUT", "collections", { name: name, note: "", items: [{ chart: chart.name, variant: S.variant }] })
      .then(function (col) { return api("GET", "collections").then(function (r) { S.api.collections = r.collections; return col; }); })
      .then(function (col) { $("p-newcoll-name").value = ""; renderPreviewTools(chart); status("Mappe „" + col.name + "“ angelegt."); })
      .catch(function (e) { status(e.message, true); });
  }

  // ------------------------------------------------------------------ overlay (big view, compare)

  function figure(chart, variant, srcOverride) {
    var fig = el("figure");
    var img = el("img");
    img.alt = chart.headline;
    img.src = srcOverride || BASE + Model.pngPath(chart, variant);
    fig.appendChild(img);
    var cap = el("figcaption");
    cap.appendChild(el("strong", "", memberLabel(chart) + ": "));
    cap.appendChild(document.createTextNode(chart.claim || chart.headline));
    fig.appendChild(cap);
    return fig;
  }

  function openOverlay(title, nodes) {
    $("ov-title").textContent = title;
    var body = $("ov-body");
    body.textContent = "";
    nodes.forEach(function (n) { body.appendChild(n); });
    $("overlay").hidden = false;
  }
  function closeOverlay() { $("overlay").hidden = true; }

  function openBig() {
    var c = S.chart;
    openOverlay(c.headline, [figure(c, S.variant, $("p-img").src)]);
  }

  function openCompare() {
    var c = S.chart, M = S.M;
    var members = Model.familyMembers(M, c.family).filter(function (x) { return x !== c; });
    if (!members.length && c.metric) members = (M.byMetric[c.metric[0]] || []).filter(function (x) { return x !== c; });
    if (!members.length && c.channel) members = (M.byChannel[c.channel[0]] || []).filter(function (x) { return x !== c; }).slice(0, 60);
    if (!members.length) { status("Zu dieser Abbildung gibt es nichts Vergleichbares.", true); return; }
    var other = members.filter(function (x) { return x.level === "g"; })[0] || members[0];
    var sel = el("select");
    members.forEach(function (x) { option(sel, x.name, memberLabel(x), null, other.name); });
    var holder = el("div");
    var draw = function () {
      holder.textContent = "";
      var o = M.byName[sel.value];
      holder.appendChild(figure(o, o.variants.indexOf(S.variant) >= 0 ? S.variant : o.variants[0]));
    };
    sel.addEventListener("change", draw);
    draw();
    var label = el("label", "field-label", "Vergleichen mit");
    openOverlay("Vergleich", [figure(c, S.variant, $("p-img").src), label, sel, holder]);
  }

  // ------------------------------------------------------------------ slide commands

  function fit(box, pw, ph) {
    var s = Math.min(box[2] / pw, box[3] / ph);
    var w = Math.round(pw * s), h = Math.round(ph * s);
    return [box[0] + Math.round((box[2] - w) / 2), box[1] + Math.round((box[3] - h) / 2), w, h];
  }

  function dataUri(url) {
    return fetch(url, { credentials: "same-origin" }).then(function (r) {
      if (r.status === 401 || r.status === 403) throw new Error("Nicht angemeldet (HTTP " + r.status + ").");
      if (!r.ok) throw new Error("Bild: HTTP " + r.status);
      return r.blob();
    }).then(function (blob) {
      return new Promise(function (resolve, reject) {
        var fr = new FileReader();
        fr.onload = function () { resolve(fr.result); };
        fr.onerror = function () { reject(fr.error); };
        fr.readAsDataURL(blob);
      });
    });
  }

  function chartPath(chart, variant) {
    if (chart.source === "custom") return "custom/" + chart.id + "/" + variant + ".png";
    if (chart.source !== "audit") return "app/" + chart.name + ".png";
    return variant + "/" + chart.name + ".png";
  }

  /* What the OLE object remembers: which chart, which variant, which image (sha256), the source
   * line, and for frozen app charts the archived copy. */
  function makeData(chart, variant, frozen) {
    var d = {
      kind: KIND, v: 2,
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      path: chartPath(chart, variant), chart: chart.name, variant: variant,
      metric: chart.metric ? chart.metric[0] : "",
      sha256: chart.sha[variant], footer: chart.footer
    };
    if (chart.source === "custom") d.custom = chart.id;
    if (frozen) {
      d.path = frozen.path;
      d.sha256 = frozen.sha256;
      d.frozen = true;
      d.frozen_at = new Date().toISOString().slice(0, 10);
    }
    return JSON.stringify(d);
  }

  function oleProps(data, img, rect) {
    var info = window.Asc.plugin.info || {};
    var k = info.mmToPx || 96 / 25.4;
    var wmm = rect[2] / EMU_PER_MM, hmm = rect[3] / EMU_PER_MM;
    return { data: data, imgSrc: img, guid: GUID, width: wmm, height: hmm,
             widthPix: Math.trunc(k * wmm), heightPix: Math.trunc(k * hmm) };
  }

  function hexRgb(hex) {
    var n = parseInt(hex.replace("#", ""), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function noteText(chart, variant) {
    return "[" + chart.name + "] " + chart.headline + " (" + VARIANTS[variant] + "). Hinweis: " +
      (chart.caveat || "Kein Hinweis.");
  }

  /* The plugin API keeps one callback slot for a pending callCommand, so commands are queued. */
  function command(fn, scope) {
    var run = function () {
      return new Promise(function (resolve) {
        window.Asc.scope = scope;
        window.Asc.plugin.callCommand(fn, false, true, resolve);
      });
    };
    var p = S.cmdChain.then(run, run);
    S.cmdChain = p.catch(function () {});
    return p;
  }

  function method(name, params) {
    return new Promise(function (resolve) { window.Asc.plugin.executeMethod(name, params || [], resolve); });
  }

  /* Runs inside the editor (serialised by callCommand): only Api and Asc.scope exist here. */
  function cmdLocate() {
    var s = Asc.scope, slide = Api.GetPresentation().GetCurrentSlide();
    if (!slide) return null;
    var oles = slide.GetAllOleObjects ? slide.GetAllOleObjects() : [];
    for (var i = 0; i < oles.length; i++) {
      if (oles[i].GetData() === s.data) {
        var o = oles[i];
        return [o.GetPosX(), o.GetPosY(), o.GetWidth(), o.GetHeight()];
      }
    }
    return null;
  }

  /* Runs inside the editor: every Datenkrake chart on every slide, and the deck's freeze flag. */
  function cmdDeck() {
    var s = Asc.scope, pres = Api.GetPresentation(), out = [], n = pres.GetSlidesCount();
    for (var i = 0; i < n; i++) {
      var slide = pres.GetSlideByIndex(i);
      var oles = slide && slide.GetAllOleObjects ? slide.GetAllOleObjects() : [];
      for (var j = 0; j < oles.length; j++) {
        var d = oles[j].GetData();
        if (typeof d === "string" && d.indexOf(s.kind) >= 0) out.push({ slide: i, data: d });
      }
    }
    var freeze = null;
    try { freeze = pres.GetCustomProperties().Get(s.prop); } catch (e) {}
    return { charts: out, freeze: freeze, cur: pres.GetCurSlideIndex(), count: n };
  }

  /* Runs inside the editor: set the deck's freeze flag (a custom document property, saved in the file). */
  function cmdSetFreeze() {
    var s = Asc.scope, res = { ok: false, value: null };
    try {
      var cp = Api.GetPresentation().GetCustomProperties();
      cp.Add(s.prop, s.value);
      res.value = cp.Get(s.prop);
      res.ok = res.value === s.value;
    } catch (e) { res.error = String(e); }
    return res;
  }

  function cmdSlideInfo() {
    var pres = Api.GetPresentation();
    return { cur: pres.GetCurSlideIndex(), count: pres.GetSlidesCount() };
  }

  /* Runs inside the editor: append an empty slide with the current slide's layout. */
  function cmdAddSlide() {
    var pres = Api.GetPresentation(), cur = pres.GetCurrentSlide(), slide = Api.CreateSlide();
    try { if (cur && cur.GetLayout && slide.ApplyLayout) slide.ApplyLayout(cur.GetLayout()); } catch (e) {}
    pres.AddSlide(slide);
    return pres.GetSlidesCount();
  }

  function scanDeck(force) {
    if (!force && S.deck.scanned && Date.now() - S.deck.scanned < 5000) return Promise.resolve(S.deck.charts);
    return command(cmdDeck, { kind: KIND, prop: FREEZE_PROP }).then(function (r) {
      if (!r) return [];
      S.deck.scanned = Date.now();
      S.deck.freeze = r.freeze === "1" || r.freeze === true;
      renderFreeze();
      S.deck.charts = (r.charts || []).map(function (x) {
        var meta = parseData(x.data);
        if (!meta) return null;
        var ref = Model.refFromData(meta);
        return { slide: x.slide, meta: meta, ref: ref, chart: S.M.byName[ref.name] || null };
      }).filter(Boolean);
      return S.deck.charts;
    });
  }

  function renderFreeze() {
    $("freeze").checked = S.deck.freeze;
    $("freeze-help").textContent = S.deck.freeze
      ? "Neu eingefügte App- und Grafana-Abbildungen bleiben so, wie sie sind; es kommt keine Warnung „neu erzeugt“."
      : "App- und Grafana-Abbildungen werden jede Nacht neu aufgenommen.";
  }

  function setFreeze(on) {
    command(cmdSetFreeze, { prop: FREEZE_PROP, value: on ? "1" : "0" }).then(function (r) {
      if (!r || !r.ok) {
        S.deck.freeze = !on;
        renderFreeze();
        (current() === "view-preview" ? status : function (m, e) { setStatus("status", m, e); })("Die Einstellung ließ sich nicht im Deck speichern" + (r && r.error ? ": " + r.error : "."), true);
        return;
      }
      S.deck.freeze = on;
      renderFreeze();
    });
  }

  /* GoToSlide counts from 1 or from 0 depending on the build; find out once by reading the
   * current slide index back. */
  function goToSlide(index) {
    var tryBase = function (base) {
      return method("GoToSlide", [index + base]).then(function () {
        return new Promise(function (resolve) { window.setTimeout(resolve, 150); });
      }).then(function () { return command(cmdSlideInfo, {}); }).then(function (info) {
        return info && info.cur === index;
      });
    };
    var first = S.deck.slideBase === null ? 1 : S.deck.slideBase;
    return tryBase(first).then(function (ok) {
      if (ok) { S.deck.slideBase = first; return true; }
      if (S.deck.slideBase !== null) return false;
      var other = first === 1 ? 0 : 1;
      return tryBase(other).then(function (ok2) { if (ok2) S.deck.slideBase = other; return ok2; });
    });
  }

  function waitForOle(data, ms) {
    var t0 = Date.now();
    return new Promise(function (resolve) {
      (function poll() {
        command(cmdLocate, { data: data }).then(function (rect) {
          if (rect) resolve(rect);
          else if (Date.now() - t0 > ms) resolve(null);
          else window.setTimeout(poll, 400);
        });
      })();
    });
  }

  /* AddOleObject / EditOleObject. In 9.4 the callback of EditOleObject does not come back,
   * so the slide is watched as well: done when the object with the new data exists. */
  function oleMethod(name, props) {
    return new Promise(function (resolve, reject) {
      var done = false;
      function finish(ok) {
        if (done) return;
        done = true;
        if (ok) resolve();
        else reject(new Error(name + ": das Objekt ist nach 30 Sekunden nicht auf der Folie."));
      }
      window.Asc.plugin.executeMethod(name, [props], function () {
        waitForOle(props.data, 5000).then(function (rect) { finish(!!rect); });
      });
      window.setTimeout(function () {
        waitForOle(props.data, 30000).then(function (rect) { finish(!!rect); });
      }, 1500);
    });
  }

  /* Runs inside the editor: position the OLE object, (re)write the source line and the note. */
  function cmdPlace() {
    var s = Asc.scope, res = { ole: false, source: false, notes: false, errors: [] };
    var slide = Api.GetPresentation().GetCurrentSlide();
    if (!slide) { res.errors.push("keine aktuelle Folie"); return res; }

    try {
      var oles = slide.GetAllOleObjects();
      for (var i = 0; i < oles.length; i++) {
        if (oles[i].GetData() === s.data) {
          oles[i].SetSize(s.rect[2], s.rect[3]);
          oles[i].SetPosition(s.rect[0], s.rect[1]);
          res.ole = true;
        }
      }
    } catch (e) { res.errors.push("Position: " + e); }

    function textOf(shape) {
      try {
        var dc = shape.GetDocContent();
        if (!dc) return null;
        var parts = [];
        for (var k = 0; k < dc.GetElementsCount(); k++) {
          var el = dc.GetElement(k);
          if (el && el.GetText) parts.push(el.GetText().replace(/[\r\n]+$/, ""));
        }
        return parts.join("\n");
      } catch (e) { return null; }
    }

    try {
      if (s.oldFooter) {
        var shapes = slide.GetAllShapes();
        for (var j = 0; j < shapes.length; j++) {
          if (textOf(shapes[j]) === s.oldFooter) { shapes[j].Delete(); break; }
        }
      }
      var b = s.source.box;
      var shape = Api.CreateShape("rect", b[2], b[3], Api.CreateNoFill(), Api.CreateStroke(0, Api.CreateNoFill()));
      shape.SetPosition(b[0], b[1]);
      if (shape.SetPaddings) shape.SetPaddings(0, 0, 0, 0);
      shape.SetVerticalTextAlign("top");
      var para = shape.GetDocContent().GetElement(0);
      para.SetJc("left");
      var run = para.AddText(s.source.text);
      run.SetFontFamily(s.source.font);
      run.SetFontSize(s.source.pt * 2);
      run.SetFill(Api.CreateSolidFill(Api.CreateRGBColor(s.source.rgb[0], s.source.rgb[1], s.source.rgb[2])));
      slide.AddObject(shape);
      res.source = true;
    } catch (e) { res.errors.push("Quellenzeile: " + e); }

    try {
      var notes = slide.GetNotesPage();
      var body = notes ? notes.GetBodyShape() : null;
      if (!body) {
        slide.AddNotesText(s.note.text);
        res.notes = true;
      } else {
        var dc = body.GetDocContent();
        if (s.note.remove) {
          for (var n = dc.GetElementsCount() - 1; n >= 0; n--) {
            var p = dc.GetElement(n);
            var t = p && p.GetText ? p.GetText().replace(/^\s+/, "") : "";
            if (t.indexOf(s.note.remove) === 0) {
              if (dc.GetElementsCount() > 1) dc.RemoveElement(n);
              else p.RemoveAllElements();
            }
          }
        }
        var last = dc.GetElement(dc.GetElementsCount() - 1);
        var lastText = last && last.GetText ? last.GetText().replace(/\s+$/, "") : "";
        if (dc.GetElementsCount() === 1 && lastText === "") {
          last.AddText(s.note.text);
        } else {
          var np = Api.CreateParagraph();
          np.AddText(s.note.text);
          dc.Push(np);
        }
        res.notes = true;
      }
    } catch (e) { res.errors.push("Sprechernotizen: " + e); }
    return res;
  }

  function placeScope(chart, variant, data, rect, oldMeta) {
    var g = S.M.index.geometry;
    return {
      data: data, rect: rect,
      oldFooter: oldMeta ? oldMeta.footer : "",
      source: { box: g.source_box, text: chart.footer, font: g.source_font, pt: g.source_pt, rgb: hexRgb(g.source_color) },
      note: { text: noteText(chart, variant), remove: oldMeta ? "[" + Model.refFromData(oldMeta).name + "]" : "" }
    };
  }

  function report(res, verb, warning) {
    if (!res) { status("Keine Rückmeldung vom Editor.", true); return; }
    var missing = [];
    if (!res.ole) missing.push("Position");
    if (!res.source) missing.push("Quellenzeile");
    if (!res.notes) missing.push("Sprechernotizen");
    if (missing.length) {
      status(verb + ", aber nicht vollständig: " + missing.join(", ") + " fehlt. " + (res.errors || []).join(" "), true);
    } else {
      status(verb + ". Quellenzeile und Hinweis in den Sprechernotizen gesetzt." + (warning ? " " + warning : ""), !!warning);
    }
  }

  function withBusy(fn) {
    if (S.busy) return Promise.resolve();
    S.busy = true;
    ["insert", "replace", "insert-extra", "stale-update", "c-insert-all"].forEach(function (id) { $(id).disabled = true; });
    return Promise.resolve().then(fn).catch(function (e) {
      status(String(e && e.message || e), true);
    }).then(function () {
      S.busy = false;
      ["insert", "insert-extra", "stale-update", "c-insert-all"].forEach(function (id) { $(id).disabled = false; });
      updateActions();
    });
  }

  /* With "Stand einfrieren" on, an app or Grafana chart is archived on the server first, and the
   * slide points at that copy. Without the API it is inserted as a normal chart, with a warning. */
  function frozenCopy(chart) {
    if (!S.deck.freeze || (chart.source !== "app" && chart.source !== "grafana")) return Promise.resolve({ frozen: null });
    return api("POST", "archive", { chart: chart.name }).then(function (r) {
      return { frozen: r };
    }, function (e) {
      return { frozen: null, warning: "Einfrieren ging nicht (" + e.message + "): eingefügt wie eine normale App-Abbildung." };
    });
  }

  function insertChart(chart, variant) {
    var rect = fit(S.M.index.geometry.figure_box, chart.w, chart.h);
    var data, warning;
    return frozenCopy(chart).then(function (fz) {
      warning = fz.warning;
      data = makeData(chart, variant, fz.frozen);
      status("Lade Bild …");
      return dataUri(fz.frozen ? BASE + fz.frozen.path : BASE + Model.pngPath(chart, variant));
    }).then(function (img) {
      status("Füge ein …");
      return oleMethod("AddOleObject", oleProps(data, img, rect));
    }).then(function () {
      return command(cmdPlace, placeScope(chart, variant, data, rect, null));
    }).then(function (res) {
      usage("insert", chart, variant);
      addRecent(chart, variant, "insert");
      S.deck.scanned = 0;
      return { res: res, warning: warning, data: data };
    });
  }

  function insert() {
    return withBusy(function () {
      return insertChart(S.chart, S.variant).then(function (r) { report(r.res, "Eingefügt", r.warning); });
    });
  }

  function replace() {
    return withBusy(function () {
      var chart = S.chart, variant = S.variant, edit = S.edit;
      var data, box, rect, warning;
      status("Suche die Abbildung auf der Folie …");
      return command(cmdLocate, { data: edit.data }).then(function (old) {
        if (!old) throw new Error("Die Abbildung ist nicht auf der aktuellen Folie. Bitte die Folie mit der Abbildung öffnen.");
        box = old;
        return frozenCopy(chart);
      }).then(function (fz) {
        warning = fz.warning;
        data = makeData(chart, variant, fz.frozen);
        status("Lade Bild …");
        return dataUri(fz.frozen ? BASE + fz.frozen.path : BASE + Model.pngPath(chart, variant));
      }).then(function (img) {
        rect = fit(box, chart.w, chart.h);
        var props = oleProps(data, img, rect);
        props.objectId = edit.objectId;
        status("Ersetze …");
        return oleMethod("EditOleObject", props);
      }).then(function () {
        return command(cmdPlace, placeScope(chart, variant, data, rect, edit.meta));
      }).then(function (res) {
        S.edit = { objectId: edit.objectId, data: data, meta: parseData(data) };
        S.showCurrent = false;
        S.deck.scanned = 0;
        usage("insert", chart, variant);
        report(res, "Ersetzt", warning);
        renderVariant();
      });
    });
  }

  // ------------------------------------------------------------------ edit mode

  function enterEdit(objectId, dataStr) {
    var meta = parseData(dataStr);
    if (!meta) return false;
    S.edit = { objectId: objectId, data: dataStr, meta: meta };
    S.selected = null;
    $("selection-banner").hidden = true;
    $("edit-banner").hidden = false;
    var ref = Model.refFromData(meta);
    var chart = S.M.byName[ref.name];
    if (!chart && ref.custom && S.api.ok !== false) {
      api("GET", "custom-charts/" + ref.custom).then(function (rec) {
        var c = Model.addCustom(S.M, rec);
        if (c) { Search.addCharts(S.X, [c]); openPreview(c, ref.variant, { silent: true }); } else showMissing(meta, ref);
      }).catch(function () { showMissing(meta, ref); });
      return true;
    }
    if (!chart) { showMissing(meta, ref); return true; }
    S.showCurrent = false;
    openPreview(chart, ref.variant || meta.variant, { silent: true });
    return true;
  }

  function showMissing(meta, ref) {
    show("view-preview");
    $("p-claim").hidden = true;
    $("p-headline").textContent = ref.name || meta.path;
    $("p-meta").textContent = meta.path;
    $("p-caveat").textContent = "";
    $("p-footer").textContent = meta.footer || "";
    $("p-img").src = meta.frozen ? BASE + meta.path : "";
    $("p-family").hidden = true;
    $("related").textContent = "";
    $("missing").hidden = false;
    $("stale").hidden = true;
    $("frozen").hidden = true;
    $("insert").hidden = true;
    $("replace").hidden = true;
    $("insert-extra").hidden = true;
  }

  /* Opened by double-click: use the data captured in init(), or ask the editor for the
   * selected objects when that is missing. */
  function resumeEdit() {
    var ie = S.initEdit;
    if (!ie) return;
    if (enterEdit(ie.objectId, ie.data)) return;
    window.Asc.plugin.executeMethod("GetSelectedOleObjects", [], function (list) {
      (list || []).forEach(function (o) {
        if (!S.edit && o && o.guid === GUID && String(o.objectId) === String(ie.objectId)) enterEdit(o.objectId, o.data);
      });
      if (!S.edit) status("Die angeklickte Abbildung ließ sich nicht lesen.", true);
    });
  }

  function endEdit() {
    S.edit = null;
    S.showCurrent = false;
    $("edit-banner").hidden = true;
    updateActions();
    goBack();
  }

  function goBack() {
    if (S.backTo === "collection" && S.collection) { show("view-collection"); return; }
    if (S.backTo === "custom" && S.custom) { show("view-custom"); return; }
    show("view-list");
    update();
    var cur = document.querySelector('.card[data-name="' + (S.chart ? S.chart.name : "") + '"]');
    if (cur) cur.scrollIntoView({ block: "nearest" });
  }

  function watchSelection() {
    if (!window.Asc.plugin.attachEditorEvent) return;
    window.Asc.plugin.attachEditorEvent("onClick", function () {
      if (S.busy || !S.M) return;
      window.Asc.plugin.executeMethod("GetSelectedOleObjects", [], function (list) {
        var found = null;
        (list || []).forEach(function (o) {
          if (!found && o && o.guid === GUID && parseData(o.data)) found = o;
        });
        S.selected = found;
        var editingThis = found && S.edit && String(S.edit.objectId) === String(found.objectId);
        $("selection-banner").hidden = !found || editingThis;
      });
    });
  }

  // ------------------------------------------------------------------ collections

  function newCollection() {
    api("PUT", "collections", { name: "Neue Mappe " + new Date().toLocaleDateString("de-DE"), note: "", items: [] })
      .then(function (col) { return api("GET", "collections").then(function (r) { S.api.collections = r.collections; openCollection(col.id); }); })
      .catch(function (e) { setStatus("status", e.message, true); });
  }

  function openCollection(id) {
    show("view-collection");
    setStatus("c-status", "Lade die Mappe …");
    $("c-confirm").hidden = true;
    api("GET", "collections/" + id).then(function (col) {
      S.collection = col;
      S.backTo = "collection";
      $("c-name").value = col.name;
      $("c-note").value = col.note;
      renderCollection();
      setStatus("c-status", "");
    }).catch(function (e) { setStatus("c-status", e.message, true); });
  }

  function renderCollection() {
    var col = S.collection, M = S.M, ul = $("c-items");
    ul.textContent = "";
    $("c-meta").textContent = "Angelegt von " + col.created_by + ", zuletzt geändert von " + col.updated_by + " am " + dateDe(col.updated_at) + ". " +
      fmt(col.items.length) + (col.items.length === 1 ? " Abbildung." : " Abbildungen.");
    col.items.forEach(function (it, i) {
      var c = M.byName[it.chart];
      if (!c) {
        var li = el("li", "", it.chart + " (nicht mehr in der Bibliothek)");
        ul.appendChild(li);
      } else {
        ul.appendChild(cardEl(c, { meta: metaLine(c, (i + 1) + ". " + (VARIANTS[it.variant] || "") + " · hinzugefügt von " + it.added_by),
          onClick: function () { openPreview(c, it.variant, { from: "collection" }); } }));
      }
      var tools = el("div", "item-tools");
      tools.appendChild(button("hoch", function () { moveItem(i, -1); }));
      tools.appendChild(button("runter", function () { moveItem(i, 1); }));
      tools.appendChild(button("entfernen", function () { col.items.splice(i, 1); saveCollection(); }));
      ul.appendChild(tools);
    });
    $("c-insert-all").disabled = !col.items.length || S.busy;
  }

  function moveItem(i, d) {
    var items = S.collection.items, j = i + d;
    if (j < 0 || j >= items.length) return;
    var t = items[i]; items[i] = items[j]; items[j] = t;
    saveCollection();
  }

  function saveCollection() {
    var col = S.collection;
    return api("PUT", "collections/" + col.id, { name: $("c-name").value, note: $("c-note").value, items: col.items })
      .then(function (saved) {
        S.collection = saved;
        renderCollection();
        setStatus("c-status", "Gespeichert.");
        return api("GET", "collections").then(function (r) { S.api.collections = r.collections; });
      }).catch(function (e) { setStatus("c-status", e.message, true); });
  }

  function deleteCollection() {
    var col = S.collection;
    api("DELETE", "collections/" + col.id).then(function () {
      S.collection = null;
      return api("GET", "collections");
    }).then(function (r) {
      S.api.collections = r.collections;
      S.backTo = "list";
      show("view-list");
      update();
    }).catch(function (e) { setStatus("c-status", e.message, true); });
  }

  function askInsertAll() {
    var n = S.collection.items.filter(function (i) { return S.M.byName[i.chart]; }).length;
    command(cmdSlideInfo, {}).then(function (info) {
      $("c-confirm-text").textContent = n + (n === 1 ? " Abbildung" : " Abbildungen") + " nacheinander auf Folie " + (info.cur + 1) +
        (n > 1 ? " bis " + (info.cur + n) : "") + " einfügen? " + (info.cur + n > info.count ? "Fehlende Folien werden am Ende angehängt." : "");
      $("c-confirm").hidden = false;
    });
  }

  function insertAll() {
    $("c-confirm").hidden = true;
    var items = S.collection.items.filter(function (i) { return S.M.byName[i.chart]; });
    var done = 0, info;
    return withBusy(function () {
      return command(cmdSlideInfo, {}).then(function (r) {
        info = r;
        return items.reduce(function (p, it, k) {
          return p.then(function () {
            var target = info.cur + k;
            var ensure = target < info.count ? Promise.resolve() : command(cmdAddSlide, {}).then(function (count) { info.count = count; });
            return ensure.then(function () { return k === 0 ? true : goToSlide(target); }).then(function (ok) {
              if (!ok) throw new Error("Folie " + (target + 1) + " ließ sich nicht öffnen.");
              var c = S.M.byName[it.chart];
              var v = c.variants.indexOf(it.variant) >= 0 ? it.variant : c.variants[0];
              setStatus("c-status", "Füge " + (k + 1) + " von " + items.length + " ein: " + c.headline);
              return insertChart(c, v);
            }).then(function () { done++; });
          });
        }, Promise.resolve());
      }).then(function () {
        setStatus("c-status", done + (done === 1 ? " Abbildung" : " Abbildungen") + " eingefügt, auf Folie " + (info.cur + 1) + (done > 1 ? " bis " + (info.cur + done) : "") + ".");
      }).catch(function (e) {
        setStatus("c-status", "Nach " + done + " Abbildungen abgebrochen: " + e.message, true);
      });
    });
  }

  // ------------------------------------------------------------------ custom charts

  function loadCatalog() {
    if (S.api.catalog) return Promise.resolve(S.api.catalog);
    return Promise.all([api("GET", "metrics"), S.api.channels ? Promise.resolve({ groups: S.api.channels }) : api("GET", "channels")]).then(function (r) {
      S.api.catalog = r[0].metrics.filter(function (m) { return m.status === "charted" && m.scopes; });
      S.api.byMetric = {};
      S.api.catalog.forEach(function (m) { S.api.byMetric[m.id] = m; });
      S.api.channels = r[1].groups;
      return S.api.catalog;
    });
  }

  function openCustom(pre) {
    S.custom = { metric: null, scope: (pre && pre.scope) || "", channel: (pre && pre.channel) || "", compare: "corpus",
                 group: "", channels: [], dim: (pre && pre.dim) || "grp_size", groups: [], video: (pre && pre.video) || "" };
    show("view-custom");
    $("cm-q").value = "";
    $("cm-result").textContent = "";
    setStatus("cm-status", "Lade die Messgrößen …");
    loadCatalog().then(function () {
      setStatus("cm-status", "");
      if (pre && pre.metric && S.api.byMetric[pre.metric]) chooseMetric(pre.metric);
      else { $("cm-step2").hidden = true; $("cm-chosen").hidden = true; renderMetricList(); $("cm-q").focus(); }
    }).catch(function (e) {
      setStatus("cm-status", (e.down ? "Der Diagrammdienst ist gerade nicht erreichbar. " : "") + e.message, true);
    });
  }

  function renderMetricList() {
    var ul = $("cm-list"), M = S.M, needle = Model.norm($("cm-q").value.trim());
    ul.textContent = "";
    ul.hidden = false;
    var list = S.api.catalog.filter(function (m) {
      return !needle || Model.norm(m.label + " " + m.unit + " " + (m.topic_label || "") + " " + m.table).indexOf(needle) >= 0;
    });
    list.sort(function (a, b) { return (a.topic_label || "").localeCompare(b.topic_label || "", "de") || a.label.localeCompare(b.label, "de"); });
    list.slice(0, 80).forEach(function (m) {
      var li = el("li");
      var b = button("", function () { chooseMetric(m.id); });
      b.appendChild(document.createTextNode(m.label + (m.unit ? " (" + m.unit + ")" : "")));
      b.appendChild(el("span", "m", " · " + (m.topic_label || m.table) + " · " + Object.keys(m.scopes).filter(function (s) { return SCOPE_LABEL[s]; }).map(function (s) { return SCOPE_LABEL[s]; }).join(", ")));
      li.appendChild(b);
      ul.appendChild(li);
    });
    if (list.length > 80) ul.appendChild(el("li", "muted small", "… und " + (list.length - 80) + " weitere. Genauer suchen."));
    if (!list.length) ul.appendChild(el("li", "muted small", "Keine Messgröße mit Bild passt. Anders suchen."));
  }

  function chooseMetric(id) {
    var m = S.api.byMetric[id];
    S.custom.metric = m;
    $("cm-chosen").textContent = "Messgröße: " + m.label + (m.unit ? " (" + m.unit + ")" : "") + " · " + (m.topic_label || m.table);
    $("cm-chosen").hidden = false;
    $("cm-list").hidden = true;
    $("cm-q").value = m.label;
    var scopes = Object.keys(m.scopes).filter(function (s) { return SCOPE_LABEL[s]; });
    if (scopes.indexOf(S.custom.scope) < 0) S.custom.scope = scopes[0];
    $("cm-step2").hidden = false;
    renderScopes();
  }

  function radio(name, value, label, checked, onChange) {
    var l = el("label");
    var r = el("input");
    r.type = "radio";
    r.name = name;
    r.value = value;
    r.checked = checked;
    r.addEventListener("change", function () { if (r.checked) onChange(value); });
    l.appendChild(r);
    l.appendChild(document.createTextNode(" " + label));
    return l;
  }

  function channelOptions(sel, cur, exclude) {
    S.M.index.channels.slice().sort(function (a, b) { return a[0].localeCompare(b[0], "de", { sensitivity: "base" }); }).forEach(function (ch) {
      if (exclude && exclude === ch[0]) return;
      option(sel, ch[0], ch[0] === ch[1] ? ch[0] : ch[0] + " (" + ch[1] + ")", null, cur);
    });
  }

  function groupSelect(cur, onChange) {
    var sel = el("select");
    option(sel, "", "Kanalgruppe wählen …", null, cur);
    S.M.index.facets.groups.forEach(function (g) {
      var og = document.createElement("optgroup");
      og.label = g[1];
      g[2].forEach(function (v) {
        var info = (S.api.channels || []).filter(function (x) { return x.id === g[0] + ":" + v[0]; })[0];
        option(og, g[0] + ":" + v[0], v[1] + (info ? " (" + info.handles.length + " Kanäle)" : ""), null, cur);
      });
      sel.appendChild(og);
    });
    sel.addEventListener("change", function () { onChange(sel.value); });
    return sel;
  }

  function renderScopes() {
    var C = S.custom, m = C.metric, box = $("cm-scopes");
    box.textContent = "";
    var scopes = ["all", "channel", "channels", "group", "groups", "video"];
    scopes.forEach(function (s) {
      if (!m.scopes[s]) return;
      box.appendChild(radio("cm-scope", s, SCOPE_LABEL[s], C.scope === s, function (v) { C.scope = v; renderScopes(); }));
    });
    var missing = scopes.filter(function (s) { return !m.scopes[s]; }).map(function (s) { return SCOPE_LABEL[s]; });
    var why = m.level === "channel" ? "Diese Messgröße hat einen Wert je Kanal, deshalb gibt es sie nur über alle Kanäle."
      : m.kind !== "values" && m.scopes.channel ? "Vergleiche mehrerer Kanäle oder Gruppen gibt es nur für Messgrößen mit einer Zahl je Video."
      : "";
    $("cm-unavailable").textContent = missing.length ? "Nicht möglich: " + missing.join(", ") + ". " + why : "";
    renderScopeDetail();
  }

  function renderScopeDetail() {
    var C = S.custom, m = C.metric, box = $("cm-scope-detail");
    box.textContent = "";
    if (C.scope === "channel") {
      var sel = el("select");
      option(sel, "", "Kanal wählen …", null, C.channel);
      channelOptions(sel, C.channel);
      sel.addEventListener("change", function () { C.channel = sel.value; renderForms(); });
      box.appendChild(sel);
      box.appendChild(radio("cm-compare", "corpus", "gegen den Gesamtbestand (Linie wie im Audit)", C.compare === "corpus", function (v) { C.compare = v; renderScopeDetail(); }));
      if (m.scopes.channel_vs_group) box.appendChild(radio("cm-compare", "group", "gegen eine Kanalgruppe (Stufenkurven)", C.compare === "group", function (v) { C.compare = v; renderScopeDetail(); }));
      box.appendChild(radio("cm-compare", "none", "ohne Vergleich", C.compare === "none", function (v) { C.compare = v; renderScopeDetail(); }));
      if (C.compare === "group") box.appendChild(groupSelect(C.group, function (v) { C.group = v; renderForms(); }));
    } else if (C.scope === "channels") {
      var filter = el("input");
      filter.type = "search";
      filter.placeholder = "Kanäle filtern";
      var list = el("div", "checklist");
      var fillChannels = function () {
        list.textContent = "";
        var needle = Model.norm(filter.value);
        S.M.index.channels.slice().sort(function (a, b) { return a[0].localeCompare(b[0], "de", { sensitivity: "base" }); }).forEach(function (ch) {
          if (needle && Model.norm(ch[0] + " " + ch[1]).indexOf(needle) < 0 && C.channels.indexOf(ch[0]) < 0) return;
          var l = el("label");
          var cb = el("input");
          cb.type = "checkbox";
          cb.checked = C.channels.indexOf(ch[0]) >= 0;
          cb.addEventListener("change", function () {
            if (cb.checked && C.channels.length >= 4) { cb.checked = false; setStatus("cm-status", "Höchstens 4 Kanäle.", true); return; }
            C.channels = cb.checked ? C.channels.concat([ch[0]]) : C.channels.filter(function (x) { return x !== ch[0]; });
            renderForms();
          });
          l.appendChild(cb);
          l.appendChild(document.createTextNode(ch[0] + (ch[1] !== ch[0] ? " (" + ch[1] + ")" : "")));
          list.appendChild(l);
        });
      };
      filter.addEventListener("input", fillChannels);
      fillChannels();
      box.appendChild(filter);
      box.appendChild(el("span", "muted small", "2 bis 4 Kanäle wählen."));
      box.appendChild(list);
    } else if (C.scope === "group") {
      box.appendChild(groupSelect(C.group, function (v) { C.group = v; renderForms(); }));
      box.appendChild(radio("cm-gcompare", "corpus", "gegen den Gesamtbestand", C.compare !== "none", function () { C.compare = "corpus"; renderForms(); }));
      box.appendChild(radio("cm-gcompare", "none", "ohne Vergleich", C.compare === "none", function () { C.compare = "none"; renderForms(); }));
    } else if (C.scope === "groups") {
      var dimSel = el("select");
      S.M.index.facets.groups.forEach(function (g) { option(dimSel, g[0], g[1], null, C.dim); });
      var checks = el("div", "checklist");
      var fillGroups = function () {
        checks.textContent = "";
        var g = S.M.index.facets.groups.filter(function (x) { return x[0] === C.dim; })[0];
        (g ? g[2] : []).forEach(function (v) {
          var id = g[0] + ":" + v[0];
          var info = (S.api.channels || []).filter(function (x) { return x.id === id; })[0];
          var l = el("label");
          var cb = el("input");
          cb.type = "checkbox";
          cb.checked = C.groups.indexOf(id) >= 0;
          cb.addEventListener("change", function () {
            if (cb.checked && C.groups.length >= 4) { cb.checked = false; setStatus("cm-status", "Höchstens 4 Gruppen.", true); return; }
            C.groups = cb.checked ? C.groups.concat([id]) : C.groups.filter(function (x) { return x !== id; });
            renderForms();
          });
          l.appendChild(cb);
          l.appendChild(document.createTextNode(v[1] + (info ? " (" + info.handles.length + " Kanäle)" : "")));
          checks.appendChild(l);
        });
      };
      dimSel.addEventListener("change", function () { C.dim = dimSel.value; C.groups = []; fillGroups(); renderForms(); });
      fillGroups();
      box.appendChild(dimSel);
      box.appendChild(el("span", "muted small", "2 bis 4 Gruppen wählen."));
      box.appendChild(checks);
    } else if (C.scope === "video") {
      var vq = el("input");
      vq.type = "search";
      vq.placeholder = "Videotitel suchen oder Video-ID eingeben";
      vq.value = C.video;
      var vl = el("ul", "pick-list");
      var fillVideos = function () {
        vl.textContent = "";
        var needle = Model.norm(vq.value.trim());
        if (/^[A-Za-z0-9_-]{11}$/.test(vq.value.trim())) C.video = vq.value.trim();
        var seen = 0;
        Object.keys(S.M.byVideo).some(function (vid) {
          var c = S.M.byVideo[vid][0];
          if (needle && Model.norm((c.videoTitle || "") + " " + vid + " " + (c.channel ? c.channel[0] : "")).indexOf(needle) < 0) return false;
          var li = el("li");
          li.appendChild(button((c.videoTitle || vid) + (c.channel ? " · " + c.channel[0] : "") + (c.views ? " · " + fmt(c.views) + " Aufrufe" : ""), function () {
            C.video = vid;
            vq.value = vid;
            vl.textContent = "";
            renderForms();
          }));
          vl.appendChild(li);
          return ++seen >= 30;
        });
        renderForms();
      };
      vq.addEventListener("input", fillVideos);
      box.appendChild(vq);
      box.appendChild(vl);
      if (!C.video) fillVideos();
    }
    renderForms();
  }

  function customRequest() {
    var C = S.custom, m = C.metric;
    if (!m) return { error: "Zuerst eine Messgröße wählen." };
    var body = { metric: m.id, scope: C.scope };
    var label = m.label + ": ";
    if (C.scope === "all") label += "alle Kanäle";
    if (C.scope === "channel") {
      if (!C.channel) return { error: "Einen Kanal wählen." };
      body.channels = [C.channel];
      body.compare = C.compare;
      if (C.compare === "group") {
        if (!C.group) return { error: "Eine Kanalgruppe für den Vergleich wählen." };
        body.group = C.group;
        label += C.channel + " gegen " + (S.M.groupLabel[C.group] || C.group);
      } else label += C.channel + (C.compare === "corpus" ? " gegen Gesamtbestand" : "");
    }
    if (C.scope === "channels") {
      if (C.channels.length < 2) return { error: "Mindestens 2 Kanäle wählen." };
      body.channels = C.channels.slice();
      label += C.channels.join(", ");
    }
    if (C.scope === "group") {
      if (!C.group) return { error: "Eine Kanalgruppe wählen." };
      body.group = C.group;
      body.compare = C.compare === "none" ? "none" : "corpus";
      label += (S.M.groupLabel[C.group] || C.group) + (body.compare === "corpus" ? " gegen Gesamtbestand" : "");
    }
    if (C.scope === "groups") {
      if (C.groups.length < 2) return { error: "Mindestens 2 Gruppen wählen." };
      body.groups = C.groups.slice();
      label += C.groups.map(function (g) { return S.M.groupLabel[g] || g; }).join(" / ");
    }
    if (C.scope === "video") {
      if (!/^[A-Za-z0-9_-]{11}$/.test(C.video)) return { error: "Ein Video wählen (Video-ID mit 11 Zeichen)." };
      body.video = C.video;
      var vc = (S.M.byVideo[C.video] || [])[0];
      label += vc && vc.videoTitle ? vc.videoTitle : C.video;
    }
    return { body: body, label: label };
  }

  function renderForms() {
    var C = S.custom, m = C.metric, box = $("cm-forms");
    box.textContent = "";
    if (!m) return;
    var key = C.scope === "channel" && C.compare === "group" ? "channel_vs_group" : C.scope;
    var forms = m.scopes[key] || [];
    var F = S.M.index.facets.forms;
    var text = forms.length === 2 && forms.indexOf("hexbin") >= 0
      ? "Dichtefeld ab 500 Werten, sonst Punktwolke (wie im Audit)"
      : forms.map(function (f) { return F[f] || f; }).join(", ");
    box.appendChild(el("p", "", text + ". Andere Diagrammarten bietet das Audit für diese Datenform nicht an."));
    var req = customRequest();
    $("cm-summary").textContent = req.error ? "" : req.label;
    $("cm-go").disabled = !!req.error;
    setStatus("cm-status", req.error || "");
  }

  function submitCustom() {
    var req = customRequest();
    if (req.error) { setStatus("cm-status", req.error, true); return; }
    $("cm-go").disabled = true;
    $("cm-result").textContent = "";
    setStatus("cm-status", "Schicke den Auftrag …");
    api("POST", "custom-charts", req.body).then(function (rec) {
      showCustomState(rec);
      if (rec.status === "queued" || rec.status === "running") pollCustom(rec.id, Date.now());
    }).catch(function (e) {
      setStatus("cm-status", e.message, true);
      $("cm-go").disabled = false;
    });
  }

  function pollCustom(id, t0) {
    window.setTimeout(function () {
      api("GET", "custom-charts/" + id).then(function (rec) {
        showCustomState(rec);
        if ((rec.status === "queued" || rec.status === "running") && Date.now() - t0 < 300000) pollCustom(id, t0);
      }).catch(function (e) { setStatus("cm-status", e.message, true); $("cm-go").disabled = false; });
    }, 1000);
  }

  function showCustomState(rec) {
    var box = $("cm-result");
    if (rec.status === "queued") { setStatus("cm-status", "In der Warteschlange" + (rec.queue_position ? ", Platz " + rec.queue_position : "") + " …"); return; }
    if (rec.status === "running") { setStatus("cm-status", "Wird gezeichnet …"); return; }
    $("cm-go").disabled = false;
    if (rec.status === "refused") {
      setStatus("cm-status", "Nicht gezeichnet: " + rec.message, true);
      return;
    }
    if (rec.status === "error") {
      setStatus("cm-status", rec.message || "Die Abbildung ließ sich nicht zeichnen.", true);
      return;
    }
    var c = Model.addCustom(S.M, rec);
    if (!c) c = S.M.byName["custom_" + rec.id];
    else Search.addCharts(S.X, [c]);
    setStatus("cm-status", rec.cached ? "Diese Abbildung gab es schon, sie wurde nicht neu gezeichnet." : "Fertig.");
    box.textContent = "";
    var card = el("div", "result-card");
    var img = el("img");
    img.alt = c.headline;
    img.src = BASE + Model.pngPath(c, "mit-hinweisen");
    card.appendChild(img);
    card.appendChild(el("p", "claim", c.claim));
    card.appendChild(el("p", "muted small", c.caveat));
    card.appendChild(el("p", "mono", c.footer));
    var actions = el("div", "actions");
    actions.appendChild(button("Ansehen und einfügen", function () { openPreview(c, "mit-hinweisen", { from: "custom" }); }, "primary"));
    card.appendChild(actions);
    box.appendChild(card);
  }

  // ------------------------------------------------------------------ login

  function showLogin(code) {
    show("view-login");
    $("login-msg").textContent = code === 403 ? "Angemeldet, aber nicht in der Gruppe realm-datenkrake." : "";
  }

  // The popup loses its opener once authentik (another site) has been in it, so neither
  // postMessage nor window.close() can be relied on. Poll a tiny gated file instead.
  var loginTimer = null;
  function login() {
    var w = window.open(BASE + "login", "datenkrake-charts-login", "width=520,height=720");
    if (!w) {
      $("login-msg").textContent = "Das Anmeldefenster wurde blockiert. Bitte Pop-ups für diese Seite erlauben.";
      return;
    }
    $("login-msg").textContent = "Warte auf die Anmeldung …";
    var tries = 0;
    window.clearInterval(loginTimer);
    loginTimer = window.setInterval(function () {
      if (++tries > 300) { window.clearInterval(loginTimer); return; }
      fetch(BASE + "version.json", { credentials: "same-origin", cache: "no-store" }).then(function (r) {
        if (r.ok) { window.clearInterval(loginTimer); start(); }
      }).catch(function () {});
    }, 1500);
  }

  window.addEventListener("message", function (ev) {
    if (ev.origin === window.location.origin && ev.data === "datenkrake-charts-login") start();
  });

  // ------------------------------------------------------------------ boot

  function restoreFilters() {
    var saved = storeGet(STORE) || {};
    S.filters = Object.assign({}, DEFAULTS);
    Object.keys(saved.filters || {}).forEach(function (k) {
      if (FILTERS.indexOf(k) >= 0 && typeof saved.filters[k] === "string") S.filters[k] = saved.filters[k];
    });
    var M = S.M;
    if (S.filters.metric && !M.byMetric[S.filters.metric]) S.filters.metric = "";
    if (S.filters.channel && !M.byChannel[S.filters.channel]) S.filters.channel = "";
    if (S.filters.topic && !M.topicLabel[S.filters.topic]) S.filters.topic = "";
    if (S.filters.source && !M.sourceLabel[S.filters.source] && S.filters.source !== "custom") S.filters.source = "";
    S.sort = saved.sort || "relevance";
    S.flat = !!saved.flat;
    $("f-sort").value = S.sort;
    $("flat").checked = S.flat;
    toggleFilters(!!saved.open);
  }

  function toggleFilters(open) {
    var e = $("filters");
    if (open === undefined) open = e.hidden;
    e.hidden = !open;
    $("toggle-filters").textContent = open ? "Filter ausblenden" : "Filter anzeigen";
    $("toggle-filters").setAttribute("aria-expanded", open ? "true" : "false");
    if (open && S.M && S.filtersDirty) renderFilterOptions(S.filterCounts || null);
  }

  var started = false;
  function start() {
    if (started && S.M) return;
    started = true;
    loadAll().then(function () {
      restoreFilters();
      show("view-list");
      update();
      var editIsCustom = S.initEdit && /"path":"custom\//.test(String(S.initEdit.data || ""));
      var team = apiInit().then(function (ok) {
        if (current() === "view-list") update();
        if (current() === "view-preview" && S.chart) renderPreviewTools(S.chart);
        return ok;
      });
      // A double-clicked custom chart needs the API's list first; everything else starts at once.
      var ready = editIsCustom ? Promise.race([team, new Promise(function (r) { window.setTimeout(r, 4000); })]) : Promise.resolve();
      ready.then(function () {
        resumeEdit();
        if (!S.edit) $("q").focus();
      });
      scanDeck(true).catch(function () {});
    }).catch(function (e) {
      started = false;
      if (e && e.login) showLogin(e.login);
      else { show("view-login"); $("login-msg").textContent = "Fehler: " + (e && e.message || e); }
    });
  }

  function wire() {
    $("q").addEventListener("input", onInput);
    FILTERS.forEach(function (k) {
      $("f-" + k).addEventListener("change", function () { readFilters(); S.question = null; update(); });
    });
    $("f-sort").addEventListener("change", function () { readFilters(); update(); });
    $("flat").addEventListener("change", function () { readFilters(); update(); });
    $("toggle-filters").addEventListener("click", function () { toggleFilters(); saveFilters(); });
    $("reset-filters").addEventListener("click", resetFilters);
    $("home").addEventListener("click", function () { S.question = null; S.browseAll = false; $("q").value = ""; S.filters = Object.assign({}, DEFAULTS); S.suppressed = {}; saveFilters(); update(); });
    $("more").addEventListener("click", renderMore);
    $("back").addEventListener("click", goBack);
    document.querySelectorAll("input[name=variant]").forEach(function (r) {
      r.addEventListener("change", function () { if (r.checked) { S.variant = r.value; renderVariant(); } });
    });
    $("insert").addEventListener("click", insert);
    $("insert-extra").addEventListener("click", insert);
    $("replace").addEventListener("click", replace);
    $("stale-update").addEventListener("click", replace);
    $("frozen-current").addEventListener("click", function () { S.showCurrent = !S.showCurrent; renderVariant(); });
    $("edit-end").addEventListener("click", endEdit);
    $("edit-back").addEventListener("click", function () { if (S.edit) enterEdit(S.edit.objectId, S.edit.data); });
    $("selection-edit").addEventListener("click", function () { if (S.selected) enterEdit(S.selected.objectId, S.selected.data); });
    $("login").addEventListener("click", login);
    $("api-retry").addEventListener("click", function () {
      apiInit().then(function (ok) { if (ok && current() === "view-list") update(); });
    });
    $("freeze").addEventListener("change", function () { setFreeze($("freeze").checked); });

    $("p-fav").addEventListener("click", toggleFavorite);
    $("p-collection").addEventListener("change", onCollectionSelect);
    $("p-newcoll-save").addEventListener("click", function () { createCollectionWith(S.chart); });
    $("p-member").addEventListener("change", function () { var c = S.M.byName[$("p-member").value]; if (c) openPreview(c, null, { keepScroll: true }); });
    $("p-member-filter").addEventListener("input", function () { renderFamily(S.chart); });
    $("p-img").addEventListener("click", openBig);
    $("p-big").addEventListener("click", openBig);
    $("p-compare").addEventListener("click", openCompare);
    $("p-custom").addEventListener("click", function () {
      var c = S.chart;
      openCustom({ metric: c.metric[0], scope: c.level === "c" ? "channel" : "all", channel: c.channel ? c.channel[0] : "" });
    });
    $("ov-close").addEventListener("click", closeOverlay);
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeOverlay(); });

    $("c-back").addEventListener("click", function () { S.backTo = "list"; show("view-list"); update(); });
    $("c-save").addEventListener("click", saveCollection);
    $("c-delete").addEventListener("click", deleteCollection);
    $("c-insert-all").addEventListener("click", askInsertAll);
    $("c-confirm-yes").addEventListener("click", insertAll);
    $("c-confirm-no").addEventListener("click", function () { $("c-confirm").hidden = true; });

    $("cm-back").addEventListener("click", function () { if (S.chart && S.backTo !== "custom") show("view-preview"); else { show("view-list"); update(); } });
    $("cm-q").addEventListener("input", function () { $("cm-step2").hidden = true; $("cm-chosen").hidden = true; S.custom.metric = null; renderMetricList(); });
    $("cm-go").addEventListener("click", submitCustom);
  }

  function applyTheme(theme) {
    var type = theme && theme.type || "";
    document.body.classList.toggle("dark", /dark/.test(type));
  }

  // For the browser tests (test/browser/*.mjs).
  window.__dk = { S: S, Model: Model, Search: Search, update: update, openPreview: openPreview, scanDeck: scanDeck,
                  goToSlide: goToSlide, insertChart: insertChart, openCustom: openCustom, openCollection: openCollection,
                  openQuestion: openQuestion, apiInit: apiInit, setFreeze: setFreeze, command: command,
                  enterEdit: enterEdit, endEdit: endEdit, method: method, current: current, recommended: recommended };

  window.Asc.plugin.init = function (initData) {
    var info = window.Asc.plugin.info || {};
    S.t0 = performance.now();
    if (info.objectId !== undefined && info.objectId !== null) {
      S.initEdit = { objectId: info.objectId, data: typeof initData === "string" && initData ? initData : info.data };
    }
    wire();
    watchSelection();
    start();
  };

  window.Asc.plugin.onThemeChanged = function (theme) {
    window.Asc.plugin.onThemeChangedBase(theme);
    applyTheme(theme);
  };

  window.Asc.plugin.button = function (id) {
    if (id === -1) this.executeCommand("close", "");
  };
})(window);
