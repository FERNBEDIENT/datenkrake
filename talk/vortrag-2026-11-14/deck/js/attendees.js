/* Who is in the room. Global `Attendees`.
 * Defaults come from data/anwesend.json; the settings screen (key p) overrides `present`
 * per channel in localStorage ("datenkrake-vortrag.anwesend"). Both windows (projector
 * and presenter) see the change through the storage event. FERNBEDIENT is us: always
 * present, never counted. */
(function (root) {
  "use strict";

  var STORAGE_KEY = "datenkrake-vortrag.anwesend";
  var SELF = "fernbedient";

  // The 39 kiosk channels (CONTRACT.md). deck-data.json channels override the titles.
  var CHANNELS = [
    ["aber_einfach", "Aber Einfach", "UC5skEvfXKjNRnxtd5M5Yv9Q"],
    ["achnina", "achNina", "UCz2tJ0QDNx8uA189xvMyMfA"],
    ["alex_kly", "Alex Kly", "UCvgSyOl0NdnpBEYF7fX7Y_A"],
    ["alles_automatisch", "Alles Automatisch", "UCOyx07uWVpEgQClNRz2x-gA"],
    ["carstens_world", "Carsten’s world", "UC66phreQvczj6k74rwLCqLQ"],
    ["ctech_media", "CTech&Media", "UCoOZ8x60iJYz8aqpKZJ5Mkw"],
    ["fernbedient", "FERNBEDIENT", "UCXHn09U_ix_Lk4URSoAiDig"],
    ["flotomation", "Flotomation", "UCO7l1F-8kyiveCXyqlj96CA"],
    ["haus_automation", "haus:automation", "UCRDCsZvUg75Bibp9qYbHivw"],
    ["jan_poertner", "Jan Pörtner", "UCmFmdM1ZMo0xJW-A4vMrcfw"],
    ["kleines_zuhause", "Kleines Zuhause", "UCl-yo1WhrZcGeCJF90jlUvg"],
    ["marc_testet", "Marc testet…", "UCJJ0fiqPkZ3obx-JWU13YJQ"],
    ["meine_smarte_welt", "Meine smarte Welt", "UCPpzG1lA071gQegxfKoKiqQ"],
    ["niels_maseberg", "Niels Maseberg", "UCUCb8xPz36YBQrwlixHrZfw"],
    ["powerhausai", "PowerHausAI", "UC78B-KYk8lu9wCpJrMfY6aA"],
    ["richard_polzer", "Richard Polzer", "UCQFKC_zmRnhR3DcGL4JtWuQ"],
    ["simon42", "simon42", "UCiU--5PKQOMdfMTG7dTKc7g"],
    ["smart_dome", "Smart Dome", "UC8RvGxjoMXrUj5g6TTkJMEw"],
    ["smart_home_more", "smart home & more", "UCkwdS6Kc2yibIyjM04A0bFQ"],
    ["smart_home_nerd", "Smart Home Nerd", "UCiIVot3G9fFiKBTQB9THP7w"],
    ["smart_live", "Smart-Live", "UC9rJWdu8-jyyxo73DPevpKg"],
    ["smarterkram", "smarterkram", "UCM7eEwh4LABV-lnG2yRdVFA"],
    ["smarthome_yourself", "SmartHome yourself", "UCd-TcFifNC20TrnEiESNumw"],
    ["smarthomeassistent", "SmarthomeAssistent", "UCaI0fhScgG93rrjX0J5hr9w"],
    ["smarthomefox", "SmartHomeFox", "UCKubwNhhZgd7tn9K8VdwxkQ"],
    ["smarthuette", "SmartHütte", "UCkiS_mf8Y6YkkVThPIn8uDQ"],
    ["smartrev", "smartrev", "UCNvXHh8fiVdYo4NkbHph-9w"],
    ["smartzeug", "Smartzeug", "UC9GhECy9pXpEnzedm_w07wA"],
    ["smattex", "smattex", "UCDkSQpc1PUXPY0ipXTDUKjA"],
    ["spiel_und_zeug", "Spiel und Zeug", "UCM1jNA8DM90LE4ywxBe8RmA"],
    ["stecker_checker", "Stecker Checker", "UC0zj_ofOhrOkkXgLCRpOiBw"],
    ["steuer_dein_leben", "Steuer dein Leben", "UC6tOdC66bmw1PTYZ9Mxup0g"],
    ["t_flow", "T-Flow Smart Home", "UCVYMlBWR5WRXQBRwWeFLn0A"],
    ["tech_sweety", "Tech_Sweety", "UCbyW8m3hBRICIf4Oi4ZXN1g"],
    ["tech_things", "Tech:Things", "UC-y96Krw0FjF9nJpF4Nbh9g"],
    ["technik_inside", "technik inside", "UC0rgZGosPuTxo2sWM-8KLOg"],
    ["techpool", "Techpool", "UCGhqHo8Qfv1WSqFvK2eLugA"],
    ["tristan", "Tristans Smartes Heim", "UCe06G4hqXjUlYhB-rDmns4g"],
    ["verdrahtet", "verdrahtet", "UCYh0OOdITnYFgkO_vjuvupA"],
  ].map(function (c) { return { key: c[0], title: c[1], id: c[2] }; });

  var defaults = {};   // key → { present, unsure, person }
  var overrides = {};  // key → bool
  var stand = null;
  var deckChannels = {};
  var listeners = [];

  function readOverrides() {
    try {
      var o = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return o && typeof o === "object" ? o : {};
    } catch (e) {
      return {};
    }
  }
  function writeOverrides() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides)); } catch (e) { /* private mode: keep in memory */ }
  }
  function notify() {
    listeners.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
  }

  var A = { STORAGE_KEY: STORAGE_KEY, SELF: SELF, CHANNELS: CHANNELS };

  // Attendees.init(anwesendJson, deckDataChannels)
  A.init = function (file, channels) {
    file = file || {};
    stand = file.stand || null;
    deckChannels = channels || {};
    defaults = {};
    var fc = file.channels || {};
    CHANNELS.forEach(function (c) {
      var d = fc[c.key] || {};
      defaults[c.key] = { present: c.key === SELF ? true : !!d.present, unsure: !!d.unsure, person: d.person || null };
    });
    overrides = readOverrides();
    return A;
  };

  A.title = function (key) {
    var dc = deckChannels[key];
    if (dc && dc.title) return dc.title;
    var c = CHANNELS.find(function (x) { return x.key === key; });
    return c ? c.title : key;
  };
  A.get = function (key) {
    var d = defaults[key] || { present: false, unsure: false, person: null };
    var hasOv = Object.prototype.hasOwnProperty.call(overrides, key) && key !== SELF;
    var present = key === SELF ? true : hasOv ? !!overrides[key] : d.present;
    return { key: key, title: A.title(key), person: d.person, unsure: d.unsure, present: present,
      filePresent: d.present, changed: hasOv && !!overrides[key] !== d.present, self: key === SELF };
  };
  A.all = function () { return CHANNELS.map(function (c) { return A.get(c.key); }); };
  A.has = function (key) { return A.get(key).present; };
  A.keys = function () { return CHANNELS.filter(function (c) { return c.key !== SELF && A.get(c.key).present; }).map(function (c) { return c.key; }); };
  A.count = function () { return A.keys().length; };
  A.total = function () { return CHANNELS.length; };
  A.stand = function () { return stand; };

  A.set = function (key, present) {
    if (key === SELF) return;
    var d = defaults[key];
    if (d && d.present === !!present) delete overrides[key];
    else overrides[key] = !!present;
    writeOverrides();
    notify();
  };
  A.reset = function () {
    overrides = {};
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    notify();
  };
  A.onChange = function (fn) { listeners.push(fn); };

  // Another window changed the toggles.
  if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("storage", function (ev) {
      if (ev.key !== STORAGE_KEY && ev.key !== null) return;
      overrides = readOverrides();
      notify();
    });
  }

  // ctx.room for slides: has, keys, count, total, sum(field), share(field) in percent.
  A.room = function (data) {
    var ch = (data && data.channels) || {};
    var val = function (key, field) { var c = ch[key]; var v = c ? Number(c[field]) : NaN; return isFinite(v) ? v : 0; };
    return {
      has: A.has, keys: A.keys, count: A.count, total: A.total, get: A.get, all: A.all, title: A.title,
      // sum of a per-channel field over the creators in the room (FERNBEDIENT excluded)
      sum: function (field) { return A.keys().reduce(function (s, k) { return s + val(k, field); }, 0); },
      // the same over all 39 channels
      sumAll: function (field) { return CHANNELS.reduce(function (s, c) { return s + val(c.key, field); }, 0); },
      // share of the room in percent (0–100), e.g. room.share("views") → 66.2
      share: function (field) {
        var all = this.sumAll(field);
        return all ? (this.sum(field) / all) * 100 : null;
      },
    };
  };

  // ---------- settings screen: HA Settings → People ----------
  // Attendees.renderSettings({ onClose }) → element; it updates itself on every change.
  A.renderSettings = function (opts) {
    opts = opts || {};
    var K = root.Kit, F = root.Fmt;
    var h = K.h;
    var wrap = h("div", { class: "ha-config ha-root deck-settings", "data-zoom": "", style: { "--deck-zoom": String(opts.zoom || 1) } });
    var summary = h("p", null);
    var listCard = h("div", { class: "ha-card person-list" });
    var body = h("div", { class: "config-body" },
      h("div", { class: "config-section" },
        h("div", { class: "intro" },
          h("h1", null, "Personen"),
          h("p", null, "Wer heute im Raum sitzt. Jeder Schalter ändert sofort alle Hervorhebungen, die Zählungen, die übersprungenen Folien und die Notizen, in beiden Fenstern."),
          summary,
          h("p", { class: "muted" }, "„Unterwegs?“ heißt: angemeldet, aber nicht sicher. Zählt mit, solange der Schalter an ist."),
          h("p", { class: "muted" }, "Vorgabe aus data/anwesend.json" + (stand ? ", Stand " + F.date(stand) : "") + ". Änderungen bleiben nach dem Neuladen erhalten."),
          K.button({ label: "Auf Datei zurücksetzen", icon: "restore", variant: "neutral", onClick: function () { A.reset(); } }),
          h("p", { class: "muted", style: { marginTop: "var(--ha-space-4)" } }, "Taste p oder Esc schließt.")),
        listCard));
    var toolbar = h("div", { class: "subpage-toolbar" },
      h("span", { class: "ha-icon-button", style: { cursor: "pointer" }, on: { click: function () { if (opts.onClose) opts.onClose(); } } }, K.icon("arrow-left")),
      h("div", { class: "subpage-tabs" }, h("div", { class: "subpage-tab active" }, K.icon("account"), "Personen")),
      h("span", { class: "ha-icon-button" }));
    wrap.appendChild(toolbar);
    wrap.appendChild(body);

    var collator = typeof Intl !== "undefined" ? new Intl.Collator("de", { sensitivity: "base" }) : null;
    function sorted(list) {
      return list.sort(function (a, b) { return collator ? collator.compare(a.title, b.title) : a.title < b.title ? -1 : 1; });
    }
    function row(p) {
      var stateCls = !p.present ? "away" : p.unsure ? "unsure" : "home";
      var stateTxt = p.self ? "Das sind wir" : K.PERSON_STATE[stateCls];
      var sub = p.self ? "Linus & Jan · zählt nicht mit" : p.person ? p.person : p.filePresent ? "Name unbekannt" : "";
      var badge = K.userBadge(p.person || p.title);
      if (!p.present) { badge.style.filter = "grayscale(1)"; badge.style.opacity = "0.5"; }
      var tg = K.toggle({ checked: p.present, disabled: p.self, onChange: function (on) { A.set(p.key, on); } });
      var r = h("div", { class: ["person-row", p.changed ? "changed" : ""], dataset: { key: p.key }, title: p.changed ? "Geändert gegenüber der Datei" : "" },
        badge,
        h("div", { class: "who" }, h("span", { class: "name" }, p.title), sub ? h("span", { class: "channel" }, sub) : null),
        h("span", { class: ["state", stateCls] }, stateTxt + (p.changed ? " · geändert" : "")),
        tg);
      if (!p.self) r.addEventListener("click", function () { A.set(p.key, !A.get(p.key).present); });
      return r;
    }
    function draw() {
      var all = A.all();
      var expected = sorted(all.filter(function (p) { return p.filePresent; }));
      var others = sorted(all.filter(function (p) { return !p.filePresent; }));
      summary.textContent = A.count() + " von " + A.total() + " Kanälen im Raum (FERNBEDIENT zählt nicht mit).";
      listCard.innerHTML = "";
      var half = Math.ceil(others.length / 2);
      var cols = h("div", { class: "card-content person-columns" },
        h("div", null, h("div", { class: "divider-title" }, "Erwartet laut Datei (" + expected.length + ")"), expected.map(row)),
        h("div", null, h("div", { class: "divider-title" }, "Nicht erwartet (" + others.length + ")"), others.slice(0, half).map(row)),
        h("div", null, h("div", { class: "divider-title" }, " "), others.slice(half).map(row)));
      listCard.appendChild(cols);
    }
    draw();
    A.onChange(function () { if (wrap.isConnected) draw(); });
    wrap.redraw = draw;
    return wrap;
  };

  root.Attendees = A;
})(typeof window !== "undefined" ? window : globalThis);
