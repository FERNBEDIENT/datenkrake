/* The slide engine. Global `Deck`. See ENGINE.md.
 *
 * index.html            projector: stage, keys, hash, black screen, settings (p), presenter (s)
 * index.html?preview    rendering only (presenter's previews): no keys, no sync, no live, no motion
 * index.html?print      like preview, plus fixed "now" (snapshot time) for PDF and PNG export
 * presenter.html        headless: Deck.start({ stage: false }) keeps the navigation state only
 *
 * Both windows sync through BroadcastChannel "datenkrake-vortrag"; attendee toggles sync
 * through localStorage. Nothing here may throw on stage: every slide hook runs in try/catch. */
(function (root) {
  "use strict";

  var K = root.Kit, F = root.Fmt, C = root.Charts, A = root.Attendees, L = root.Live, N = root.Notes;
  var params = new URLSearchParams(root.location.search);
  var MODE = params.has("print") ? "print" : params.has("preview") ? "preview" : "stage";
  var STATIC = MODE !== "stage";
  var BC_NAME = "datenkrake-vortrag";
  var TIMER_KEY = "datenkrake-vortrag.timer";
  var STAGE_W = 1920, STAGE_H = 1080;
  var FADE_MS = 250;

  var slides = [];
  var byId = {};
  var handlers = {};
  var errors = {};
  var missing = {}; // slide id → data paths that ctx.value() did not find (fallback used)
  var current = null; // { def, index, step, layer, overlay, ctx }
  var dom = {};
  var bc = null;
  var started = false;
  var role = MODE; // "stage" | "preview" | "print" | "presenter"
  var renderToken = 0;
  var state = {
    data: { meta: {}, channels: {}, facts: {} },
    notes: {},
    index: -1,
    step: 0,
    black: false,
    settings: false,
  };

  var Deck = { MODE: MODE, state: state, errors: errors, missing: missing };

  // ---------- registration ----------
  Deck.slide = function (def) {
    if (!def || !def.id) { console.error("Deck.slide: id fehlt", def); return; }
    if (byId[def.id]) { console.error("Deck.slide: doppelte id " + def.id); return; }
    var d = Object.assign({ part: "start", speaker: "beide", type: "zusammenhang", minutes: 1, steps: 0, requires: [] }, def);
    d.steps = Math.max(0, d.steps | 0);
    d.requires = [].concat(d.requires || []);
    slides.push(d);
    byId[d.id] = d;
  };

  Deck.PARTS = K.PARTS;
  Deck.PART_TITLES = {
    start: "Start", raum: "Ein Blick in den Raum", videos: "01 Videos & Shorts", sprache: "02 Wie die Szene spricht",
    kommentare: "03 Kommentare", rhythmus: "04 Rhythmus", thumbnails: "05 Thumbnails & Titel", geld: "06 Geld & Produkte",
    experiment: "Selbstexperiment FERNBEDIENT", danke: "Danke + Fragen",
  };

  function on(ev, fn) { (handlers[ev] = handlers[ev] || []).push(fn); }
  function emit(ev, arg) { (handlers[ev] || []).forEach(function (fn) { try { fn(arg); } catch (e) { console.error(e); } }); }
  Deck.on = on;

  // Why a slide is skipped: "requires" (a creator is absent), "skip" (its skip(ctx) said so) or null.
  // Evaluated on every call, so it follows the attendee toggles.
  function skipReason(def) {
    if (def.requires.some(function (k) { return !A.has(k); })) return "requires";
    if (typeof def.skip === "function") {
      try {
        if (def.skip(baseCtx(def))) return "skip";
      } catch (e) {
        report(def, "skip", e);
      }
    }
    return null;
  }
  function skipped(def) { return skipReason(def) !== null; }
  Deck.isSkipped = function (id) { return byId[id] ? skipped(byId[id]) : true; };
  Deck.list = function () {
    return slides.map(function (d, i) {
      var why = skipReason(d);
      return { index: i, id: d.id, title: d.title || null, part: d.part, speaker: d.speaker, type: d.type, minutes: d.minutes,
        steps: d.steps, requires: d.requires.slice(), skipped: why !== null, skipReason: why };
    });
  };
  Deck.get = function (id) { return byId[id] || null; };
  Deck.current = function () {
    var d = slides[state.index];
    return d ? { id: d.id, index: state.index, step: state.step, steps: d.steps, part: d.part } : null;
  };

  // ---------- data ----------
  function fetchJSON(url) {
    return fetch(url, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }
  Deck.load = function () {
    return Promise.all([fetchJSON("data/deck-data.json"), fetchJSON("data/anwesend.json"), fetchJSON("data/notizen.json"), fetchEdits()])
      .then(function (r) {
        var d = r[0] || {};
        state.data = { meta: d.meta || {}, channels: d.channels || {}, facts: d.facts || {} };
        state.dataLoaded = !!r[0];
        setNotes(r[2] || {}, r[3]);
        A.init(r[1], state.data.channels);
        Deck.data = state.data;
      });
  };

  // ---------- notes: the file plus the edits saved online ----------
  // Online (/viewer/) the save service of deploy/notes answers api/notes; the local server
  // (serve.py) answers { local: true }, the PDF export does not ask. state.notesApi is true when
  // edits can be saved.
  state.noteFile = {};
  state.noteEdits = {};
  state.notesApi = false;
  function fetchEdits() {
    if (MODE === "print" || MODE === "preview") return Promise.resolve(null);
    return fetch("api/notes", { cache: "no-store", credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }
  function setNotes(file, res) {
    if (file) state.noteFile = file;
    if (res) {
      state.notesApi = !res.local;
      state.noteEdits = res.edits || {};
    }
    state.notes = N.applyEdits(state.noteFile, state.noteEdits);
  }
  // Reloads the file and the edits; emits "change" when a note changed.
  Deck.refreshNotes = function () {
    var before = N.canon(state.notes);
    return Promise.all([fetchJSON("data/notizen.json"), fetchEdits()]).then(function (r) {
      setNotes(r[0], r[1]);
      if (N.canon(state.notes) !== before) emit("change", Deck.current());
    });
  };
  // Deck.saveNote(id, { regie, absaetze, base, rev }) → Promise of { ok, status, edit, current, error }
  Deck.saveNote = function (id, body) {
    return fetch("api/notes/" + encodeURIComponent(id), {
      method: "PUT", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok && j.edit) {
          state.noteEdits[id] = j.edit;
          setNotes(null, null);
          send({ type: "reload-notes" });
          emit("change", Deck.current());
          return { ok: true, status: r.status, edit: j.edit };
        }
        return { ok: false, status: r.status, current: j.current || null, error: j.error || null };
      });
    }, function (e) { return { ok: false, status: 0, error: String(e && e.message || e) }; });
  };

  // Load the slide files listed in index.html (used by the presenter view so the list lives in one place).
  Deck.loadSlidesFrom = function (url) {
    return fetch(url, { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (html) {
      var srcs = [];
      html.replace(/<script[^>]+src="(slides\/[^"]+\.js)"/g, function (_, s) { srcs.push(s); return _; });
      return srcs.reduce(function (p, src) {
        return p.then(function () {
          return new Promise(function (resolve) {
            var s = document.createElement("script");
            s.src = src;
            s.onload = resolve;
            s.onerror = function () { console.error("Folien-Datei fehlt: " + src); resolve(); };
            document.head.appendChild(s);
          });
        });
      }, Promise.resolve());
    });
  };

  // ---------- context ----------
  function resolve(path) {
    return N ? N.resolvePath(path, state.data, A.room(state.data)) : undefined;
  }
  // The data part of ctx; also what skip(ctx) receives.
  function baseCtx(def) {
    var ctx = {
      data: state.data,
      room: A.room(state.data),
      fmt: F,
      slide: def,
      mode: MODE,
      missing: [],
      channel: function (key) {
        var c = state.data.channels[key] || {};
        return Object.assign({ key: key, title: A.title(key), present: A.has(key) }, c, { title: c.title || A.title(key) });
      },
      title: A.title,
      fact: function (id) { return state.data.facts[id || def.id] || {}; },
      // ctx.value("shorts.values.shorts_2026", fallback) – the same paths as the note templates
      value: function (path, fallback) {
        var v = resolve(path);
        if (v === undefined || v === null) { ctx.missing.push(path); return fallback; }
        return v;
      },
      // "room" for a creator in the room, else "rest"
      tone: function (key) { return key !== A.SELF && A.has(key) ? "room" : "rest"; },
      now: function () {
        if (MODE === "print" && state.data.meta.snapshot_utc) return new Date(state.data.meta.snapshot_utc);
        return new Date();
      },
      talkStart: function () { var t = readTimer(); return t.start ? new Date(t.start) : null; },
    };
    return ctx;
  }
  function makeCtx(def, el, overlay, step) {
    var ctx = baseCtx(def);
    ctx.kit = K;
    ctx.charts = C;
    ctx.live = L.scope();
    ctx.color = { room: C.color("room"), point: C.color("point"), rest: C.color("rest"), text: C.color("text"), muted: C.color("muted") };
    ctx.step = step;
    ctx.overlay = overlay;
    ctx.view = { width: el.clientWidth, height: el.clientHeight };
    return ctx;
  }

  function report(def, phase, e) {
    var msg = phase + ": " + (e && e.message ? e.message : String(e));
    errors[def.id] = msg;
    console.error("Folie " + def.id + " – " + msg, e);
    emit("error", { id: def.id, message: msg });
  }
  function safe(def, phase, fn) {
    try { fn(); } catch (e) { report(def, phase, e); }
  }

  // ---------- rendering ----------
  function buildStage() {
    document.body.classList.add("deck-body");
    if (STATIC) document.body.classList.add("deck-static", "deck-preview");
    var stage = document.getElementById("deck-stage") || document.body.appendChild(K.h("div", { id: "deck-stage" }));
    var app = K.app({ active: "start" });
    stage.appendChild(app.root);
    dom.stage = stage;
    dom.app = app;
    dom.black = document.body.appendChild(K.h("div", { class: "deck-black", "aria-hidden": "true" }));
    // Easter egg: open repairs on Settings, as HA counts them, and one more every 1 to 4 seconds. Key n opens them.
    if (!STATIC && app.sidebar.setCount) {
      var repairs = 36;
      app.sidebar.setCount("Einstellungen", repairs);
      (function next() {
        root.setTimeout(function () { app.sidebar.setCount("Einstellungen", ++repairs); next(); }, 1000 + Math.random() * 3000);
      })();
    }
    fit();
    root.addEventListener("resize", fit);
  }
  function toggleRepairs() {
    if (!dom.app) return;
    if (dom.repairs) { dom.repairs.remove(); dom.repairs = null; return; }
    dom.repairs = K.dialog({
      title: "Reparaturen",
      top: true,
      content: K.entityRow({
        icon: "alert-circle-outline",
        color: "var(--warning-color)",
        name: "Datenkrake: Ältere Videos werden seit Juni nicht mehr abgefragt",
        secondary: "Ist bekannt und steht auf der Liste, aber die Liste ist lang.",
      }),
    });
    dom.app.root.appendChild(dom.repairs);
  }
  // Deck.layout (set by js/mobile.js on phones) may return { width, height, top } for the
  // box the stage should fill; without it the stage is centred and letterboxed in the window.
  function fit() {
    if (!dom.stage) return;
    var box = typeof Deck.layout === "function" ? Deck.layout() : null;
    var w = box ? box.width : root.innerWidth, hh = box ? box.height : root.innerHeight;
    var s = Math.min(w / STAGE_W, hh / STAGE_H);
    if (box && box.top != null) {
      dom.stage.style.top = box.top + "px";
      dom.stage.style.transformOrigin = "50% 0";
      dom.stage.style.transform = "translate(-50%, 0) scale(" + s + ")";
    } else {
      dom.stage.style.top = "";
      dom.stage.style.transformOrigin = "";
      dom.stage.style.transform = "translate(-50%, -50%) scale(" + s + ")";
    }
  }
  Deck.fit = fit;

  function teardown(c) {
    if (!c) return;
    safe(c.def, "leave", function () { if (c.def.leave) c.def.leave(c.layer, c.ctx); });
    c.ctx.live.stopAll();
    c.left = true;
  }
  function removeLayer(c) {
    if (!c) return;
    C.disposeIn(c.layer);
    C.disposeIn(c.overlay);
    if (c.layer.parentNode) c.layer.parentNode.removeChild(c.layer);
    if (c.overlay.parentNode) c.overlay.parentNode.removeChild(c.overlay);
  }

  function renderSlide(index, step, fade) {
    var def = slides[index];
    var layer = K.h("div", { class: "deck-slide", dataset: { id: def.id } });
    var overlay = K.h("div", { class: "deck-overlay", dataset: { id: def.id } });
    // When the sidebar comes or goes, the old slide reflows to the new width too and would jump
    // sideways while it fades out; cut instead, as HA does when the sidebar toggles.
    if (current && !!current.def.sidebar !== !!def.sidebar) fade = false;
    if (fade) { layer.style.opacity = "0"; overlay.style.opacity = "0"; }
    // Once the talk runs the sidebar is hidden (like HA's „Seitenleiste immer ausblenden“) and
    // its width goes to the cards; only slides with `sidebar: true` (the title slides) keep it.
    // Set before render so charts measure the final width.
    dom.app.root.classList.toggle("sidebar-hidden", !def.sidebar);
    dom.app.viewport.appendChild(layer);
    dom.app.root.appendChild(overlay);
    var ctx = makeCtx(def, layer, overlay, step);
    delete errors[def.id];
    safe(def, "render", function () { def.render(layer, ctx); });
    if (def.step) safe(def, "step", function () { def.step(layer, ctx, step); });
    if (ctx.missing.length) missing[def.id] = ctx.missing.slice(); else delete missing[def.id];
    var prev = current;
    current = { def: def, index: index, step: step, layer: layer, overlay: overlay, ctx: ctx };
    dom.app.topbar.setActive(def.part);
    if (dom.app.topbar.setLabels) dom.app.topbar.setLabels(def.tabs || null);
    document.title = "YouTube Mining – " + (def.title || def.id);
    if (prev) teardown(prev);
    if (fade && prev) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          layer.style.opacity = "1";
          overlay.style.opacity = "1";
          prev.layer.style.opacity = "0";
          prev.overlay.style.opacity = "0";
          setTimeout(function () { removeLayer(prev); }, FADE_MS + 50);
        });
      });
    } else {
      layer.style.opacity = "1";
      overlay.style.opacity = "1";
      removeLayer(prev);
    }
    if (def.enter) safe(def, "enter", function () { def.enter(layer, ctx); });
  }

  // ---------- navigation ----------
  function clampStep(def, s) { return Math.max(0, Math.min(def.steps, s | 0)); }
  function setHash(def, step) {
    var h = "#" + def.id + (step ? "/" + step : "");
    if (root.location.hash !== h) {
      try { root.history.replaceState(null, "", h); } catch (e) { root.location.hash = h; }
    }
  }
  function parseHash() {
    var h = decodeURIComponent((root.location.hash || "").replace(/^#/, ""));
    if (!h) return null;
    var m = /^([^/]+)(?:\/(\d+))?$/.exec(h);
    if (!m || !byId[m[1]]) return null;
    return { index: slides.indexOf(byId[m[1]]), step: m[2] ? Number(m[2]) : 0 };
  }

  // opts: { remote, user, rerender, instant }
  function go(index, step, opts) {
    opts = opts || {};
    if (index < 0 || index >= slides.length) return;
    var def = slides[index];
    step = clampStep(def, step);
    var prevDef = slides[state.index];
    if (dom.stage) {
      if (current && current.index === index && !opts.rerender) {
        if (step !== current.step) {
          current.step = step;
          current.ctx.step = step;
          if (def.step) safe(def, "step", function () { def.step(current.layer, current.ctx, step); });
        }
      } else {
        renderSlide(index, step, !STATIC && !opts.instant && !opts.rerender);
      }
    }
    var changed = state.index !== index || state.step !== step;
    state.index = index;
    state.step = step;
    if (role !== "preview") setHash(def, step);
    if (opts.user && (changed || !readTimer().start)) timerNav(def, prevDef, opts.forward);
    if (!opts.remote && role !== "preview" && role !== "print") send({ type: "nav", id: def.id, step: step });
    emit("change", Deck.current());
    renderToken++;
  }
  Deck.go = function (id, step, opts) {
    var d = byId[id];
    if (d) go(slides.indexOf(d), step || 0, Object.assign({ user: true }, opts || {}));
  };

  function nextVisible(from, dir) {
    for (var i = from + dir; i >= 0 && i < slides.length; i += dir) if (!skipped(slides[i])) return i;
    return -1;
  }
  Deck.next = function () {
    var def = slides[state.index];
    if (!def) return;
    if (state.step < def.steps) return go(state.index, state.step + 1, { user: true, forward: true });
    var j = nextVisible(state.index, 1);
    if (j >= 0) go(j, 0, { user: true, forward: true });
  };
  Deck.prev = function () {
    var def = slides[state.index];
    if (!def) return;
    if (state.step > 0) return go(state.index, state.step - 1, { user: true });
    var j = nextVisible(state.index, -1);
    if (j >= 0) go(j, slides[j].steps, { user: true });
  };
  Deck.first = function () { var j = nextVisible(-1, 1); if (j >= 0) go(j, 0, { user: true }); };
  Deck.last = function () { var j = nextVisible(slides.length, -1); if (j >= 0) go(j, slides[j].steps, { user: true }); };
  // What the next key press will show: { id, step } or null
  Deck.peekNext = function () {
    var def = slides[state.index];
    if (!def) return null;
    if (state.step < def.steps) return { id: def.id, step: state.step + 1 };
    var j = nextVisible(state.index, 1);
    return j >= 0 ? { id: slides[j].id, step: 0 } : null;
  };

  // ---------- black screen ----------
  function setBlack(on, opts) {
    state.black = !!on;
    if (dom.black) dom.black.classList.toggle("on", state.black);
    if (!(opts && opts.remote)) send({ type: "black", on: state.black });
    emit("black", state.black);
  }
  Deck.toggleBlack = function () { setBlack(!state.black); };
  Deck.setBlack = setBlack;

  // ---------- settings (key p) ----------
  function setSettings(open) {
    state.settings = !!open;
    if (state.settings && !dom.settings) {
      // HA keeps the sidebar on settings pages, with the cog selected
      var page = A.renderSettings({ zoom: 1, onClose: function () { setSettings(false); } });
      var unselect = function (it) { return Object.assign({}, it, { selected: false }); };
      var sb = K.sidebar(Object.assign({}, K.SIDEBAR, {
        items: K.SIDEBAR.items.map(unselect),
        bottom: K.SIDEBAR.bottom.map(function (it) { return Object.assign({}, it, { selected: it.icon === "cog" }); }),
      }));
      dom.settings = K.h("div", { class: "deck-settings-shell deck-settings-layer ha-root", "data-zoom": "", style: { "--deck-zoom": "1" } },
        sb, K.h("div", { class: "ha-main" }, page));
      // On phones (js/mobile.js) the screen sits outside the scaled stage, at device size.
      var host = document.body.classList.contains("deck-mobile") || !dom.app ? document.body : dom.app.root.parentNode;
      host.appendChild(dom.settings);
    } else if (!state.settings && dom.settings) {
      dom.settings.parentNode.removeChild(dom.settings);
      dom.settings = null;
    }
    emit("settings", state.settings);
  }
  Deck.toggleSettings = function () { setSettings(!state.settings); };
  Deck.setSettings = setSettings;

  // ---------- timer (starts on the first advance, t resets) ----------
  function readTimer() {
    try {
      var t = JSON.parse(localStorage.getItem(TIMER_KEY) || "null");
      if (t && typeof t === "object") return Object.assign({ start: null, parts: {}, slides: {}, cur: null }, t);
    } catch (e) {}
    return { start: null, parts: {}, slides: {}, cur: null };
  }
  function writeTimer(t) {
    try { localStorage.setItem(TIMER_KEY, JSON.stringify(t)); } catch (e) {}
    send({ type: "timer" });
    emit("timer", t);
  }
  function timerNav(def, prevDef, forward) {
    if (role === "preview" || role === "print") return;
    var t = readTimer();
    var now = Date.now();
    if (!t.start) {
      if (!forward) return;
      t.start = now;
      t.cur = { part: def.part, id: def.id, at: now };
      return writeTimer(t);
    }
    if (t.cur) {
      var dt = now - t.cur.at;
      t.parts[t.cur.part] = (t.parts[t.cur.part] || 0) + dt;
      t.slides[t.cur.id] = (t.slides[t.cur.id] || 0) + dt;
    }
    t.cur = { part: def.part, id: def.id, at: now };
    writeTimer(t);
  }
  Deck.timer = readTimer;
  Deck.resetTimer = function () { writeTimer({ start: null, parts: {}, slides: {}, cur: null }); };
  // elapsed ms: { total, parts: { id: ms }, slides: { id: ms } } including the running segment
  Deck.elapsed = function () {
    var t = readTimer();
    var now = Date.now();
    var parts = Object.assign({}, t.parts), sl = Object.assign({}, t.slides);
    if (t.start && t.cur) {
      parts[t.cur.part] = (parts[t.cur.part] || 0) + (now - t.cur.at);
      sl[t.cur.id] = (sl[t.cur.id] || 0) + (now - t.cur.at);
    }
    return { running: !!t.start, total: t.start ? now - t.start : 0, parts: parts, slides: sl };
  };

  // ---------- presenter window ----------
  Deck.openPresenter = function () {
    var w = root.open("presenter.html" + root.location.hash, "datenkrake-presenter", "width=1440,height=900");
    if (w) w.focus();
  };

  // ---------- sync between windows ----------
  function send(msg) {
    if (!bc) return;
    msg.from = role;
    try { bc.postMessage(msg); } catch (e) {}
  }
  function onMessage(ev) {
    var m = ev.data || {};
    if (m.type === "nav") {
      var d = byId[m.id];
      if (d && (state.index !== slides.indexOf(d) || state.step !== m.step)) go(slides.indexOf(d), m.step, { remote: true });
    } else if (m.type === "black") {
      setBlack(m.on, { remote: true });
    } else if (m.type === "hello") {
      if (role === "stage" && slides[state.index]) send({ type: "nav", id: slides[state.index].id, step: state.step });
      if (role === "stage") send({ type: "black", on: state.black });
    } else if (m.type === "live") {
      emit("live", m);
    } else if (m.type === "timer") {
      emit("timer", readTimer());
    } else if (m.type === "reload-notes") {
      Deck.refreshNotes();
    }
  }

  // ---------- keys ----------
  function onKey(e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    var k = e.key;
    if (state.settings) {
      if (k === "Escape" || k === "p" || k === "P") { e.preventDefault(); setSettings(false); }
      return;
    }
    var handled = true;
    switch (k) {
      case "ArrowRight": case "ArrowDown": case "PageDown": case "Enter":
        Deck.next(); break;
      case " ": case "Spacebar":
        if (e.shiftKey) Deck.prev(); else Deck.next(); break;
      case "ArrowLeft": case "ArrowUp": case "PageUp": case "Backspace":
        Deck.prev(); break;
      case "Home": Deck.first(); break;
      case "End": Deck.last(); break;
      case "b": case "B": case ".": Deck.toggleBlack(); break;
      case "f": case "F":
        if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {});
        break;
      case "p": case "P": setSettings(true); break;
      case "s": case "S": if (role === "stage") Deck.openPresenter(); else handled = false; break;
      case "t": case "T": Deck.resetTimer(); break;
      case "n": case "N": if (role === "stage") toggleRepairs(); else handled = false; break;
      case "Escape": if (dom.repairs) toggleRepairs(); else handled = false; break;
      default: handled = false;
    }
    if (handled) e.preventDefault();
  }
  Deck.handleKey = onKey;

  // ---------- start ----------
  // Deck.start()                    projector (or preview/print, from the URL)
  // Deck.start({ stage: false })    presenter: navigation state, sync and timer only
  Deck.start = function (opts) {
    if (started) return Deck.ready;
    started = true;
    opts = opts || {};
    if (opts.stage === false) role = "presenter";
    if (STATIC) { C.static = true; L.enabled = false; }
    Deck.ready = Deck.load().then(function () {
      if (opts.slidesFrom) return Deck.loadSlidesFrom(opts.slidesFrom);
    }).then(function () {
      // fonts.ready only waits for weights some element already asked for; load all four
      // up front so the first chart with bold text does not measure before Roboto Bold arrives.
      if (!document.fonts || !document.fonts.load) return null;
      var loads = ["300", "400", "500", "700"].map(function (w) {
        return document.fonts.load(w + " 16px Roboto").catch(function () {});
      });
      // the bundled emoji subset (css/emoji.css) loads on first use; fetch it before the first slide
      loads.push(document.fonts.load('16px "Deck Emoji"', "\u{1F44D}").catch(function () {}));
      return Promise.all(loads).then(function () { return document.fonts.ready; });
    }).then(function () {
      if (role !== "presenter") buildStage();
      if (role !== "preview" && role !== "print" && typeof BroadcastChannel !== "undefined") {
        bc = new BroadcastChannel(BC_NAME);
        bc.onmessage = onMessage;
      }
      if (role === "stage" || role === "presenter") document.addEventListener("keydown", onKey);
      if (role === "stage") {
        setupCursor();
        L.onLog = function (e) { send({ type: "live", ok: e.ok, at: e.at }); };
      }
      root.addEventListener("hashchange", function () {
        var p = parseHash();
        if (p && (p.index !== state.index || p.step !== state.step)) go(p.index, p.step, { instant: STATIC, remote: role === "preview" });
      });
      A.onChange(function () {
        if (current) go(current.index, current.step, { rerender: true, remote: true });
        emit("room");
        emit("change", Deck.current());
      });
      // Note edits from the other device show up within 20 s, and right away when the window
      // comes back to the front (a phone waking up). Only online, where edits can be saved.
      if (role === "stage" || role === "presenter") {
        var pollNotes = function () { if (state.notesApi && document.visibilityState !== "hidden") Deck.refreshNotes(); };
        root.setInterval(pollNotes, 20000);
        document.addEventListener("visibilitychange", pollNotes);
      }
      // The first position is not broadcast: a reloaded or second window must not move the others.
      var p = parseHash();
      if (p) go(p.index, p.step, { instant: true, remote: true });
      else if (slides.length) { var j = nextVisible(-1, 1); go(j >= 0 ? j : 0, 0, { instant: true, remote: true }); }
      if (role === "presenter") send({ type: "hello" });
      return Deck.whenIdle();
    });
    return Deck.ready;
  };

  // Resolves after the current slide has rendered, its images are decoded and two frames passed.
  Deck.whenIdle = function () {
    var layer = current && current.layer;
    var imgs = layer ? Array.prototype.slice.call(layer.querySelectorAll("img")).concat(Array.prototype.slice.call(current.overlay.querySelectorAll("img"))) : [];
    return Promise.all(imgs.map(function (im) { return im.decode ? im.decode().catch(function () {}) : null; })).then(function () {
      return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); });
    });
  };
  // For export scripts: Deck.goto("shorts", 2) → Promise
  Deck.goto = function (id, step) {
    var d = byId[id];
    if (!d) return Promise.reject(new Error("unknown slide " + id));
    go(slides.indexOf(d), step == null ? d.steps : step, { instant: true, remote: true });
    return Deck.whenIdle();
  };

  function setupCursor() {
    var timer = null;
    document.addEventListener("mousemove", function () {
      document.body.classList.remove("cursor-hidden");
      clearTimeout(timer);
      timer = setTimeout(function () { document.body.classList.add("cursor-hidden"); }, 2000);
    });
  }

  root.Deck = Deck;
})(window);
