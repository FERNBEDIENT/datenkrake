/* Home Assistant component kit: DOM builders for every slide.
 * Global `Kit`. Each builder returns a plain DOM element styled by css/kit.css.
 * See ENGINE.md for the options of every component and kit.html for how they look. */
(function (root) {
  "use strict";

  // ---------- tiny DOM helper ----------
  // h("div", { class: "a b", style: { color: "red" }, on: { click: fn }, text: "x" }, child, [children], "text")
  function h(tag, props) {
    var el = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === "class" || k === "className") el.className = Array.isArray(v) ? v.filter(Boolean).join(" ") : v;
      else if (k === "style") {
        if (typeof v === "string") el.style.cssText = v;
        else Object.keys(v).forEach(function (s) {
          if (v[s] == null) return;
          if (s.indexOf("--") === 0) el.style.setProperty(s, v[s]);
          else el.style[s] = v[s];
        });
      } else if (k === "on") Object.keys(v).forEach(function (ev) { el.addEventListener(ev, v[ev]); });
      else if (k === "text") el.textContent = v;
      else if (k === "html") el.innerHTML = v;
      else if (k === "dataset") Object.keys(v).forEach(function (d) { el.dataset[d] = v[d]; });
      else el.setAttribute(k, v === true ? "" : v);
    });
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }
  function append(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { append(el, x); });
    else if (c instanceof Node) el.appendChild(c);
    else el.appendChild(document.createTextNode(String(c)));
  }

  // ---------- icons from vendor/mdi.js ----------
  var SVGNS = "http://www.w3.org/2000/svg";
  var warned = {};
  function icon(name, opts) {
    opts = opts || {};
    var key = String(name || "").replace(/^mdi:/, "");
    var path = (root.MDI || {})[key];
    if (!path && name && !warned[key]) {
      warned[key] = true;
      console.warn("Kit.icon: mdi:" + key + " is not in vendor/mdi.js (add it to scripts/mdi-icons.txt)");
    }
    var svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "ha-icon" + (opts.class ? " " + opts.class : ""));
    svg.setAttribute("aria-hidden", "true");
    if (opts.size) {
      svg.style.width = opts.size;
      svg.style.height = opts.size;
    }
    if (opts.color) svg.style.color = color(opts.color);
    if (path) {
      var p = document.createElementNS(SVGNS, "path");
      p.setAttribute("d", path);
      svg.appendChild(p);
    }
    return svg;
  }

  // ---------- meaning colours ----------
  var MEANING = { room: "var(--deck-room)", point: "var(--deck-point)", rest: "var(--deck-rest)",
    text: "var(--primary-text-color)", muted: "var(--secondary-text-color)",
    active: "var(--state-active-color)", inactive: "var(--state-inactive-color)",
    home: "var(--state-person-home-color)", update: "var(--state-update-active-color)",
    primary: "var(--primary-color)", sensor: "var(--state-icon-color)" };
  function color(c) {
    if (!c) return null;
    return MEANING[c] || c;
  }

  // HA's computeUserInitials (src/data/user.ts): the first letter of up to three words.
  // HA shows initials only for users (sidebar, Settings → Personen); on dashboards a person
  // without a picture is the mdi:account icon (src/data/icons.ts), see personIcon().
  function initials(name) {
    if (!name) return "?";
    return String(name).trim().split(" ").slice(0, 3).map(function (s) { return s.substring(0, 1); }).join("") || "?";
  }
  function personIcon(opts) {
    opts = opts || {};
    if (opts.picture) return h("img", { class: "entity-picture", src: opts.picture, alt: "" });
    if (opts.showInitials) return userBadge(opts.person || opts.name, { initials: opts.initials });
    return icon(opts.icon || "account");
  }
  // Person state → colour, as HA colours person entities
  var PERSON_COLOR = { home: "var(--state-person-home-color)", unsure: "var(--state-person-active-color)", away: "var(--state-inactive-color)" };
  function userBadge(name, opts) {
    opts = opts || {};
    var ini = opts.initials || initials(name);
    return h("span", { class: ["ha-user-badge", ini.length > 2 ? "long" : "", opts.small ? "small" : ""], title: name || "" }, ini);
  }

  function nodes(x) {
    if (x == null) return [];
    if (typeof x === "string") return [document.createTextNode(x)];
    return Array.isArray(x) ? x : [x];
  }

  // ---------- app chrome ----------
  // Kit.sidebar({ items: [{ icon, label, selected, count }], bottom: [...], user: "Linus & Jan" })
  function sidebar(opts) {
    opts = opts || {};
    var item = function (it) {
      return h("div", { class: ["item", it.selected ? "selected" : ""], title: it.label || "" },
        icon(it.icon), it.count ? h("span", { class: "count" }, String(it.count)) : null);
    };
    var el = h("nav", { class: "ha-sidebar" },
      h("div", { class: "menu" }, icon("menu")),
      h("div", { class: "items" }, (opts.items || []).map(item)),
      h("div", { class: "spacer" }),
      h("div", { class: "items" }, (opts.bottom || []).map(item)),
      h("div", { class: "user" }, userBadge(opts.user || "", { initials: opts.userInitials })));
    el.setCount = function (label, n) {
      el.querySelectorAll(".item").forEach(function (it) {
        if (it.title !== label) return;
        var c = it.querySelector(".count");
        if (!n) { if (c) c.remove(); return; }
        if (!c) { c = h("span", { class: "count" }); it.appendChild(c); }
        c.textContent = String(n);
      });
    };
    return el;
  }

  // Kit.topBar({ tabs: [{ id, label, icon }], active: "videos", actions: ["magnify"] })
  function topBar(opts) {
    opts = opts || {};
    var tabs = h("div", { class: "ha-tabs", role: "tablist" });
    var named = [];   // tabs with a text label, for setLabels
    (opts.tabs || []).forEach(function (t) {
      var tab = h("div", { class: "ha-tab", role: "tab", dataset: { id: t.id } },
        t.icon ? icon(t.icon) : null, t.label || null);
      if (t.label) named.push({ el: tab, label: t.label });
      tabs.appendChild(tab);
    });
    // With the sidebar hidden HA puts the menu button into the toolbar (ha-menu-button).
    var el = h("header", { class: "ha-topbar" },
      h("span", { class: "ha-icon-button menu-button" }, icon("menu")),
      opts.title ? h("div", { class: "main-title" }, opts.title) : tabs,
      h("div", { class: "actions" }, (opts.actions || []).map(function (a) {
        return h("span", { class: "ha-icon-button" }, icon(a));
      })));
    el.setActive = function (id) {
      tabs.querySelectorAll(".ha-tab").forEach(function (t) {
        var on = t.dataset.id === id;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
    };
    // other names for the text tabs, in order (the wrong dashboard at the start); null puts the originals back
    el.setLabels = function (labels) {
      named.forEach(function (t, i) { t.el.lastChild.textContent = labels && labels[i] ? labels[i] : t.label; });
    };
    if (opts.active) el.setActive(opts.active);
    return el;
  }

  // ---------- view: headline, badges, 12-column grid ----------
  // var v = Kit.view(el, { headline: "Satz.", subtitle: "optional, grau", badges: [Kit.badge(...)], fill: true });
  // v.add(card, { span: 8, fill: true });
  function view(container, opts) {
    opts = opts || {};
    var header = h("div", { class: "ha-view-header" });
    var headline = null;
    if (opts.headline) {
      headline = h("h1", { class: ["ha-headline", opts.wide ? "wide" : ""] }, opts.headline);
      header.appendChild(headline);
    }
    if (opts.subtitle) header.appendChild(h("p", { class: "ha-subheadline" }, opts.subtitle));
    if (opts.badges && opts.badges.length) {
      header.appendChild(h("div", { class: "ha-view-badges" }, opts.badges.map(function (b) {
        return b instanceof Node ? b : badge(b);
      })));
    }
    var grid = h("div", { class: ["ha-grid", opts.fill ? "fill" : ""] });
    var el = h("section", { class: "ha-view" }, header.childNodes.length ? header : null, grid);
    if (container) container.appendChild(el);
    // Layout presets: "12" (one card over the full width), "8+4" (chart + the card with the
    // headline's number), "6+6", "4+4+4". add() without span takes the next width.
    var PRESETS = { "12": [12], "8+4": [8, 4], "6+6": [6, 6], "4+4+4": [4, 4, 4] };
    var preset = PRESETS[opts.layout] || null;
    var slot = 0;
    return {
      el: el, header: header, headline: headline, grid: grid,
      add: function (node, o) {
        o = o || {};
        var span = o.span || (preset ? preset[slot++ % preset.length] : 12);
        var cell = h("div", { class: ["cell", o.fill ? "fill" : ""],
          style: { gridColumn: (o.start ? o.start + " / " : "") + "span " + span, gridRow: o.row ? String(o.row) : null } }, node);
        grid.appendChild(cell);
        return node;
      },
    };
  }

  // Kit.stack([cardA, cardB], { horizontal: false, gap: "l" })
  function stack(children, opts) {
    opts = opts || {};
    return h("div", { class: ["ha-stack", opts.horizontal ? "horizontal" : "", opts.gap === "l" ? "gap-l" : ""] }, children);
  }

  // ---------- ha-card ----------
  // Kit.card({ header: "Titel", icon: "youtube", content: node|[nodes]|"text", footer: "…", chevron: false, class: "", dim: false })
  // The header follows HA: an icon stands left of the title (hui-entities-card), a graph card
  // has a "›" on the right instead (hui-history-graph-card, ha-icon-next).
  function card(opts) {
    opts = opts || {};
    var el = h("div", { class: ["ha-card", opts.class, opts.dim ? "dim" : ""], style: opts.style });
    if (opts.header) {
      el.appendChild(h("div", { class: "card-header" },
        h("div", { class: "name" }, opts.icon ? h("span", { class: "header-icon" }, icon(opts.icon)) : null, h("span", { class: "title" }, opts.header)),
        opts.chevron ? h("span", { class: "header-next" }, icon("chevron-right")) : null));
    }
    if (opts.content != null) el.appendChild(h("div", { class: "card-content" }, nodes(opts.content)));
    if (opts.footer != null) el.appendChild(h("div", { class: "card-footer" }, nodes(opts.footer)));
    return el;
  }

  // ---------- tile card ----------
  // Kit.tile({ icon, name, state, color: "room", active: true, vertical, badge: { icon, color }, feature: node, initials })
  function tile(opts) {
    opts = opts || {};
    var active = opts.active !== false;
    var isPerson = !!(opts.person || opts.initials || opts.picture || opts.showInitials);
    var col = color(opts.color) || (isPerson ? "var(--state-person-active-color)" : active ? "var(--state-active-color)" : null);
    var iconBox = h("div", { class: ["ha-tile-icon", opts.picture ? "picture" : ""] },
      isPerson ? personIcon(opts) : icon(opts.icon || "toggle-switch"));
    if (opts.badge) {
      iconBox.appendChild(h("span", { class: "tile-badge", style: { "--tile-badge-color": color(opts.badge.color) || null } }, icon(opts.badge.icon)));
    }
    var primary = h("span", { class: "primary" }, opts.name || "");
    var secondary = h("span", { class: "secondary" }, opts.state == null ? "" : opts.state);
    var el = h("div", {
      class: ["ha-card", "ha-tile", opts.vertical ? "vertical" : "", opts.class, opts.dim ? "dim" : ""],
      style: { "--tile-color": active ? col : "var(--state-inactive-color)" },
    }, h("div", { class: "tile-content" }, iconBox, h("div", { class: "tile-info" }, primary, opts.state == null ? null : secondary)),
      opts.feature ? h("div", { class: "tile-feature" }, opts.feature) : null);
    el.setState = function (s) { secondary.textContent = s; if (!secondary.parentNode) primary.parentNode.appendChild(secondary); };
    el.setName = function (s) { primary.textContent = s; };
    el.setActive = function (on, c) {
      el.style.setProperty("--tile-color", on ? (color(c) || col || "var(--state-active-color)") : "var(--state-inactive-color)");
    };
    return el;
  }

  // Tile feature: a bar like the brightness slider. Kit.controlBar({ value: 0.7, color: "room", handle: true }) → el.set(v)
  function controlBar(opts) {
    opts = opts || {};
    var fill = h("div", { class: "fill" });
    var el = h("div", { class: ["ha-control-bar", opts.handle === false ? "no-handle" : ""],
      style: { "--feature-color": color(opts.color) } }, h("div", { class: "track" }), fill);
    el.set = function (v) { fill.style.width = Math.max(0, Math.min(1, v || 0)) * 100 + "%"; };
    el.set(opts.value);
    return el;
  }

  // ---------- switch ----------
  // Kit.toggle({ checked, disabled, size: "row", onChange(checked) }) → el.set(checked), el.checked
  // size "row" is ha-entity-toggle's 38×20 switch (entity rows); the default is ha-switch's 48×24.
  function toggle(opts) {
    opts = opts || {};
    var el = h("span", { class: ["ha-switch", opts.size === "row" ? "row" : "", opts.disabled ? "disabled" : ""], role: "switch", tabindex: opts.disabled ? null : "0" },
      h("span", { class: "thumb" }));
    el.set = function (on) {
      el.checked = !!on;
      el.classList.toggle("checked", el.checked);
      el.setAttribute("aria-checked", el.checked ? "true" : "false");
    };
    el.set(opts.checked);
    if (!opts.disabled && opts.onChange) {
      var flip = function (ev) {
        ev.stopPropagation();
        el.set(!el.checked);
        opts.onChange(el.checked);
      };
      el.addEventListener("click", flip);
      el.addEventListener("keydown", function (ev) {
        if (ev.key === " " || ev.key === "Enter") { ev.preventDefault(); flip(ev); }
      });
    }
    return el;
  }

  // ---------- entity rows and entities card ----------
  // Kit.entityRow({ icon, color, name, secondary, state, toggle, onToggle, dim, initials })
  function entityRow(opts) {
    opts = opts || {};
    var isPerson = !!(opts.person || opts.initials || opts.picture || opts.showInitials);
    var badge = h("span", { class: ["ha-state-badge", opts.picture ? "picture" : ""], style: { color: color(opts.color) || (isPerson ? "var(--state-person-home-color)" : null) } },
      isPerson ? personIcon(opts) : icon(opts.icon || "eye"));
    var name = h("div", { class: "name" }, opts.name || "");
    var sec = h("div", { class: "secondary" }, opts.secondary || "");
    var info = h("div", { class: "info" }, name, opts.secondary != null ? sec : null);
    var right = null;
    if (opts.toggle != null) right = toggle({ checked: opts.toggle, onChange: opts.onToggle, disabled: opts.toggleDisabled, size: "row" });
    else if (opts.state != null) right = h("div", { class: "state" }, opts.state);
    var el = h("div", { class: ["ha-entity-row", opts.dim ? "dim" : ""] }, badge, info, right);
    el.setState = function (s) { if (right && right.classList.contains("state")) right.textContent = s; };
    el.setSecondary = function (s) { sec.textContent = s; if (!sec.parentNode) info.appendChild(sec); };
    el.setDim = function (d) { el.classList.toggle("dim", !!d); };
    el.toggle = right && right.classList.contains("ha-switch") ? right : null;
    return el;
  }
  // Kit.entitiesCard({ header, icon, rows: [rowOpts|node], footer })
  function entitiesCard(opts) {
    opts = opts || {};
    var rows = (opts.rows || []).map(function (r) { return r instanceof Node ? r : entityRow(r); });
    var el = card({ header: opts.header, icon: opts.headerIcon || opts.icon, content: rows, footer: opts.footer, class: ["ha-entities", opts.class].join(" "), dim: opts.dim });
    el.rows = rows;
    return el;
  }

  // ---------- big-number sensor card (hui-entity-card) ----------
  // Kit.sensorCard({ name, icon, value: "1,2 Mio.", unit: "Aufrufe", secondary, size: "l"|"xl"|"hero", tone: "point"|"room", color })
  function sensorCard(opts) {
    opts = opts || {};
    var valueEl = h("span", { class: "sensor-value" }, opts.value == null ? "–" : opts.value);
    var unitEl = h("span", { class: "sensor-unit" }, opts.unit || "");
    var secEl = h("div", { class: "sensor-secondary" }, opts.secondary || "");
    var el = h("div", {
      class: ["ha-card", "ha-sensor", "size-" + (opts.size || "l"), opts.tone ? "tone-" + opts.tone : "", opts.class, opts.dim ? "dim" : ""],
      style: { "--sensor-color": color(opts.color) },
    },
      h("div", { class: "sensor-header" }, h("span", { class: "sensor-name" }, opts.name || ""),
        opts.icon ? h("span", { class: "sensor-icon" }, icon(opts.icon)) : null),
      h("div", { class: "sensor-info" }, valueEl, opts.unit ? unitEl : null),
      opts.secondary != null ? secEl : null);
    el.setValue = function (v, u) {
      valueEl.textContent = v;
      if (u != null) { unitEl.textContent = u; if (!unitEl.parentNode) valueEl.parentNode.appendChild(unitEl); }
    };
    el.setSecondary = function (s) { secEl.textContent = s; if (!secEl.parentNode) el.appendChild(secEl); };
    return el;
  }

  // ---------- graph card ----------
  // var g = Kit.graphCard({ header, context: "n = …, Stand …", height: "100%", chevron: true }); ctx.charts.bars(g.chartEl, {...})
  // Like HA's history and statistics graph cards: title left, "›" right, no icon (an `icon`
  // option is accepted and ignored); chevron: false hides the arrow.
  function graphCard(opts) {
    opts = opts || {};
    var chartEl = h("div", { class: "chart", style: { height: opts.height || null, minHeight: opts.minHeight || null } });
    var content = [chartEl];
    var ctxEl = null;
    if (opts.context) {
      ctxEl = h("div", { class: "context" }, opts.context);
      content.push(ctxEl);
    }
    var el = card({ header: opts.header, chevron: opts.chevron !== false, content: content, class: ["ha-graph", opts.class].join(" "), dim: opts.dim });
    el.chartEl = chartEl;
    el.setContext = function (s) { if (ctxEl) ctxEl.textContent = s; };
    return el;
  }

  // ---------- markdown card ----------
  // Kit.markdownCard({ title: "## …", text: "plain text" | html: "<p>…</p>", textOnly: false })
  function markdownCard(opts) {
    opts = opts || {};
    var content = h("div", { class: "card-content" });
    if (opts.title) content.appendChild(h("h2", null, opts.title));
    if (opts.html) content.appendChild(h("div", { html: opts.html }));
    else if (opts.text) {
      [].concat(opts.text).forEach(function (t) { content.appendChild(t instanceof Node ? t : h("p", null, t)); });
    }
    if (opts.content) append(content, opts.content);
    return h("div", { class: ["ha-card", "ha-markdown", opts.textOnly ? "text-only" : "", opts.class, opts.dim ? "dim" : ""] }, content);
  }

  // ---------- heading card ----------
  // Kit.heading({ text, icon, style: "title"|"subtitle", badges: [{ icon, text }] })
  function heading(opts) {
    opts = typeof opts === "string" ? { text: opts } : opts || {};
    return h("div", { class: ["ha-heading", opts.style === "subtitle" ? "subtitle" : ""] },
      h("div", { class: "content" }, opts.icon ? icon(opts.icon) : null, h("span", null, opts.text || "")),
      opts.badges ? h("div", { class: "badges" }, opts.badges.map(function (b) {
        return h("span", { class: "heading-badge", style: { color: color(b.color) } }, b.icon ? icon(b.icon) : null, h("span", null, b.text));
      })) : null);
  }

  // ---------- badge (pill) ----------
  // Kit.badge({ icon, label, content, color, person, picture, size: "l" })
  // size "l": content in 14 HA px (28 px on stage) for anything the room must read, e.g. a
  // name with show_state off. person: a person without a picture shows mdi:account.
  function badge(opts) {
    opts = opts || {};
    var contentEl = h("span", { class: "badge-content" }, opts.content == null ? "" : opts.content);
    var lead = opts.picture ? h("img", { class: "badge-picture", src: opts.picture, alt: "" })
      : opts.person && opts.showInitials ? userBadge(opts.person, { small: true, initials: opts.initials })
      : opts.person || opts.icon ? h("span", { class: "badge-icon" }, icon(opts.icon || "account")) : null;
    var el = h("span", { class: ["ha-badge", opts.size === "l" ? "size-l" : "", opts.class], style: { "--badge-color": color(opts.color) } },
      lead,
      h("span", { class: "badge-info" }, opts.label ? h("span", { class: "badge-label" }, opts.label) : null, contentEl));
    el.setContent = function (s) { contentEl.textContent = s; };
    return el;
  }

  // ---------- button ----------
  function button(opts) {
    opts = opts || {};
    return h("button", { class: ["ha-button", opts.variant && opts.variant !== "primary" ? opts.variant : ""], type: "button", on: opts.onClick ? { click: opts.onClick } : null },
      opts.icon ? icon(opts.icon) : null, opts.label || "");
  }

  // ---------- person ----------
  var PERSON_STATE = { home: "Zuhause", unsure: "Unterwegs?", away: "Abwesend" };
  // hui-tile-card renders a small state badge on person tiles (src/panels/lovelace/cards/tile/badges)
  var PERSON_BADGE = { home: { icon: "home", color: "var(--state-person-home-color)" },
    unsure: { icon: "map-marker-question", color: "var(--state-person-active-color)" },
    away: { icon: "home-export-outline", color: "var(--state-inactive-color)" } };
  // Kit.personTile({ name: "Andreas", channel: "Spiel und Zeug", state: "home"|"unsure"|"away", vertical, picture })
  // A person entity: mdi:account (or the picture) in the state colour, plus HA's state badge.
  function personTile(opts) {
    opts = opts || {};
    var st = opts.state || "home";
    return tile({ name: opts.name || opts.channel, state: opts.stateText || (opts.channel && opts.name ? opts.channel + " · " : "") + PERSON_STATE[st],
      person: opts.name || opts.channel, picture: opts.picture, showInitials: opts.showInitials, initials: opts.initials,
      color: PERSON_COLOR[st], vertical: opts.vertical, class: ["ha-person", "state-" + st, opts.class].join(" "), badge: PERSON_BADGE[st] });
  }
  // Kit.personBadge({ name, state, stateText, size: "l", showState, picture })
  // Default: HA's badge with the name as small label and the state as content. size "l": the
  // name is the content in 28 px and the state shows only as the icon colour (show_state off);
  // showState: true adds the state back as the small label.
  function personBadge(opts) {
    opts = opts || {};
    var st = opts.state || "home";
    var large = opts.size === "l";
    var showState = opts.showState != null ? opts.showState : !large;
    var stateText = opts.stateText || PERSON_STATE[st];
    return badge({ person: opts.name, picture: opts.picture, showInitials: opts.showInitials, initials: opts.initials, color: PERSON_COLOR[st], size: opts.size,
      label: large ? (showState ? stateText : null) : (showState ? opts.name : null),
      content: large || !showState ? opts.name : stateText, class: "ha-person state-" + st });
  }

  // ---------- update ----------
  // Kit.updateTile({ name: "Datenkrake", installed: "2026.10", latest: "2026.11" })
  function updateTile(opts) {
    opts = opts || {};
    return tile({ icon: "package-up", name: opts.name || "Update", color: "update",
      state: opts.state || (opts.latest ? "Update verfügbar · " + opts.latest : "Update verfügbar"), class: opts.class });
  }

  // ---------- logbook ----------
  // Kit.logbookCard({ header: "Logbuch", date: "Heute", entries: [{ icon, color, name, message, time }] })
  function logbookEntry(e) {
    return h("div", { class: "ha-logbook-entry", style: { "--node-color": color(e.color) } },
      h("div", { class: "node" }, h("div", { class: "glyph" }, icon(e.icon || "information-outline"))),
      h("div", { class: "body" },
        h("div", { class: "primary" }, h("span", { class: "subject" }, e.name || ""), e.message ? " " + e.message : null),
        e.time || e.context ? h("div", { class: "secondary" }, [e.context, e.time].filter(Boolean).join(" · ")) : null));
  }
  function logbookCard(opts) {
    opts = opts || {};
    var list = h("div", { class: "entries" }, (opts.entries || []).map(logbookEntry));
    var content = [opts.date ? h("div", { class: "date" }, opts.date) : null, list];
    var el = card({ header: opts.header, content: content, class: ["ha-logbook", opts.class].join(" ") });
    el.entries = list;
    el.addEntry = function (e, atTop) {
      var n = logbookEntry(e);
      if (atTop) list.insertBefore(n, list.firstChild); else list.appendChild(n);
      return n;
    };
    return el;
  }

  // ---------- toast (ha-toast: snackbar at the bottom with an optional action) ----------
  // Kit.toast({ text: "…", action: "Wechseln" }) → element; add .open to show it (calm fade)
  function toast(opts) {
    opts = opts || {};
    return h("div", { class: "ha-toast", role: "status" },
      h("span", { class: "text" }, opts.text || ""),
      opts.action ? h("span", { class: "action" }, opts.action) : null);
  }

  // ---------- dialogs ----------
  // Kit.dialog({ title, subtitle, content, action: "chart-box-outline", wide, top }) → layer (append to ctx.overlay)
  function dialog(opts) {
    opts = opts || {};
    var body = h("div", { class: "dialog-content" }, nodes(opts.content));
    var box = h("div", { class: ["ha-dialog", opts.wide ? "wide" : "", opts.class], role: "dialog" },
      h("div", { class: "header-bar" },
        h("span", { class: "ha-icon-button" }, icon(opts.navIcon || "close")),
        h("div", { class: "header-content" },
          h("div", { class: "header-title" }, opts.title || "", opts.titleChevron ? icon("chevron-down", { size: "calc(20px * var(--deck-zoom))" }) : null),
          opts.pipeline ? h("span", { class: "header-pipeline" }, opts.pipeline, icon("chevron-down")) : null,
          opts.subtitle ? h("div", { class: "header-subtitle" }, opts.subtitle) : null),
        opts.action ? h("span", { class: "ha-icon-button" }, icon(opts.action)) : null),
      body);
    var layer = h("div", { class: ["ha-dialog-layer", opts.top ? "top" : ""] }, box);
    layer.box = box;
    layer.body = body;
    return layer;
  }

  // Kit.moreInfo({ title, icon, color, state, unit, changed: "Vor 3 Minuten", row: {name, secondary, state},
  //               content: node, attributes: [["Methode", "…"], …], open: false })
  function moreInfo(opts) {
    opts = opts || {};
    var content = [];
    if (opts.state != null) {
      content.push(h("div", { class: "state-header" },
        h("div", { class: "big-state" }, opts.state, opts.unit ? h("span", { class: "unit" }, opts.unit) : null),
        opts.changed ? h("div", { class: "changed" }, opts.changed) : null));
    }
    if (opts.row) content.push(entityRow(Object.assign({ icon: opts.icon, color: opts.color }, opts.row)));
    if (opts.content) content.push(opts.content);
    var exp = null;
    if (opts.attributes) {
      exp = h("div", { class: ["ha-expansion", opts.open ? "open" : ""] },
        h("div", { class: "expansion-header" }, h("span", null, opts.attributesTitle || "Attribute"), icon("chevron-down")),
        h("div", { class: "expansion-body" }, h("div", { class: "expansion-inner" },
          opts.attributes.map(function (a) {
            return h("div", { class: "ha-attribute" }, h("span", { class: "key" }, a[0]), h("span", { class: "value" }, a[1]));
          }))));
      content.push(exp);
    }
    var layer = dialog({ title: opts.title, content: content, action: opts.action || "chart-box-outline", wide: opts.wide, top: opts.top });
    layer.setOpen = function (on) { if (exp) exp.classList.toggle("open", !!on); };
    return layer;
  }

  // Kit.assist({ messages: [{ from: "user"|"hass", text }], shown: 2, pipeline: "Datenkrake", placeholder })
  // The title is always "Assist"; the pipeline name sits below it as a small button with a
  // chevron (ha-voice-command-dialog). A `title` other than "Assist" is taken as the pipeline.
  function assist(opts) {
    opts = opts || {};
    var msgs = (opts.messages || []).map(function (m) {
      return h("div", { class: ["message", m.from === "user" ? "user" : "hass"] }, m.text);
    });
    var content = h("div", { class: "ha-assist" },
      h("div", { class: "messages" }, msgs),
      h("div", { class: "input" }, h("span", { class: "placeholder" }, opts.placeholder || "Text eingeben"),
        h("span", { class: "ha-icon-button" }, icon("microphone"))));
    var pipeline = opts.pipeline || (opts.title && opts.title !== "Assist" ? opts.title : "Datenkrake");
    var layer = dialog({ title: "Assist", pipeline: pipeline, action: "help-circle-outline", content: content, top: opts.top });
    layer.box.querySelector(".dialog-content").style.padding = "0";
    layer.show = function (n) {
      msgs.forEach(function (m, i) { m.classList.toggle("hidden", n != null && i >= n); });
    };
    if (opts.shown != null) layer.show(opts.shown);
    return layer;
  }

  // ---------- the deck's dashboard: chapters are the view tabs ----------
  var PARTS = [
    { id: "start", label: "Start", icon: "home", tabLabel: null },
    { id: "raum", label: "Raum" },
    { id: "videos", label: "Videos" },
    { id: "sprache", label: "Sprache" },
    { id: "kommentare", label: "Kommentare" },
    { id: "rhythmus", label: "Rhythmus" },
    { id: "thumbnails", label: "Thumbnails" },
    { id: "geld", label: "Geld" },
    { id: "experiment", label: "Experiment" },
    { id: "danke", label: "Danke" },
  ];
  var SIDEBAR = {
    items: [
      { icon: "view-dashboard", label: "Übersicht", selected: true },
      { icon: "tooltip-account", label: "Karte" },
      { icon: "lightning-bolt", label: "Energie" },
      { icon: "format-list-bulleted-type", label: "Logbuch" },
      { icon: "chart-box", label: "Verlauf" },
      { icon: "play-box-multiple", label: "Medien" },
    ],
    bottom: [
      { icon: "cog", label: "Einstellungen" },
      { icon: "bell", label: "Benachrichtigungen" },
    ],
    user: "Linus Jan",
  };
  // Kit.app({ active: "videos" }) → { root, sidebar, topbar, viewport }
  function app(opts) {
    opts = opts || {};
    var sb = sidebar(opts.sidebar || SIDEBAR);
    var tb = topBar({
      tabs: PARTS.map(function (p) { return { id: p.id, label: p.icon ? null : p.label, icon: p.icon }; }),
      active: opts.active, actions: ["magnify", "comment-processing-outline"],
    });
    var viewport = h("div", { class: "ha-viewport" });
    var rootEl = h("div", { class: "ha-app ha-root" }, sb, h("div", { class: "ha-main" }, tb, viewport));
    return { root: rootEl, sidebar: sb, topbar: tb, viewport: viewport };
  }

  // ---------- reveal helper ----------
  // Kit.reveal(el, visible, { gone: false }) — fades an element in or out without moving the layout
  function reveal(el, visible, opts) {
    if (!el) return;
    el.classList.add("reveal");
    el.classList.toggle(opts && opts.gone ? "gone" : "hidden", !visible);
  }

  root.Kit = {
    h: h, icon: icon, color: color, initials: initials, userBadge: userBadge,
    sidebar: sidebar, topBar: topBar, toast: toast, view: view, stack: stack,
    card: card, tile: tile, controlBar: controlBar, toggle: toggle,
    entityRow: entityRow, entitiesCard: entitiesCard, sensorCard: sensorCard, graphCard: graphCard,
    markdownCard: markdownCard, heading: heading, badge: badge, button: button,
    personTile: personTile, personBadge: personBadge, PERSON_STATE: PERSON_STATE, updateTile: updateTile,
    logbookCard: logbookCard, logbookEntry: logbookEntry, dialog: dialog, moreInfo: moreInfo, assist: assist,
    reveal: reveal, app: app, PARTS: PARTS, SIDEBAR: SIDEBAR, PERSON_COLOR: PERSON_COLOR, personIcon: personIcon,
    // font stack for emoji shown as data (the bundled Noto subset first, see scripts/build_emoji_subset.py)
    EMOJI_FONT: '"Deck Emoji", "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif',
  };
})(window);
