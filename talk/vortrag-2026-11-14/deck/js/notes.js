/* Speaker notes: template resolution and rendering. Global `Notes`.
 * Used by the presenter view in the browser and by scripts/build_notes.mjs in Node
 * (needs Fmt loaded first; in Node both files run in one vm context).
 *
 * Templates: {{path|formatter}}
 *   shorts.values.shorts_2026|num   → facts.shorts.values.shorts_2026 (facts. is implied)
 *   facts.shorts.n                  → the same with the prefix written out
 *   meta.snapshot_label             → deck-data meta
 *   channels.simon42.subs|short     → per-channel values; channels.<key>.title falls back to the channel list
 *   room.count · room.total · room.share.views|pct · room.sum.views|short · room.names
 *                                   → computed from the attendee toggles
 * Without a formatter numbers use Fmt.short (rounded, NAKO 2.1), strings stay as they are.
 * A path that does not resolve renders as [?path] so it is visible in the presenter view. */
(function (root) {
  "use strict";

  function Fmt() { return root.Fmt; }

  // "herzen.rows[ch=flotomation].rate" → ["herzen", "rows", { k: "ch", v: "flotomation" }, "rate"]
  // A [field=value] step picks the first array element whose field equals the value, so a
  // note keeps the right number when the row order changes after a data refresh. [0] and .0
  // still pick by position.
  function tokens(path) {
    var out = [];
    String(path).trim().replace(/\[\s*(\d+)\s*\]|\[\s*([^\]=]+?)\s*=\s*([^\]]*?)\s*\]|([^.\[\]]+)/g, function (m, idx, fk, fv, key) {
      if (idx != null) out.push(idx);
      else if (fk != null) out.push({ k: fk, v: fv.replace(/^["']|["']$/g, "") });
      else out.push(key.trim());
      return m;
    });
    return out;
  }
  function matches(el, f) {
    if (el == null || typeof el !== "object") return false;
    var have = el[f.k];
    if (have == null) return false;
    if (String(have) === f.v) return true;
    return f.v !== "" && isFinite(f.v) && Number(have) === Number(f.v);
  }
  function walk(obj, parts) {
    var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null) return undefined;
      var p = parts[i];
      if (typeof p === "object") {
        var list = Array.isArray(cur) ? cur : Object.keys(cur).map(function (k) { return cur[k]; });
        cur = list.find(function (el) { return matches(el, p); });
      } else if (Array.isArray(cur) && /^\d+$/.test(p)) cur = cur[Number(p)];
      else cur = cur[p];
    }
    return cur;
  }

  // Notes.resolvePath("shorts.values.shorts_2026", data, room) → value | undefined
  function resolvePath(path, data, room) {
    data = data || {};
    var parts = tokens(path);
    var head = parts[0];
    if (head === "meta") return walk(data.meta || {}, parts.slice(1));
    if (head === "channels") {
      var v = walk(data.channels || {}, parts.slice(1));
      if (v === undefined && parts[2] === "title" && room && room.title) return room.title(parts[1]);
      return v;
    }
    if (head === "room") {
      if (!room) return undefined;
      var what = parts[1];
      if (what === "count") return room.count();
      if (what === "total") return room.total();
      if (what === "names") return room.keys().map(function (k) { return room.title(k); }).join(", ");
      if (what === "share") return room.share(parts[2]);
      if (what === "sum") return room.sum(parts[2]);
      if (what === "has") return room.has(parts[2]);
      return undefined;
    }
    if (head === "facts") parts = parts.slice(1);
    return walk(data.facts || {}, parts);
  }

  // Formatters only the notes need: whole percent for spoken text ("rund 10 Prozent").
  var NOTE_FORMATTERS = {
    share0: function (v) { return Fmt().pct(v * 100, { digits: 0 }); },  // 0.097 → "10 %"
    share1: function (v) { return Fmt().pct(v * 100, { digits: 1 }); },  // 0.097 → "9,7 %"
    nodec: function (v) { return Fmt().pct(v, { digits: 0 }); },         // 9.7 → "10 %" (= pct0)
    int: function (v) { return Fmt().num(Math.round(v)); },              // 12.6 → "13"
  };
  function format(value, formatter) {
    var F = Fmt();
    if (formatter) {
      var f = NOTE_FORMATTERS[formatter] || F.formatters[formatter];
      if (!f) return "[?|" + formatter + "]";
      return f(value);
    }
    if (typeof value === "number") return F.short(value);
    if (typeof value === "boolean") return value ? "ja" : "nein";
    return String(value);
  }

  // Notes.render("… {{shorts.n|num}} …", data, room, missing[]) → string
  function render(template, data, room, missing) {
    if (template == null) return "";
    return String(template).replace(/\{\{\s*([^}|]+?)\s*(?:\|\s*([\w]+)\s*)?\}\}/g, function (_, path, formatter) {
      var v = resolvePath(path, data, room);
      if (v === undefined || v === null || (typeof v === "number" && !isFinite(v))) {
        if (missing) missing.push(path);
        return "[?" + path + "]";
      }
      return format(v, formatter);
    });
  }

  function keysOf(cond) {
    if (!cond) return [];
    return Array.isArray(cond) ? cond : [cond];
  }

  // Notes.entry(id, notes, data, room) → resolved entry, or null when there is no note.
  // Paragraph: { text, cond: [keys] | null, present: bool, sonst: text | null }
  function entry(id, notes, data, room) {
    var n = notes && notes[id];
    if (!n) return null;
    var missing = [];
    var r = function (t) { return render(t, data, room, missing); };
    var paras = (n.absaetze || []).map(function (a) {
      if (typeof a === "string") return { text: r(a), cond: null, present: true, sonst: null };
      var keys = keysOf(a.nurWennDa);
      var present = !room || keys.every(function (k) { return room.has(k); });
      return { text: r(a.text || ""), cond: keys.length ? keys : null, present: present, sonst: a.sonst ? r(a.sonst) : null,
        names: keys.map(function (k) { return room && room.title ? room.title(k) : k; }) };
    });
    var list = function (x) { return x == null ? [] : (Array.isArray(x) ? x : [x]).map(r); };
    return {
      id: id,
      sprecher: n.sprecher || null,
      typ: n.typ || null,
      minuten: n.minuten != null ? n.minuten : null,
      absaetze: paras,
      regie: list(n.regie),
      uebergabe: n.uebergabe ? r(n.uebergabe) : null,
      methode: n.methode ? r(n.methode) : null,
      missing: missing,
    };
  }

  var SPEAKER = { jan: "Jan", linus: "Linus", beide: "Linus & Jan" };
  // 0.75 → "0,75 Min.", 1 → "1 Min."
  function minutes(m) {
    return String(Math.round(m * 100) / 100).replace(".", ",") + " Min.";
  }
  function speakerName(s) { return SPEAKER[s] || s || "–"; }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  // [Regieanweisung] and [?pfad] get their own style
  function inline(s) {
    return esc(s)
      .replace(/\[\?([^\]]+)\]/g, '<span class="note-missing">[?$1]</span>')
      .replace(/\[([^\]?][^\]]*)\]/g, '<span class="note-cue">[$1]</span>');
  }

  // HTML for the presenter view.
  function toHTML(e) {
    if (!e) return '<p class="note-empty">Keine Notiz für diese Folie.</p>';
    var out = [];
    e.regie.forEach(function (t) { out.push('<p class="note-regie">' + inline(t) + "</p>"); });
    e.absaetze.forEach(function (p) {
      if (!p.cond) { out.push("<p>" + inline(p.text) + "</p>"); return; }
      var who = p.names.join(", ");
      if (p.present) {
        out.push('<p class="note-cond"><span class="note-tag">nur wenn ' + esc(who) + " da</span> " + inline(p.text) + "</p>");
      } else {
        out.push('<p class="note-cond absent"><span class="note-tag">[nur wenn da]</span> <s>' + inline(p.text) + "</s></p>");
        if (p.sonst) out.push('<p class="note-sonst">' + inline(p.sonst) + "</p>");
      }
    });
    if (e.uebergabe) out.push('<p class="note-uebergabe">' + inline(e.uebergabe) + "</p>");
    if (e.methode) out.push('<p class="note-methode"><span class="note-tag">Methode</span> ' + inline(e.methode) + "</p>");
    return out.join("\n");
  }

  // Markdown for the printed notes. Conditional paragraphs show both variants, since
  // attendance may still change after printing.
  function toMarkdown(e, meta) {
    meta = meta || {};
    var out = [];
    var head = (meta.number ? meta.number + ". " : "") + (meta.title || e.id);
    var facts = [speakerName(e.sprecher || meta.speaker), e.typ || meta.type, e.minuten != null ? minutes(e.minuten) : null]
      .filter(Boolean).join(" · ");
    out.push("### " + head);
    out.push("");
    out.push("*" + facts + (meta.skippedHint ? " · " + meta.skippedHint : "") + "*");
    out.push("");
    e.regie.forEach(function (t) { out.push("_" + t + "_"); out.push(""); });
    e.absaetze.forEach(function (p) {
      if (!p.cond) { out.push(p.text); out.push(""); return; }
      out.push("**[nur wenn " + p.names.join(", ") + " da]** " + p.text);
      out.push("");
      if (p.sonst) { out.push("**Sonst:** " + p.sonst); out.push(""); }
    });
    if (e.uebergabe) { out.push("**" + e.uebergabe + "**"); out.push(""); }
    if (e.methode) { out.push("*Methode:* " + e.methode); out.push(""); }
    return out.join("\n");
  }

  // ---------- edits saved online (deploy/notes, js/noteedit.js) ----------
  // An edit replaces a slide's regie and absaetze. It records `base`, the fingerprint of the
  // file's version it started from, so a later file (with the edit pulled in, or changed in the
  // repo) is never overwritten by an old edit.
  function canon(v) {
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    if (v && typeof v === "object") {
      return "{" + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; })
        .map(function (k) { return JSON.stringify(k) + ":" + canon(v[k]); }).join(",") + "}";
    }
    return JSON.stringify(v === undefined ? null : v);
  }
  function editable(n) { return { regie: (n && n.regie) || [], absaetze: (n && n.absaetze) || [] }; }
  // FNV-1a over the canonical text of regie and absaetze, 8 hex digits
  function fingerprint(n) {
    var s = canon(editable(n)), x = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; }
    return ("0000000" + x.toString(16)).slice(-8);
  }
  // "offen": the file is still the version the edit started from, so the edit applies;
  // "drin": the file already says the same; "alt": the file changed since, the file wins.
  function editState(fileEntry, ed) {
    if (canon(editable(fileEntry)) === canon(editable(ed))) return "drin";
    return fingerprint(fileEntry) === ed.base ? "offen" : "alt";
  }
  // The notes the deck shows: the file, with every open edit applied.
  function applyEdits(notes, edits) {
    var out = Object.assign({}, notes || {});
    Object.keys(edits || {}).forEach(function (id) {
      var ed = edits[id];
      if (!ed || editState(out[id], ed) !== "offen") return;
      out[id] = Object.assign({}, out[id] || {}, { regie: ed.regie || [], absaetze: ed.absaetze || [] });
    });
    return out;
  }

  var Notes = {
    resolvePath: resolvePath, tokens: tokens, render: render, entry: entry, toHTML: toHTML, toMarkdown: toMarkdown,
    speakerName: speakerName, format: format, minutes: minutes,
    canon: canon, fingerprint: fingerprint, editState: editState, applyEdits: applyEdits,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = Notes;
  root.Notes = Notes;
})(typeof window !== "undefined" ? window : globalThis);
