/* Editing a speaker note in the browser. Global `NoteEdit`.
 *
 * The presenter view (pencil in the note header) and the phone panel ("Notiz bearbeiten") open
 * the editor in place of the note. It edits the template text, so {{…}} placeholders stay as
 * they are, and saves through Deck.saveNote to the service in deploy/notes. Only works online,
 * where Deck.state.notesApi is true. One editor at a time.
 *
 *   NoteEdit.open(host, id, { onClose })   replaces host's content with the editor
 *   NoteEdit.isOpen() · NoteEdit.id() · NoteEdit.close(force) */
(function (root) {
  "use strict";

  var K = root.Kit, N = root.Notes, A = root.Attendees, F = root.Fmt;
  var h = K.h;
  var cur = null; // { id, dirty, rev, onClose }

  function autosize(ta) {
    ta.style.height = "auto";
    ta.style.height = ta.scrollHeight + 2 + "px";
  }
  function field(value, label) {
    var ta = h("textarea", { class: "ne-text", rows: 2, spellcheck: "true", lang: "de" });
    ta.value = value || "";
    ta.addEventListener("input", function () { autosize(ta); if (cur) cur.dirty = true; });
    root.setTimeout(function () { autosize(ta); }, 0);
    return { el: h("label", { class: "ne-field" }, h("span", { class: "ne-label" }, label), ta), ta: ta };
  }
  function names(keys) { return [].concat(keys || []).map(function (k) { return A.title(k); }).join(", "); }
  function who(ed) { return ed && ed.by ? String(ed.by).split("@")[0] : "jemand"; }
  function when(ed) { return ed && ed.at ? F.dayMonth(ed.at) + ", " + F.time(ed.at) : ""; }
  // paragraphs stay one line each, like in notizen.json
  function oneLine(s) { return String(s || "").replace(/\s*\n\s*/g, " ").trim(); }

  // The edit to build on: an open one (saved online, still newer than the file), else the file.
  function basis(id) {
    var st = root.Deck.state, file = st.noteFile[id], ed = st.noteEdits[id];
    var open = !!ed && N.editState(file, ed) === "offen";
    return { base: open ? ed.base : N.fingerprint(file), rev: ed ? ed.rev : 0, edit: open ? ed : null };
  }

  function open(host, id, opts) {
    if (cur && !close(false)) return;
    opts = opts || {};
    var D = root.Deck;
    var note = D.state.notes[id] || {};
    var def = D.get(id) || {};
    var start = basis(id);
    var paras = [];

    var regie = field((note.regie || []).join("\n"), "Regie, eine Anweisung je Zeile");
    var list = h("div", { class: "ne-paras" });
    function addPara(a) {
      var n = paras.length + 1;
      if (a == null || typeof a === "string") {
        var f = field(a || "", "Absatz " + n);
        paras.push({ cond: null, text: f.ta });
        list.appendChild(f.el);
        return f.ta;
      }
      var t = field(a.text || "", "Absatz " + n + " · nur wenn " + names(a.nurWennDa) + " da");
      var s = field(a.sonst || "", "Sonst");
      paras.push({ cond: a.nurWennDa, text: t.ta, sonst: s.ta });
      list.appendChild(h("div", { class: "ne-cond" }, t.el, s.el));
      return t.ta;
    }
    (note.absaetze || []).forEach(addPara);

    var status = h("div", { class: "ne-status" }, start.edit ? "Zuletzt online geändert: " + when(start.edit) + ", " + who(start.edit) : "");
    var saveBtn = K.button({ label: "Speichern", onClick: function () { save(); } });
    var form = h("div", { class: "ne-form" },
      h("div", { class: "ne-title" }, "Notiz: " + (def.title || id)),
      h("p", { class: "ne-hint" }, "{{…}} sind Zahlen aus den Daten und bleiben so stehen. [Eckige Klammern] sind Regie. Ein leerer Absatz wird gelöscht."),
      regie.el,
      list,
      h("div", { class: "ne-actions" },
        K.button({ label: "Absatz anfügen", icon: "plus", variant: "neutral", onClick: function () { cur.dirty = true; addPara("").focus(); } }),
        h("span", { class: "ne-spacer" }),
        K.button({ label: "Abbrechen", variant: "neutral", onClick: function () { close(false); } }),
        saveBtn),
      status);
    host.innerHTML = "";
    host.appendChild(form);
    cur = { id: id, dirty: false, rev: start.rev, onClose: opts.onClose };

    function collect() {
      var abs = [];
      paras.forEach(function (p) {
        var t = oneLine(p.text.value);
        if (!t) return;
        if (!p.cond) { abs.push(t); return; }
        var o = { nurWennDa: p.cond, text: t };
        var s = oneLine(p.sonst.value);
        if (s) o.sonst = s;
        abs.push(o);
      });
      var reg = regie.ta.value.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
      return { regie: reg, absaetze: abs };
    }
    function say(text, cls, buttons) {
      status.className = "ne-status" + (cls ? " " + cls : "");
      status.innerHTML = "";
      status.appendChild(document.createTextNode(text));
      (buttons || []).forEach(function (b) { status.appendChild(b); });
    }
    function save() {
      if (!cur || cur.id !== id) return;
      var body = collect();
      if (N.canon(body) === N.canon({ regie: note.regie || [], absaetze: note.absaetze || [] })) { close(true); return; }
      // build on what the deck shows right now (the file may have been deployed meanwhile)
      body.base = basis(id).base;
      body.rev = cur.rev;
      saveBtn.disabled = true;
      say("Speichert …");
      D.saveNote(id, body).then(function (r) {
        if (!cur || cur.id !== id) return;
        saveBtn.disabled = false;
        if (r.ok) { close(true); return; }
        if (r.status === 409 && r.current) {
          say("Inzwischen hat " + who(r.current) + " diese Notiz geändert (" + when(r.current) + "). ", "error", [
            K.button({ label: "Diese Fassung laden", variant: "neutral", onClick: function () {
              cur.dirty = false;
              D.refreshNotes().then(function () { close(true); open(host, id, opts); });
            } }),
            K.button({ label: "Meine trotzdem speichern", variant: "neutral", onClick: function () { cur.rev = r.current.rev; save(); } }),
          ]);
          return;
        }
        if (r.status === 401 || r.status === 403) {
          say("Nicht mehr angemeldet. In einem neuen Tab auf der Seite anmelden, dann hier noch mal speichern.", "error");
          return;
        }
        say("Speichern ging nicht" + (r.error ? ": " + r.error : r.status ? " (HTTP " + r.status + ")" : "") + ". Der Text bleibt hier stehen.", "error");
      });
    }
  }

  // Closes the editor; asks first when there are unsaved changes. Returns false if the user keeps it open.
  function close(force) {
    if (!cur) return true;
    if (!force && cur.dirty && !root.confirm("Änderungen an dieser Notiz verwerfen?")) return false;
    var c = cur;
    cur = null;
    if (c.onClose) c.onClose();
    return true;
  }

  root.addEventListener("beforeunload", function (e) {
    if (cur && cur.dirty) { e.preventDefault(); e.returnValue = ""; }
  });

  root.NoteEdit = {
    open: open,
    close: close,
    isOpen: function () { return !!cur; },
    id: function () { return cur ? cur.id : null; },
    // "online geändert" for the note meta line, when an open edit differs from the file
    stamp: function (id) {
      var b = basis(id);
      return b.edit ? "online geändert " + when(b.edit) + ", " + who(b.edit) : "";
    },
  };
})(window);
