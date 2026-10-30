/* 06-thumbnails: chapter 05 „Thumbnails & Titel“ (Linus), see GLIEDERUNG.md.
 * Slides: kapitel-thumbnails, farbe, gesichter, elf-titel, kein-rezept, sowie.
 * Every number comes from deck-data.json (facts.<slide-id>); room-dependent picks are made
 * from ctx.room at render time. */
(function () {
  "use strict";

  // ---------- small helpers (private to this chapter) ----------

  // "25.05." from "2026-05-25" (day and month of the NAKO numeric date)
  function dm(F, iso) {
    var s = F.dateNum(iso);
    return s.length >= 6 ? s.slice(0, 6) : s;
  }

  // First and last date of a fact window "2026-05-25 – 2026-10-30"
  function windowStart(win) {
    var m = /^(\d{4}-\d{2}-\d{2})/.exec(win || "");
    return m ? m[1] : null;
  }
  function windowEnd(win) {
    var m = /(\d{4}-\d{2}-\d{2})\s*$/.exec(win || "");
    return m ? m[1] : null;
  }

  // "Jan. bis Okt. 2026" (the year once when both ends share it)
  function monthRange(F, a, b) {
    if (!a || !b) return "";
    var ma = F.monthShort(a), mb = F.monthShort(b);
    if (a.slice(0, 4) === b.slice(0, 4)) ma = ma.replace(/\s*\d{4}$/, "");
    return ma + " bis " + mb;
  }

  // Thresholds the pipeline puts into the fact's values, so the context line names them
  // without typing a number into the slide.
  function minThumbs(fact) {
    var v = fact && fact.values;
    return v && v.min_thumbnails != null ? v.min_thumbnails : null;
  }
  function warmHue(fact) {
    var v = fact && fact.values;
    return v && v.warm_hue_from != null && v.warm_hue_to != null ? [v.warm_hue_from, v.warm_hue_to] : null;
  }
  function channelsFrom(F, fact) {
    var t = minThumbs(fact);
    return t != null ? "Kanäle ab " + F.num(t) + " Thumbnails" : "Kanäle mit genug Thumbnails";
  }

  // The headline (or another text) changes between reveal steps; lock its height to the tallest
  // variant so nothing below it moves.
  function lockHeight(node, texts) {
    if (!node) return;
    var keep = node.textContent, max = 0;
    texts.forEach(function (t) { node.textContent = t; max = Math.max(max, node.offsetHeight); });
    node.textContent = keep;
    if (max) node.style.minHeight = max + "px";
  }

  function stand(ctx) {
    return "Stand " + String(ctx.value("meta.snapshot_label", "–")).replace(/ /g, ctx.fmt.NBSP);
  }

  // The automation row of the guess slides (same pattern as on herzen): switched off while
  // the room guesses, on with the reveal.
  function revealRow(K, name) {
    return K.entityRow({ icon: "robot", color: "active", name: name, secondary: "Automation", toggle: false });
  }
  function setRevealRow(row, on) {
    row.toggle.set(on);
    row.setSecondary(on ? "Gerade eben" : "Automation");
  }

  // A word as it stands in a title: hashtags bare, everything else in German quotes.
  // Candidate words come lower-cased from the pipeline (case is ignored when counting);
  // their first letter is raised for reading, which is the same word for the count.
  function wordLabel(F, w, fromCandidates) {
    if (!w) return F.EMPTY;
    if (w.charAt(0) === "#") return w;
    if (fromCandidates) w = w.charAt(0).toUpperCase() + w.slice(1);
    return F.quote(w);
  }

  // ---------- 40. Kapitel ----------
  Deck.slide({
    id: "kapitel-thumbnails",
    title: "Kapitel Thumbnails & Titel",
    part: "thumbnails",
    speaker: "linus",
    type: "kapitel",
    minutes: 0.25,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var x = ctx.value("elf-titel.values", null) || {};
      var subtitle = x.videos_multi_title == null ? null
        : F.short(x.videos_multi_title) + F.NBSP + "Videos hatten mehr als einen Titel, " +
          F.short(x.videos_multi_thumb) + F.NBSP + "mehr als ein Thumbnail.";
      var badges = [K.personBadge({ name: "Linus", stateText: "spricht", size: "l", showState: true })];
      if (x.titles_total != null) badges.push(K.badge({ icon: "format-title", label: "Titel", content: F.short(x.titles_total), size: "l" }));
      if (x.thumbnails_total != null) badges.push(K.badge({ icon: "image-multiple", label: "Thumbnails", content: F.short(x.thumbnails_total), size: "l" }));
      if (x.videos_with_titles != null) badges.push(K.badge({ icon: "video-outline", label: "Videos", content: F.short(x.videos_with_titles), size: "l" }));
      K.view(el, { headline: "Thumbnails & Titel", subtitle: subtitle, badges: badges });
    },
  });

  // ---------- 41. Farbe: the thumbnail map, grey, then in colour, then only the warm tones ----------

  // Draw map points onto a canvas. pts: [[x, y, paletteIndex, channelIndex], …] in layout units.
  // colorOf returns a CSS colour or null (point not drawn).
  function drawMap(canvas, pts, box, colorOf, opts) {
    var k = opts.k;
    canvas.width = Math.round(box.w * k);
    canvas.height = Math.round(box.h * k);
    canvas.style.width = box.w + "px";
    canvas.style.height = box.h + "px";
    var g = canvas.getContext("2d");
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, box.w, box.h);
    var r = opts.r;
    // batch points by fill colour: one path and one fill per colour
    var groups = {};
    for (var i = 0; i < pts.length; i++) {
      var c = colorOf(pts[i]);
      if (c) (groups[c] || (groups[c] = [])).push(i);
    }
    Object.keys(groups).forEach(function (c) {
      var idx = groups[c];
      g.beginPath();
      for (var j = 0; j < idx.length; j++) {
        var q = pts[idx[j]];
        var x = box.ox + (q[0] - box.x0) * box.sx;
        var y = box.oy + (q[1] - box.y0) * box.sy;
        g.moveTo(x + r, y);
        g.arc(x, y, r, 0, Math.PI * 2);
      }
      g.fillStyle = c;
      g.globalAlpha = opts.alpha == null ? 1 : opts.alpha;
      g.fill();
      var ring = opts.ring && opts.ring(c);
      if (ring) {
        g.globalAlpha = 1;
        g.lineWidth = opts.ringWidth;
        g.strokeStyle = ring;
        g.stroke();
      }
    });
    g.globalAlpha = 1;
  }

  function luminance(hex) {
    var n = parseInt(String(hex).replace("#", ""), 16);
    if (!isFinite(n)) return 0;
    return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  }

  Deck.slide({
    id: "farbe",
    title: "Farbe der Szene",
    part: "thumbnails",
    speaker: "linus",
    type: "schaufenster",
    minutes: 1.25,
    steps: 2,
    skip: function (ctx) { var f = ctx.fact(); return !f.points || !f.points.length; },
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var f = ctx.fact();
      var vals = f.values || {};
      var pts = f.points || [];
      var palette = f.palette || [];
      var bucket = f.palette_bucket || [];
      var question = "Welche Farbe hat die Szene?";
      // Warm (red to brown, the former "red" number) against strong red only.
      var kaumRot = vals.red_share != null && vals.warm_share != null && vals.red_share * 3 < vals.warm_share;
      var finding = kaumRot ? "Die Szene ist warm, aber kaum rot" : "Die Szene ist warm";
      var v = K.view(el, { headline: question, fill: true, layout: "8+4" });
      lockHeight(v.headline, [question, finding]);

      // context: neutral while the room guesses, the colour rule with the answer
      var n = f.n != null ? f.n : pts.length;
      var hue = warmHue(f);
      var ctxGuess = "Ein Punkt je Thumbnail, n = " + F.num(n) + ". Ähnliche Bilder liegen beieinander, helle rechts. " + stand(ctx) + ".";
      var ctxAnswer = "Farbig: warme Töne" + (hue ? " (Farbton " + F.num(hue[0]) + "° bis " + F.num(hue[1]) + "°" +
        (vals.warm_min_saturation != null ? ", Sättigung ab " + F.share(vals.warm_min_saturation) : "") + ")" : "") +
        ", n = " + F.num(n) + ". Häufigste Farbe nur für " + channelsFrom(F, f) +
        (vals.channels_min30 != null ? " (" + F.num(vals.channels_min30) + " von " + F.num(ctx.value("meta.channels_visible", null)) + ")" : "") +
        ", Gleichstände zählen nicht. " + stand(ctx) + ".";
      var g = K.graphCard({ header: "Thumbnail-Karte", context: ctxGuess });
      v.add(g, { fill: true });
      var ctxEl = g.querySelector(".context");
      lockHeight(ctxEl, [ctxGuess, ctxAnswer]);

      // right column: the two automations, then the numbers of the answer (step 2)
      var rowColour = revealRow(K, "Farben zeigen");
      var rowWarm = revealRow(K, "Nur warme Töne");
      var switches = K.entitiesCard({ rows: [rowColour, rowWarm] });
      // "häufigste Farbe" only counts for channels with enough thumbnails: the pipeline counts
      // them in values.channels_min30, so the qualifying channels are the ones with the most thumbnails.
      var qualified = (f.rows || []).slice().sort(function (a, b) { return b.thumbnails - a.thumbnails; })
        .slice(0, vals.channels_min30 != null ? vals.channels_min30 : (f.rows || []).length);
      var roomRows = qualified.filter(function (r) { return r.ch !== "fernbedient" && ctx.room.has(r.ch); });
      // rows use the six ranges, where "rot" is the warm range; a tie counts for no colour
      var roomWarm = roomRows.filter(function (r) { return r.top_colour === "rot" && !r.top_tie; }).length;
      var answerRows = [
        { icon: "palette", color: "point", name: "Warme Töne", secondary: "Rot bis Braun", state: F.share(vals.warm_share) },
        { icon: "format-color-fill", name: "Kräftiges Rot", secondary: "satt und hell", state: F.share(vals.red_share) },
      ];
      if (roomRows.length) {
        answerRows.push({ icon: "account-group", name: "Im Raum", secondary: "warm vorn",
          state: F.num(roomWarm) + " von " + F.num(roomRows.length) });
      }
      var answer = K.entitiesCard({ rows: answerRows });
      v.add(K.stack([switches, answer], { gap: "l" }));

      // the map: grey below, the full colours and the warm tones above (they fade in)
      var holder = g.chartEl;
      holder.style.overflow = "hidden";
      var layers = ["grey", "colour", "warm"].map(function () {
        var c = document.createElement("canvas");
        c.style.position = "absolute";
        c.style.left = "0";
        c.style.top = "0";
        holder.appendChild(c);
        return c;
      });
      var w = holder.clientWidth, hgt = holder.clientHeight;
      if (pts.length && w > 0 && hgt > 0) {
        var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
        var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
        var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
        var zoom = parseFloat(getComputedStyle(el).getPropertyValue("--deck-zoom")) || 2;
        var r = 2.4 * zoom / 2; // point radius in stage px
        var pad = r + 2;
        // The layout is an abstract similarity map (PCA): fill the card, but do not stretch
        // one direction by more than twice the other.
        var sx = (w - 2 * pad) / Math.max(1, x1 - x0), sy = (hgt - 2 * pad) / Math.max(1, y1 - y0);
        if (sx > sy * 2) sx = sy * 2;
        if (sy > sx * 2) sy = sx * 2;
        var box = { w: w, h: hgt, x0: x0, y0: y0, sx: sx, sy: sy,
          ox: pad + ((w - 2 * pad) - (x1 - x0) * sx) / 2, oy: pad + ((hgt - 2 * pad) - (y1 - y0) * sy) / 2 };
        var rect = holder.getBoundingClientRect();
        var stageScale = holder.offsetWidth ? rect.width / holder.offsetWidth : 1;
        var k = Math.max(1, Math.min(2, (window.devicePixelRatio || 1) * stageScale));
        var restC = ctx.color.rest;
        // Very dark thumbnails would vanish on the dark card: they get a faint grey ring.
        var dark = {};
        var ring = function (c) {
          if (!(c in dark)) dark[c] = luminance(c) < 48;
          return dark[c] ? "rgba(160,160,160,0.45)" : null;
        };
        var ringWidth = Math.max(1, zoom * 0.5);
        drawMap(layers[0], pts, box, function () { return restC; }, { k: k, r: r, alpha: 0.55 });
        drawMap(layers[1], pts, box, function (p) { return palette[p[2]] || restC; }, { k: k, r: r, ring: ring, ringWidth: ringWidth });
        // warm flag from the real colour (points[i][4]); drawn in the rounded map colour
        var isWarm = function (p) { return p.length > 4 ? p[4] === 1 : bucket[p[2]] === "rot"; };
        drawMap(layers[2], pts, box, function (p) { return isWarm(p) ? palette[p[2]] || restC : null; },
          { k: k, r: r, ring: ring, ringWidth: ringWidth });
      }
      el._parts = { v: v, g: g, layers: layers, answer: answer, rowColour: rowColour, rowWarm: rowWarm,
        question: question, finding: finding, ctxGuess: ctxGuess, ctxAnswer: ctxAnswer };
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      if (!p) return;
      var K = ctx.kit;
      p.v.headline.textContent = n >= 2 ? p.finding : p.question;
      p.g.setContext(n >= 2 ? p.ctxAnswer : p.ctxGuess);
      K.reveal(p.layers[1], n === 1);
      K.reveal(p.layers[2], n >= 2);
      K.reveal(p.answer, n >= 2);
      setRevealRow(p.rowColour, n >= 1);
      setRevealRow(p.rowWarm, n >= 2);
    },
  });

  // ---------- 42. Gesichter: share of thumbnails with a face, creators in the room ----------
  var MAX_ROWS = 12; // readability rule of the deck: at most 12 rows per ranking

  Deck.slide({
    id: "gesichter",
    title: "Gesichter",
    part: "thumbnails",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 0.5,
    skip: function (ctx) { var f = ctx.fact(); return !f.rows || !f.rows.length; },
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var f = ctx.fact();
      var all = (f.rows || []).filter(function (r) { return r.ch !== "fernbedient"; }).slice()
        .sort(function (a, b) { return b.face_share - a.face_share; });
      var present = all.filter(function (r) { return ctx.room.has(r.ch); });
      var roomMode = present.length >= 2;
      // Who the headline is about: the creators in the room, or the whole scene if fewer than two are here.
      var group = roomMode ? present : all;
      var top = group[0], low = group[group.length - 1];
      // Pool = the ranking the chart is a cut from. Shown = top and bottom of it (plus, for the
      // scene, the one creator who is here); each run of left-out rows becomes one grey row.
      var pool = roomMode ? present : all;
      var keep = pool.length > MAX_ROWS
        ? (roomMode ? pool.slice(0, 6).concat(pool.slice(-5)) : pool.slice(0, 5).concat(pool.slice(-4)).concat(present))
        : pool;
      var shown = pool.filter(function (r) { return keep.indexOf(r) >= 0; });
      var cut = shown.length < pool.length;
      var headline = top
        ? "Bei " + ctx.title(top.ch) + " ist auf " + F.share(top.face_share) + " der Thumbnails ein Gesicht" +
          (low && low !== top ? ", bei " + ctx.title(low.ch) + " auf " + F.share(low.face_share) : "")
        : "Gesichter auf Thumbnails";
      var v = K.view(el, { headline: headline, fill: true, layout: "12" });
      var n = all.reduce(function (s, r) { return s + (r.thumbnails || 0); }, 0);
      var g = K.graphCard({
        context: "Thumbnails mit erkanntem Gesicht, lange Videos, " + channelsFrom(F, f) + ", n = " + F.num(n) + " (" +
          F.plural(all.length, "Kanal", "Kanäle") + "). " +
          (roomMode ? "Nur Kanäle im Raum" + (cut ? ", Anfang und Ende der Rangliste" : "") + ". "
            : (cut ? "Anfang und Ende der Rangliste. " : "") + (present.length ? "Blau: heute hier. " : "")) + stand(ctx) + ".",
      });
      v.add(g, { fill: true });
      var ref = f.values && f.values.face_share_long != null ? f.values.face_share_long * 100 : null;
      var barRows = [], skipped = 0;
      var flush = function () {
        if (!skipped) return;
        barRows.push({ label: roomMode ? F.plural(skipped, "weiterer", "weitere") + " im Raum" : F.plural(skipped, "weiterer Kanal", "weitere Kanäle"),
          value: 0, color: "rest" });
        skipped = 0;
      };
      pool.forEach(function (r) {
        if (shown.indexOf(r) < 0) { skipped++; return; }
        flush();
        barRows.push({ label: ctx.title(r.ch), key: r.ch, value: r.face_share * 100, color: r === top || r === low ? "point" : undefined });
      });
      flush();
      ctx.charts.bars(g.chartEl, {
        unit: "Anteil der Thumbnails mit Gesicht", room: ctx.room, labels: "highlight", sort: "none",
        rows: barRows,
        format: function (x) { return F.pct(x); },
        axisFormat: function (x) { return F.pct(x, { digits: 0 }); },
        max: 100, interval: 25, // a share: the axis runs to 100 %
        ref: ref != null ? { value: ref, label: "alle langen Videos " + F.pct(ref) } : undefined,
      });
    },
  });

  // ---------- 43. Titel: the video with the most titles (simon42) ----------
  Deck.slide({
    id: "elf-titel",
    title: "Zehn Titel",
    part: "thumbnails",
    speaker: "linus",
    type: "schaufenster",
    minutes: 1.25,
    steps: 1,
    requires: ["simon42"],
    skip: function (ctx) {
      var r = ctx.fact().record;
      return !r || !r.titles || !r.titles.length || (r.ch && !ctx.room.has(r.ch));
    },
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, h = K.h;
      var rec = ctx.fact().record || {};
      var titles = (rec.titles || []).slice();
      var winner = titles.filter(function (r) { return r.is_current; })[0] ||
        titles.filter(function (r) { return r.title === rec.current_title; })[0] || null;
      var others = titles.filter(function (r) { return r !== winner; });
      var count = rec.n_titles != null ? rec.n_titles : titles.length;
      var who = ctx.title(rec.ch || "simon42");
      var question = "Wie viele Titel hatte dieses Video?";
      var finding = who + " hat für dieses Video " + F.num(count) + " Titel ausprobiert";

      var v = K.view(el, { headline: question, layout: "8+4" });
      lockHeight(v.headline, [question, finding]);

      // the video as HA shows media: a tile with the title as name, "Kanal · Datum" as state
      var views = rec.views != null ? " · " + F.short(rec.views) + " Aufrufe" + (rec.views_measured ? " am " + F.dayMonth(rec.views_measured) : "") : "";
      var before = who + " · " + F.date(rec.published) + views;
      // Still testing when more than one title was seen on the last day we saw any of them: then
      // nothing is chosen yet (on 30.10. three titles ran again).
      var lastDay = titles.reduce(function (m, r) { return r.last_seen > m ? r.last_seen : m; }, "");
      var running = titles.filter(function (r) { return r.last_seen === lastDay; }).length;
      var after = running > 1
        ? "Test läuft noch: " + F.num(running) + " Titel am " + F.dayMonth(lastDay) + " gesehen"
        : "Vom Publikum gewählt, per Klicks und Wiedergabezeit" + (winner ? " · in " + F.num(winner.observation_n) + " Abfragen gesehen" : "");
      var tile = K.tile({ icon: "youtube", name: winner ? winner.title : rec.current_title || F.EMPTY, state: before, color: "room" });
      v.add(tile);
      var row = revealRow(K, "Titelverlauf zeigen");
      v.add(K.entitiesCard({ rows: [row] }));

      // the other titles, in the order they appeared; faded in at step 1
      var list = h("div", { style: {
        display: "grid", gridTemplateColumns: "max-content minmax(0, 1fr) max-content",
        columnGap: "var(--ha-space-6)", rowGap: "var(--ha-space-1)", alignItems: "baseline",
        lineHeight: "var(--ha-line-height-condensed)",
      } });
      var muted = { color: "var(--secondary-text-color)" };
      var year = rec.published ? rec.published.slice(0, 4) : "";
      list.appendChild(h("span", { style: muted }, "Zeitraum " + year));
      list.appendChild(h("span", { style: muted }, "Titel"));
      list.appendChild(h("span", { style: { color: "var(--secondary-text-color)", textAlign: "right" } }, "Abfragen"));
      others.forEach(function (r) {
        var range = r.first_seen === r.last_seen ? dm(F, r.first_seen) : dm(F, r.first_seen) + "–" + dm(F, r.last_seen);
        list.appendChild(h("span", { style: { color: "var(--secondary-text-color)", fontVariantNumeric: "tabular-nums" } }, range));
        list.appendChild(h("span", { style: { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, r.title));
        list.appendChild(h("span", { style: { color: "var(--secondary-text-color)", textAlign: "right", fontVariantNumeric: "tabular-nums" } },
          F.num(r.observation_n)));
      });
      var card = K.graphCard({
        context: "Alle Titel, die die Datenkrake seit dem " + F.date(rec.published) + " für das Video gesehen hat. Gleiche Zeiträume heißt: " +
          "die Titel liefen gleichzeitig im Test. Abfragen = wie oft die Datenkrake den Titel sah, keine Aufrufe. " + stand(ctx) + ".",
      });
      card.chartEl.style.minHeight = "0";
      card.chartEl.appendChild(list);
      v.add(card, { span: 12 });

      el._parts = { v: v, tile: tile, row: row, card: card, question: question, finding: finding, before: before, after: after };
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      if (!p) return;
      p.v.headline.textContent = n >= 1 ? p.finding : p.question;
      p.tile.setActive(true, n >= 1 ? "point" : "room");
      p.tile.setState(n >= 1 ? p.after : p.before);
      setRevealRow(p.row, n >= 1);
      ctx.kit.reveal(p.card, n >= 1);
    },
  });

  // ---------- 44. Kein Rezept: question mark or not, the audience does not care ----------
  Deck.slide({
    id: "kein-rezept",
    title: "Kein Rezept",
    part: "thumbnails",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 0.75,
    skip: function (ctx) { var x = ctx.fact().values; return !x || x.question_won == null || x.no_question_won == null; },
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var f = ctx.fact();
      var x = f.values || {};
      var duels = x.question_duels != null ? x.question_duels : x.question_won + x.no_question_won;
      var headline = "Dem Publikum ist ein Fragezeichen im Titel egal: " + F.num(x.question_won) + " zu " + F.num(x.no_question_won);
      var v = K.view(el, { headline: headline, layout: "12", fill: true });
      var a = windowStart(f.window), b = windowEnd(f.window);
      var since = ctx.value("titel.values.start_date", null);
      var g = K.graphCard({
        header: "Titel-Duelle mit Fragezeichen", minHeight: "calc(160px * var(--deck-zoom))",
        context: F.num(duels) + " Duelle aus " + F.num(x.tests) + " Titel-Tests von " + F.num(x.channels) +
          " Kanälen: heutiger gegen abgelösten Titel, genau einer mit Fragezeichen. " +
          (a && b ? "Videos veröffentlicht " + monthRange(F, a, b) : "") +
          (since ? ", Tests beobachtet seit dem " + F.date(since) : "") + ".",
      });
      v.add(g, { fill: true });
      // Axis just past the longer bar, so the coin-flip line (half of all duels) sits between the bar ends.
      var sc = ctx.charts.scale(Math.max(x.question_won, x.no_question_won), 3);
      var inst = ctx.charts.bars(g.chartEl, {
        unit: "Duelle, in denen das Publikum diesen Titel wählte", sort: "none", labels: "highlight",
        rows: [
          { label: "Titel mit Fragezeichen", value: x.question_won, showLabel: true },
          { label: "Titel ohne Fragezeichen", value: x.no_question_won, showLabel: true },
        ],
        format: F.num, axisFormat: F.num,
        max: sc.max, interval: sc.step,
        ref: { value: duels / 2, label: "Münzwurf" },
      });
      // Two bars in a card that fills the slide: let them be thick instead of the list default.
      inst.setOption({ series: [{ barMaxWidth: 120, barCategoryGap: "40%" }] });
      var longer = Math.max(x.question_won, x.no_question_won);
      var data = (inst.getOption().series[0].data || []).map(function (d) {
        var dx = inst.convertToPixel({ xAxisIndex: 0 }, longer) - inst.convertToPixel({ xAxisIndex: 0 }, d.value);
        return Object.assign({}, d, { label: Object.assign({}, d.label, { offset: [dx, 0] }) });
      });
      inst.setOption({ series: [{ data: data }] });
    },
  });

  // ---------- 45. sowie: title words with an owner, one per creator in the room ----------
  var MAX_WORDS = 10; // two columns of five rows fit under a two-line headline

  Deck.slide({
    id: "sowie",
    title: "Titelwörter mit Besitzer",
    part: "thumbnails",
    speaker: "linus",
    type: "schaufenster",
    minutes: 1,
    skip: function (ctx) { var f = ctx.fact(); return !f.rows || !f.rows.length; },
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, h = K.h;
      var f = ctx.fact();
      var named = f.rows || [];
      var cands = f.candidates || [];
      // one word per present creator: the recounted word from Jan's slide if there is one,
      // otherwise the creator's best candidate
      function wordFor(ch) {
        var r = named.filter(function (x) { return x.ch === ch; })[0];
        if (r) return { ch: ch, word: r.word, count: r.count, total: r.total, share: r.share, cand: false };
        var c = cands.filter(function (x) { return x.ch === ch; }).sort(function (a, b) { return a.rank - b.rank; })[0];
        return c ? { ch: ch, word: c.word, count: c.count, total: c.total, share: c.share, cand: true } : null;
      }
      var inRoom = ctx.room.keys().map(wordFor).filter(Boolean);
      var roomMode = inRoom.length > 0;
      var rows = roomMode ? inRoom : named.map(function (r) { return wordFor(r.ch); }).filter(Boolean);
      var score = function (r) { return r.count * r.share; };
      var order = function (a, b) { return b.share - a.share || b.count - a.count; };
      rows.sort(order);
      var cut = rows.length > MAX_WORDS;
      if (cut) rows = rows.slice().sort(function (a, b) { return score(b) - score(a); }).slice(0, MAX_WORDS).sort(order);
      // the headline word: „sowie“ when smartrev is here (or nobody is), else the strongest word in the room
      var lead = rows.filter(function (r) { return r.ch === "smartrev"; })[0] ||
        rows.slice().sort(function (a, b) { return score(b) - score(a); })[0];
      var headline = lead
        ? (lead.count === lead.total
          ? wordLabel(F, lead.word, lead.cand) + " steht in " + F.num(lead.total) + " Titeln, alle von " + ctx.title(lead.ch)
          : "Von " + F.num(lead.total) + " Titeln mit " + wordLabel(F, lead.word, lead.cand) + " sind " + F.num(lead.count) + " von " + ctx.title(lead.ch))
        : "Titelwörter mit Besitzer";
      if (lead) rows = [lead].concat(rows.filter(function (r) { return r !== lead; }));

      var v = K.view(el, { headline: headline, layout: "12" });
      // each creator is an entity whose state is their word (sensor.smartrev_wort: „sowie“)
      var mk = function (r) {
        return K.entityRow({ icon: "account", color: r === lead ? "point" : "rest", name: ctx.title(r.ch),
          secondary: F.num(r.count) + " von " + F.num(r.total) + " Titeln", state: wordLabel(F, r.word, r.cand) });
      };
      var perCol = rows.length > 5 ? Math.ceil(rows.length / 2) : rows.length;
      var grid = h("div", { style: {
        display: "grid", gridAutoFlow: "column", gridTemplateRows: "repeat(" + perCol + ", auto)",
        gridTemplateColumns: rows.length > 5 ? "minmax(0, 1fr) minmax(0, 1fr)" : "minmax(0, 1fr)",
        columnGap: "var(--ha-space-12)", rowGap: "var(--ha-space-2)",
      } }, rows.map(mk));
      var card = K.graphCard({
        context: "Je Kanal ein Wort, das fast nur in seinen Titeln steht" +
          (lead ? "; " + F.quote(F.num(lead.count) + " von " + F.num(lead.total)) + " heißt: so viele aller Titel mit dem Wort sind von diesem Kanal" : "") +
          (roomMode ? "; nur Kanäle im Raum" + (cut ? ", die stärksten Wörter" : "") : "; Auswahl der Szene, keiner davon im Raum") +
          ". Aktuelle Titel der " + F.num(ctx.value("meta.channels_visible", null)) + " Kanäle, Groß- und Kleinschreibung egal. " + stand(ctx) + ".",
      });
      card.chartEl.style.minHeight = "0";
      card.chartEl.appendChild(grid);
      v.add(card);
    },
  });
})();
