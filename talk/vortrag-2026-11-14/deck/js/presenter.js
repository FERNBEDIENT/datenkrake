/* Presenter view (presenter.html, opened with key s). Global `Presenter`.
 * Shows the current note in large type, previews of the current and the next state,
 * the timer against the plan per part, the slide list (skipped slides crossed out)
 * and the attendee toggles on key p. Navigation goes to the projector window through
 * the engine's BroadcastChannel; either window can drive. */
(function (root) {
  "use strict";

  var K = root.Kit, F = root.Fmt, A = root.Attendees, N = root.Notes;
  var h = K.h;
  var el = {};

  function mmss(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    var m = Math.floor(s / 60);
    return m + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
  }
  function planMs(min) { return Math.round(min * 60000); }

  function plan() {
    var parts = {}, total = 0;
    Deck.list().forEach(function (s) {
      if (s.skipped) return;
      parts[s.part] = (parts[s.part] || 0) + s.minutes;
      total += s.minutes;
    });
    return { parts: parts, total: total };
  }

  function build() {
    document.body.classList.add("presenter");
    var tabs = K.PARTS.map(function (p) { return { id: p.id, label: p.label }; });
    el.topbar = K.topBar({ tabs: tabs, actions: [] });
    el.topbar.classList.add("p-topbar");
    el.topbar.querySelectorAll(".ha-tab").forEach(function (t) { t.appendChild(h("span", { class: "p-tab-time" })); });
    el.roomBadge = K.badge({ icon: "account-group", label: "Im Raum", content: "", class: "p-room" });
    el.roomBadge.style.cursor = "pointer";
    el.roomBadge.title = "Personen (Taste p)";
    el.roomBadge.addEventListener("click", function () { Deck.setSettings(true); });
    el.blackBadge = K.badge({ icon: "television", label: "Beamer", content: "Schwarzbild", color: "var(--warning-color)", class: "p-black-flag" });
    el.liveBadge = K.badge({ icon: "access-point", label: "Live-API", content: "–" });
    el.topbar.querySelector(".actions").appendChild(h("div", { class: "p-status" }, el.blackBadge, el.liveBadge, el.roomBadge));

    // notes
    el.noteMeta = h("span", { class: "p-meta" });
    el.noteTitle = h("span", { class: "name" });
    el.noteBody = h("div", { class: "card-content" });
    // pencil: edit the note online (js/noteedit.js); hidden when the deck runs locally
    el.noteEdit = h("button", { class: "ha-icon-button p-note-edit", type: "button", title: "Notiz bearbeiten", "aria-label": "Notiz bearbeiten", hidden: "" },
      K.icon("pencil"));
    el.noteEdit.addEventListener("click", function () {
      var cur = Deck.current();
      if (!cur) return;
      root.NoteEdit.open(el.noteBody, cur.id, { onClose: renderNote });
      renderNote();
    });
    el.note = h("div", { class: "ha-card p-note" }, h("div", { class: "card-header p-note-header" }, el.noteTitle, el.noteMeta, el.noteEdit), el.noteBody);

    // previews
    function preview(label) {
      var frame = h("iframe", { tabindex: "-1", title: label });
      var box = h("div", { class: "p-preview" }, frame);
      var head = h("div", { class: "p-card-title" }, h("span", null, label), h("span", { class: "muted" }));
      var card = h("div", { class: "ha-card p-preview-card" }, head, h("div", { class: "card-content" }, box));
      var ro = new ResizeObserver(function () { frame.style.transform = "scale(" + box.clientWidth / 1920 + ")"; });
      ro.observe(box);
      return { card: card, frame: frame, box: box, info: head.lastChild, target: null };
    }
    el.now = preview("Jetzt");
    el.next = preview("Als Nächstes");

    // timer
    el.tTotal = h("div", { class: "p-big" });
    el.tPart = h("div", { class: "ha-entity-row" });
    el.timer = K.card({ class: "p-timer", content: [el.tTotal] });
    el.tRows = h("div", { class: "p-timer-rows" });
    el.timer.querySelector(".card-content").appendChild(el.tRows);
    el.timer.querySelector(".card-content").appendChild(h("div", { class: "muted", style: { color: "var(--secondary-text-color)", marginTop: "8px", fontSize: "var(--ha-font-size-s)" } },
      "Läuft ab dem ersten Weiterschalten. t setzt zurück."));

    // slide list
    el.listBody = h("div", { class: "card-content" });
    el.list = h("div", { class: "ha-card p-list" }, h("div", { class: "p-card-title" }, h("span", null, "Folien"), h("span", { class: "muted p-count" })), el.listBody);

    var body = h("div", { class: "p-body" },
      h("div", { class: "p-col" }, el.note),
      h("div", { class: "p-col" }, el.now.card, el.next.card),
      h("div", { class: "p-col" }, el.timer, el.list));
    document.body.appendChild(h("div", { class: "p-app ha-root" }, el.topbar, body));
  }

  function setPreview(p, target) {
    var key = target ? target.id + "/" + target.step : "";
    if (p.target === key) return;
    p.target = key;
    var def = target && Deck.get(target.id);
    p.info.textContent = target ? (def.title || def.id) + (def.steps ? " · Schritt " + target.step + "/" + def.steps : "") : "Ende";
    if (!target) { p.frame.style.visibility = "hidden"; return; }
    p.frame.style.visibility = "visible";
    var hash = "#" + target.id + (target.step ? "/" + target.step : "");
    try {
      if (p.frame.contentWindow && p.frame.contentWindow.Deck && p.frame.src) {
        p.frame.contentWindow.location.hash = hash;
        return;
      }
    } catch (e) {}
    p.frame.src = "index.html?preview" + hash;
  }

  function renderNote() {
    var cur = Deck.current();
    if (!cur) return;
    var NE = root.NoteEdit;
    var editing = !!(NE && NE.isOpen());
    el.noteEdit.hidden = !Deck.state.notesApi || editing;
    // while the editor is open it keeps the note card, even when the slide changes
    if (editing) {
      var ed = Deck.get(NE.id()) || {};
      el.noteTitle.textContent = ed.title || NE.id();
      el.noteMeta.textContent = "wird bearbeitet";
      return;
    }
    var def = Deck.get(cur.id);
    var e = N.entry(cur.id, Deck.state.notes, Deck.state.data, A.room(Deck.state.data));
    el.noteTitle.textContent = def.title || def.id;
    var bits = [N.speakerName(e && e.sprecher || def.speaker), e && e.typ || def.type, N.minutes(e && e.minuten != null ? e.minuten : def.minutes)];
    if (def.steps) bits.push("Schritt " + cur.step + "/" + def.steps);
    if (Deck.isSkipped(def.id)) bits.push("übersprungen");
    var stamp = NE && NE.stamp(cur.id);
    if (stamp) bits.push(stamp);
    el.noteMeta.textContent = bits.join(" · ");
    var html = N.toHTML(e);
    var err = errors();
    if (err) html = '<p class="p-error">Fehler auf der Folie: ' + err.replace(/</g, "&lt;") + "</p>" + html;
    el.noteBody.innerHTML = html;
  }
  function errors() {
    var cur = Deck.current();
    try {
      var w = el.now.frame.contentWindow;
      if (w && w.Deck && cur && w.Deck.errors[cur.id]) return w.Deck.errors[cur.id];
    } catch (e) {}
    return null;
  }

  function renderList() {
    var cur = Deck.current();
    var list = Deck.list();
    el.listBody.innerHTML = "";
    var lastPart = null, n = 0;
    list.forEach(function (s) {
      if (!s.skipped) n++;
      var row = h("div", { class: ["p-row", s.skipped ? "skipped" : "", cur && cur.id === s.id ? "active" : "", s.part !== lastPart ? "part-start" : ""],
        title: s.skipReason === "requires" ? "Übersprungen, weil nicht da: " + s.requires.filter(function (k) { return !A.has(k); }).map(A.title).join(", ")
          : s.skipReason === "skip" ? "Übersprungen: skip() der Folie (z. B. Daten fehlen oder niemand passt)" : "" },
        h("span", { class: "n" }, s.skipped ? "–" : String(n)),
        h("span", { class: "id" }, s.title || s.id),
        h("span", { class: "who" }, N.speakerName(s.speaker) + (s.steps ? " · " + s.steps + "×" : "")));
      row.addEventListener("click", function () { Deck.go(s.id, 0); });
      el.listBody.appendChild(row);
      if (cur && cur.id === s.id) setTimeout(function () { row.scrollIntoView({ block: "nearest" }); }, 0);
      lastPart = s.part;
    });
    el.list.querySelector(".p-count").textContent = n + " von " + list.length + " aktiv";
  }

  function renderTimer() {
    var cur = Deck.current();
    var el2 = Deck.elapsed();
    var pl = plan();
    var over = el2.total > planMs(pl.total);
    el.tTotal.innerHTML = "";
    el.tTotal.appendChild(h("span", { class: over ? "over" : "" }, mmss(el2.total)));
    el.tTotal.appendChild(h("span", { class: "p-plan" }, " / " + mmss(planMs(pl.total)) + (el2.running ? "" : " · steht")));
    el.tRows.innerHTML = "";
    if (cur) {
      var def = Deck.get(cur.id);
      var pe = el2.parts[cur.part] || 0, pp = planMs(pl.parts[cur.part] || 0);
      var se = el2.slides[cur.id] || 0, sp = planMs(def.minutes);
      el.tRows.appendChild(K.entityRow({ icon: "view-dashboard", name: Deck.PART_TITLES[cur.part] || cur.part, secondary: "Teil", state: mmss(pe) + " / " + mmss(pp), color: pe > pp ? "var(--warning-color)" : null }));
      el.tRows.appendChild(K.entityRow({ icon: "timer-outline", name: def.title || def.id, secondary: "Folie", state: mmss(se) + " / " + mmss(sp), color: se > sp ? "var(--warning-color)" : null }));
    }
    // elapsed / planned only on the active tab (and a mark on parts that ran over), so all
    // nine tabs fit on a 1280 px laptop screen; the timer card has the numbers
    el.topbar.querySelectorAll(".ha-tab").forEach(function (t) {
      var id = t.dataset.id;
      var e = el2.parts[id] || 0, p = planMs(pl.parts[id] || 0);
      var active = cur && cur.part === id;
      t.querySelector(".p-tab-time").textContent = active && p ? (e ? mmss(e) + "/" : "") + mmss(p) : "";
      t.classList.toggle("over", p > 0 && e > p);
    });
  }

  function renderRoom() {
    el.roomBadge.setContent(A.count() + " von " + A.total());
  }
  // Last request of the projector's live slides: "ok 20:15" or "Snapshot" when it failed
  function renderLive(l) {
    el.liveBadge.setContent(!l ? "–" : l.ok ? "ok " + F.time(l.at).replace(/ Uhr$/, "") : "Snapshot");
  }

  function refresh() {
    var cur = Deck.current();
    if (!cur) return;
    el.topbar.setActive(cur.part);
    setPreview(el.now, { id: cur.id, step: cur.step });
    setPreview(el.next, Deck.peekNext());
    renderNote();
    renderList();
    renderTimer();
    renderRoom();
  }

  root.Presenter = {
    start: function () {
      build();
      Deck.on("change", refresh);
      Deck.on("room", refresh);
      Deck.on("timer", renderTimer);
      Deck.on("black", function (on) { document.body.classList.toggle("is-black", !!on); });
      Deck.on("live", renderLive);
      Deck.start({ stage: false, slidesFrom: "index.html" }).then(function () {
        refresh();
        setInterval(renderTimer, 1000);
        // pick up render errors of the current slide once the preview has drawn it
        el.now.frame.addEventListener("load", function () { setTimeout(renderNote, 800); });
      });
    },
  };
})(window);
