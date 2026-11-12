/* Phone mode for the deck. Global `DeckMobile`.
 *
 * On a touch phone (coarse pointer, no hover, short side under 900 px) index.html becomes previewable:
 *   portrait   the slide at full width on top; below it an HA-style panel with ‹ / ›,
 *              "Folie N von M", speaker and minutes, the speaker note (fold open), the slide
 *              list and the attendee screen
 *   landscape  the slide letterboxed as on the projector; a menu button opens the same panel
 *   touch      swipe left/right = next/previous step; tap the right two thirds of the slide =
 *              next, the left third = previous. Pinch-zoom stays with the browser.
 * index.html?mobil forces the mode, index.html?stage switches it off. Never in ?preview,
 * ?print or presenter.html (those don't load this file or run in another mode). */
(function (root) {
  "use strict";

  var K = root.Kit, N = root.Notes, A = root.Attendees;
  var params = new URLSearchParams(root.location.search);
  var NOTES_KEY = "datenkrake-vortrag.mobil-notizen";
  var M = { active: false };
  var dom = {};

  function wanted() {
    if (!root.Deck || root.Deck.MODE !== "stage") return false;
    if (params.has("stage")) return false;
    if (params.has("mobil")) return true;
    // Primary pointer is a finger and nothing hovers: phones and tablets, not a touchscreen
    // laptop driven by a mouse or touchpad.
    var mq = function (q) { return !!(root.matchMedia && root.matchMedia(q).matches); };
    return mq("(pointer: coarse)") && mq("(hover: none)") && Math.min(root.innerWidth, root.innerHeight) < 900;
  }
  function portrait() { return root.innerHeight >= root.innerWidth; }
  function stageHeight() { return Math.round(root.innerWidth * 9 / 16); }

  function readOpen() {
    try { return localStorage.getItem(NOTES_KEY) !== "0"; } catch (e) { return true; }
  }
  function writeOpen(on) {
    try { localStorage.setItem(NOTES_KEY, on ? "1" : "0"); } catch (e) {}
  }

  // ---------- layout ----------
  // The engine asks for the stage box in fit(); portrait puts the slide at the top.
  function layout() {
    if (!M.active || !portrait()) return null;
    return { width: root.innerWidth, height: stageHeight(), top: 0 };
  }

  function apply() {
    var b = document.body;
    if (!b) return;
    M.active = wanted();
    b.classList.toggle("deck-mobile", M.active);
    b.classList.toggle("deck-mobile-portrait", M.active && portrait());
    b.classList.toggle("deck-mobile-landscape", M.active && !portrait());
    b.style.setProperty("--m-stage-h", stageHeight() + "px");
    if (!M.active) closePanel();
    if (root.Deck && root.Deck.fit) root.Deck.fit();
    render();
  }

  // ---------- panel ----------
  function build() {
    if (dom.panel) return;
    var h = K.h;
    dom.count = h("div", { class: "m-count" });
    dom.part = h("div", { class: "m-part" });
    dom.prev = K.button({ icon: "chevron-left", variant: "neutral", onClick: function () { root.Deck.prev(); } });
    dom.next = K.button({ icon: "chevron-right", variant: "neutral", onClick: function () { root.Deck.next(); } });
    dom.prev.classList.add("m-step");
    dom.next.classList.add("m-step");
    dom.prev.setAttribute("aria-label", "Zurück");
    dom.next.setAttribute("aria-label", "Weiter");
    dom.meta = h("div", { class: "m-meta" });
    dom.noteBody = h("div", { class: "m-note-body" });
    // edit the note online (js/noteedit.js); hidden when the deck runs locally
    dom.noteEdit = K.button({ label: "Notiz bearbeiten", icon: "pencil", variant: "neutral", onClick: function () {
      var cur = root.Deck.current();
      if (!cur || !root.NoteEdit) return;
      root.NoteEdit.open(dom.noteBody, cur.id, { onClose: render });
      render();
    } });
    dom.noteFoot = h("div", { class: "m-note-foot" }, dom.noteEdit);
    dom.notes = h("details", { class: "ha-card m-notes" },
      h("summary", null, K.icon("text-box-outline"), h("span", null, "Notizen"), K.icon("chevron-down", { class: "m-chevron" })),
      dom.noteBody, dom.noteFoot);
    if (readOpen()) dom.notes.setAttribute("open", "");
    dom.notes.addEventListener("toggle", function () { writeOpen(dom.notes.open); });
    var list = K.button({ label: "Folienliste", icon: "format-list-bulleted", variant: "neutral", onClick: openList });
    var people = K.button({ label: "Wer ist da?", icon: "account-group", variant: "neutral", onClick: function () {
      closePanel();
      root.Deck.toggleSettings();
    } });
    dom.panel = h("div", { class: "m-panel ha-root", "aria-label": "Steuerung" },
      h("div", { class: "m-nav" }, dom.prev, h("div", { class: "m-pos" }, dom.count, dom.part), dom.next),
      dom.meta,
      dom.notes,
      h("div", { class: "m-actions" }, list, people));
    dom.fab = h("button", { class: "m-fab", type: "button", "aria-label": "Menü" }, K.icon("dots-vertical"));
    dom.fab.addEventListener("click", function () { togglePanel(); });
    dom.scrim = h("div", { class: "m-scrim" });
    dom.scrim.addEventListener("click", closePanel);
    document.body.appendChild(dom.scrim);
    document.body.appendChild(dom.panel);
    document.body.appendChild(dom.fab);
  }

  function visibleList() {
    return root.Deck.list().filter(function (s) { return !s.skipped; });
  }

  function render() {
    if (!M.active || !dom.panel || !root.Deck) return;
    var D = root.Deck, cur = D.current();
    if (!cur) return;
    var def = D.get(cur.id);
    var vis = visibleList();
    var pos = vis.findIndex(function (s) { return s.id === cur.id; });
    dom.count.textContent = "Folie " + (pos + 1) + " von " + vis.length;
    dom.part.textContent = (D.PART_TITLES && D.PART_TITLES[def.part]) || def.part;
    var e = N.entry(cur.id, D.state.notes, D.state.data, A.room(D.state.data));
    var bits = [N.speakerName(e && e.sprecher || def.speaker), e && e.typ || def.type,
      N.minutes(e && e.minuten != null ? e.minuten : def.minutes)];
    if (def.steps) bits.push("Schritt " + cur.step + " von " + def.steps);
    var NE = root.NoteEdit;
    var stamp = NE && NE.stamp(cur.id);
    if (stamp) bits.push(stamp);
    dom.meta.textContent = bits.join(" · ");
    var editing = !!(NE && NE.isOpen());
    dom.noteFoot.hidden = !root.Deck.state.notesApi || editing;
    // while the editor is open it keeps the note area, even when the slide changes
    if (!editing) dom.noteBody.innerHTML = N.toHTML(e);
    var peek = D.peekNext();
    dom.next.disabled = !peek;
    dom.prev.disabled = pos <= 0 && cur.step === 0;
    if (dom.sheet) renderList();
  }

  function togglePanel() { document.body.classList.toggle("m-open"); }
  function closePanel() { if (document.body) document.body.classList.remove("m-open"); }

  // ---------- slide list ----------
  function openList() {
    closePanel();
    if (dom.sheet) return;
    var h = K.h;
    dom.listBody = h("div", { class: "m-list" });
    var close = h("button", { class: "ha-icon-button", type: "button", "aria-label": "Schließen" }, K.icon("close"));
    close.addEventListener("click", closeList);
    dom.sheet = h("div", { class: "m-sheet ha-root" },
      h("div", { class: "m-sheet-head" }, close, h("div", { class: "m-sheet-title" }, "Folien")),
      dom.listBody);
    document.body.appendChild(dom.sheet);
    renderList();
  }
  function closeList() {
    if (!dom.sheet) return;
    dom.sheet.remove();
    dom.sheet = null;
  }
  function renderList() {
    var D = root.Deck, cur = D.current();
    var h = K.h;
    dom.listBody.innerHTML = "";
    var lastPart = null, n = 0, active = null;
    D.list().forEach(function (s) {
      if (s.part !== lastPart) {
        dom.listBody.appendChild(h("div", { class: "m-list-part" }, (D.PART_TITLES && D.PART_TITLES[s.part]) || s.part));
        lastPart = s.part;
      }
      if (!s.skipped) n++;
      var row = h("button", { type: "button", class: ["m-row", s.skipped ? "skipped" : "", cur && cur.id === s.id ? "active" : ""] },
        h("span", { class: "n" }, s.skipped ? "–" : String(n)),
        h("span", { class: "id" }, s.title || s.id),
        h("span", { class: "who" }, s.skipped ? "übersprungen" : N.speakerName(s.speaker)));
      if (!s.skipped) row.addEventListener("click", function () { closeList(); D.go(s.id, 0); });
      else row.disabled = true;
      if (cur && cur.id === s.id) active = row;
      dom.listBody.appendChild(row);
    });
    if (active) setTimeout(function () { active.scrollIntoView({ block: "center" }); }, 0);
  }

  // ---------- touch ----------
  var touch = null;
  function ignored(t) {
    return !!(t.closest && t.closest(".m-panel, .m-fab, .m-sheet, .m-scrim, .deck-settings-shell, button, a, input, textarea, summary, label"));
  }
  function onStart(ev) {
    if (!M.active || ev.touches.length !== 1 || ignored(ev.target)) { touch = null; return; }
    var p = ev.touches[0];
    touch = { x: p.clientX, y: p.clientY, t: Date.now() };
  }
  function onMove(ev) {
    if (touch && ev.touches.length > 1) touch = null; // pinch: leave it to the browser
  }
  function onEnd(ev) {
    if (!touch || !M.active) return;
    var p = ev.changedTouches[0];
    var dx = p.clientX - touch.x, dy = p.clientY - touch.y, dt = Date.now() - touch.t;
    var start = touch;
    touch = null;
    if (document.body.classList.contains("m-open") || dom.sheet || root.Deck.state.settings) return;
    if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy) && dt < 800) {
      if (dx < 0) root.Deck.next(); else root.Deck.prev();
      return;
    }
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 450) {
      var stage = document.getElementById("deck-stage");
      var r = stage ? stage.getBoundingClientRect() : { left: 0, top: 0, width: root.innerWidth, height: root.innerHeight };
      if (start.y < r.top || start.y > r.top + r.height) return;
      if (start.x < r.left + r.width / 3) root.Deck.prev(); else root.Deck.next();
    }
  }

  // ---------- start ----------
  function init() {
    apply();
    if (!root.Deck || root.Deck.MODE !== "stage") return;
    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: true });
    document.addEventListener("touchend", onEnd, { passive: true });
    root.addEventListener("resize", apply);
    root.addEventListener("orientationchange", function () { setTimeout(apply, 150); });
    root.addEventListener("keydown", function (ev) { if (ev.key === "Escape") { closeList(); closePanel(); } });
    (root.Deck.ready || Promise.resolve()).then(function () {
      build();
      apply();
      root.Deck.on("change", render);
      root.Deck.on("room", render);
    });
  }
  // Set the layout hook now: Deck.start() may build the stage before the DOM is ready.
  if (root.Deck && root.Deck.MODE === "stage") root.Deck.layout = layout;
  // Deck.start() sets Deck.ready; this file loads before it, so wait for the DOM.
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  M.apply = apply;
  M.render = render;
  root.DeckMobile = M;
})(window);
