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

  // First date of a fact window "2026-05-25 – 2026-10-30"
  function windowStart(win) {
    var m = /^(\d{4}-\d{2}-\d{2})/.exec(win || "");
    return m ? m[1] : null;
  }
  function windowEnd(win) {
    var m = /(\d{4}-\d{2}-\d{2})\s*$/.exec(win || "");
    return m ? m[1] : null;
  }

  // The headline changes between reveal steps; lock its height to the tallest variant so the
  // cards below never move.
  function lockHeadline(v, texts) {
    var hl = v.headline;
    if (!hl) return;
    var keep = hl.textContent, max = 0;
    texts.forEach(function (t) { hl.textContent = t; max = Math.max(max, hl.offsetHeight); });
    hl.textContent = keep;
    if (max) hl.style.minHeight = max + "px";
  }

  function monthRange(F, a, b) {
    if (!a || !b) return "";
    var ma = F.monthShort(a), mb = F.monthShort(b);
    if (a.slice(0, 4) === b.slice(0, 4)) ma = ma.replace(/\s*\d{4}$/, "");
    return ma + " bis " + mb;
  }

  function stand(ctx) {
    return "Stand " + ctx.value("meta.snapshot_label", "–");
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
      var K = ctx.kit, F = ctx.fmt, h = K.h;
      var vals = ctx.value("elf-titel.values", {}) || {};
      var start = windowStart(ctx.fact("elf-titel").window);
      var line = vals.titles_total == null ? "Das Schaufenster jedes Videos."
        : "Das Schaufenster jedes Videos: " + F.num(vals.titles_total) + " Titel und " + F.num(vals.thumbnails_total) +
          " Thumbnails für " + F.num(vals.videos_with_titles) + " Videos" + (start ? ", gesehen seit dem " + F.date(start) : "") + ".";
      var v = K.view(el, {});
      v.add(K.markdownCard({
        content: [
          h("h1", null, (Deck.PART_TITLES && Deck.PART_TITLES.thumbnails) || "05 Thumbnails & Titel"),
          h("p", { class: "muted" }, line),
        ],
      }), { span: 7 });
    },
  });

  // ---------- 41. Farbe: the thumbnail map, grey first, then in colour ----------

  // Draw the map points onto a canvas. pts: [[x, y, paletteIndex, channelIndex], …] in layout units.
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
      var p = pts[i];
      var c = colorOf(p);
      (groups[c] || (groups[c] = [])).push(i);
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
      if (opts.ring && opts.ring(c)) {
        g.globalAlpha = 1;
        g.lineWidth = opts.ringWidth;
        g.strokeStyle = opts.ring(c);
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
      var question = "Welche Farbe hat die Szene?";
      var finding = "Bei " + F.num(vals.channels_red_top) + " von " + F.num(vals.channels_min30) +
        " Kanälen ist Rot die häufigste Thumbnail-Farbe";

      var v = K.view(el, { headline: question, fill: true });
      lockHeadline(v, [question, finding]);
      var g = K.graphCard({
        header: "Thumbnail-Karte", icon: "image-multiple",
        context: "Ein Punkt je Thumbnail, n = " + F.num(f.n != null ? f.n : pts.length) +
          ". Ähnliche Bilder liegen beieinander, helle rechts. " + stand(ctx) + ".",
      });
      v.add(g, { span: 9, fill: true });

      // right column: the share of red (step 2), and the same question for the room
      // "häufigste Farbe" only counts for channels with enough thumbnails: the pipeline counts
      // them in values.channels_min30, so the qualifying channels are the ones with the most thumbnails.
      var qualified = (f.rows || []).slice().sort(function (a, b) { return b.thumbnails - a.thumbnails; })
        .slice(0, vals.channels_min30 != null ? vals.channels_min30 : (f.rows || []).length);
      var roomRows = qualified.filter(function (r) { return ctx.room.has(r.ch) && r.ch !== "fernbedient"; });
      var roomRed = roomRows.filter(function (r) { return r.top_colour === "rot"; }).length;
      var red = K.sensorCard({ name: "Rote Thumbnails", icon: "palette", value: F.share(vals.red_share),
        size: "hero", tone: "point", secondary: "aller Thumbnails" });
      var cards = [red];
      var roomCard = null;
      if (roomRows.length) {
        roomCard = K.sensorCard({ name: "Im Raum", icon: "account-group", value: F.num(roomRed), unit: "von " + F.num(roomRows.length),
          size: "xl", tone: "room", secondary: (roomRows.length === 1 ? "Kanal" : "Kanälen") + " mit Rot als häufigster Farbe" });
        cards.push(roomCard);
      }
      var side = K.stack(cards, { gap: "l" });
      v.add(side, { span: 3 });

      // the map: two canvases on top of each other, grey below, colour above (fades in)
      var holder = g.chartEl;
      holder.style.overflow = "hidden";
      var grey = document.createElement("canvas");
      var colour = document.createElement("canvas");
      [grey, colour].forEach(function (c) {
        c.style.position = "absolute";
        c.style.left = "0";
        c.style.top = "0";
        holder.appendChild(c);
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
        drawMap(grey, pts, box, function () { return restC; }, { k: k, r: r, alpha: 0.55 });
        // Very dark thumbnails would vanish on the dark card: they get a faint grey ring.
        var dark = {};
        drawMap(colour, pts, box, function (p) { return palette[p[2]] || restC; }, {
          k: k, r: r,
          ring: function (c) {
            if (!(c in dark)) dark[c] = luminance(c) < 48;
            return dark[c] ? "rgba(160,160,160,0.45)" : null;
          },
          ringWidth: Math.max(1, zoom * 0.5),
        });
      }
      el._parts = { v: v, colour: colour, grey: grey, red: red, roomCard: roomCard, question: question, finding: finding };
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      if (!p) return;
      var K = ctx.kit;
      p.v.headline.textContent = n >= 2 ? p.finding : p.question;
      K.reveal(p.colour, n >= 1);
      K.reveal(p.red, n >= 2);
      if (p.roomCard) K.reveal(p.roomCard, n >= 2);
    },
  });

  // ---------- 42. Gesichter: share of thumbnails with a face, creators in the room ----------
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
      // Who the headline is about: the creators in the room, or the whole scene if fewer than two are here.
      var group = present.length >= 2 ? present : all;
      var top = group[0], low = group[group.length - 1];
      var shown;
      if (present.length >= 2) {
        shown = present.length > 14 ? present.slice(0, 7).concat(present.slice(-7)) : present; // more rows get unreadable
      } else {
        var ends = all.slice(0, 6).concat(all.slice(-6));
        shown = all.filter(function (r) { return ends.indexOf(r) >= 0 || present.indexOf(r) >= 0; });
      }
      var headline = top
        ? "Bei " + ctx.title(top.ch) + " ist auf " + F.share(top.face_share) + " der Thumbnails ein Gesicht" +
          (low && low !== top ? ", bei " + ctx.title(low.ch) + " auf " + F.share(low.face_share) : "")
        : "Gesichter auf Thumbnails";
      var v = K.view(el, { headline: headline, fill: true });
      var n = all.reduce(function (s, r) { return s + (r.thumbnails || 0); }, 0);
      var cut = present.length >= 2 ? shown.length < present.length : shown.length < all.length;
      var g = K.graphCard({
        context: "Thumbnails mit erkanntem Gesicht, lange Videos, n = " + F.num(n) + (cut ? ", Ausschnitt der Rangliste" : "") +
          ". " + stand(ctx) + ".",
      });
      v.add(g, { span: 9, fill: true });
      var ref = f.values && f.values.face_share_long != null ? f.values.face_share_long * 100 : null;
      ctx.charts.bars(g.chartEl, {
        unit: "Anteil der Thumbnails mit Gesicht", room: ctx.room, labels: "all",
        rows: shown.map(function (r) {
          return { label: ctx.title(r.ch), key: r.ch, value: r.face_share * 100, color: r === top ? "point" : undefined };
        }),
        format: function (x) { return F.pct(x); },
        axisFormat: function (x) { return F.pct(x, { digits: 0 }); },
        max: 100, interval: 25,
        ref: ref != null ? { value: ref, label: "alle langen Videos " + F.pct(ref) } : undefined,
      });
    },
  });

  // ---------- 43. Elf Titel: simon42's baby video ----------
  Deck.slide({
    id: "elf-titel",
    title: "Elf Titel",
    part: "thumbnails",
    speaker: "linus",
    type: "schaufenster",
    minutes: 1.25,
    steps: 1,
    requires: ["simon42"],
    skip: function (ctx) { var f = ctx.fact(); return !f.rows || !f.rows.length; },
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, h = K.h;
      var f = ctx.fact();
      var vid = (f.values && f.values.video) || {};
      var rows = (f.rows || []).slice();
      var winner = rows.filter(function (r) { return r.is_current; })[0] ||
        rows.filter(function (r) { return r.title === vid.current_title; })[0] || null;
      var others = rows.filter(function (r) { return r !== winner; });
      var count = vid.titles != null ? vid.titles : rows.length;
      var who = ctx.title(vid.ch || "simon42");
      var question = "Wie viele Titel hatte dieses Video?";
      var finding = who + " hat für dieses Video " + F.num(count) + " Titel ausprobiert";

      var v = K.view(el, { headline: question });
      lockHeadline(v, [question, finding]);

      // the video: its title today. Step 1: the audience's choice, in the point colour.
      var since = winner ? "seit " + dm(F, winner.first_seen) : "";
      var seen = winner ? F.num(winner.observation_n) + "-mal gesehen" : "";
      var tile = K.tile({
        icon: "youtube", name: winner ? winner.title : vid.current_title || F.EMPTY,
        state: who + " · Video vom " + F.date(vid.published), color: "room",
      });
      v.add(tile, { span: 12 });

      // the other titles, in the order they appeared; faded in at step 1
      var list = h("div", { style: {
        display: "grid", gridTemplateColumns: "max-content minmax(0, 1fr) max-content",
        columnGap: "var(--ha-space-6)", rowGap: "var(--ha-space-1)", alignItems: "baseline",
        lineHeight: "var(--ha-line-height-condensed)",
      } });
      others.forEach(function (r) {
        var range = r.first_seen === r.last_seen ? dm(F, r.first_seen) : dm(F, r.first_seen) + "–" + dm(F, r.last_seen);
        list.appendChild(h("span", { style: { color: "var(--secondary-text-color)", fontVariantNumeric: "tabular-nums" } }, range));
        list.appendChild(h("span", { style: { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, r.title));
        list.appendChild(h("span", { style: { color: "var(--secondary-text-color)", textAlign: "right", fontVariantNumeric: "tabular-nums" } },
          F.num(r.observation_n) + "×"));
      });
      var start = windowStart(f.window);
      var card = K.graphCard({
        context: "Alle Titel, die die Datenkrake für das Video gesehen hat" + (start ? ", seit " + F.date(start) : "") +
          "; rechts: wie oft der Titel beim Abfragen auftauchte. " + stand(ctx) + ".",
      });
      card.chartEl.style.minHeight = "0";
      card.chartEl.appendChild(list);
      v.add(card, { span: 12 });

      el._parts = { v: v, tile: tile, card: card, question: question, finding: finding,
        before: who + " · Video vom " + F.date(vid.published),
        after: "Vom Publikum gewählt, über Klicks und Wiedergabezeit · " + [since, seen].filter(Boolean).join(" · ") };
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      if (!p) return;
      p.v.headline.textContent = n >= 1 ? p.finding : p.question;
      p.tile.setActive(true, n >= 1 ? "point" : "room");
      p.tile.setState(n >= 1 ? p.after : p.before);
      ctx.kit.reveal(p.card, n >= 1);
    },
  });

  // ---------- 44. Kein Rezept: question mark or not, the audience's choice ----------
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
      var headline = "Frage oder keine Frage? Das Publikum wählt " + F.num(x.question_won) + " zu " + F.num(x.no_question_won);
      var v = K.view(el, { headline: headline });
      var a = windowStart(f.window), b = windowEnd(f.window);
      var g = K.graphCard({
        header: "Titel-Duelle mit Fragezeichen", icon: "ab-testing", minHeight: "calc(190px * var(--deck-zoom))",
        context: F.num(duels) + " Duelle aus " + F.num(x.tests) + " Titel-Tests von " + F.num(x.channels) + " Kanälen" +
          (a && b ? ", " + monthRange(F, a, b) : "") + "; je Duell hatte genau ein Titel ein Fragezeichen.",
      });
      v.add(g, { span: 10 });
      // The axis runs to all duels, so "half" sits in the middle: that is the coin flip.
      var sc = ctx.charts.scale(duels, 5);
      ctx.charts.bars(g.chartEl, {
        unit: "Duelle, in denen das Publikum diesen Titel wählte", sort: "none", labels: "none",
        rows: [
          { label: "Titel mit Fragezeichen", value: x.question_won, color: "point" },
          { label: "Titel ohne Fragezeichen", value: x.no_question_won },
        ],
        format: F.num, axisFormat: F.num,
        max: sc.max, interval: sc.step,
        ref: { value: duels / 2, label: "Münzwurf" },
      });
    },
  });

  // ---------- 45. sowie: title words with an owner, one per creator in the room ----------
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
      var rows = inRoom.length ? inRoom : named.map(function (r) { return wordFor(r.ch); }).filter(Boolean);
      var score = function (r) { return r.count * r.share; };
      rows.sort(function (a, b) { return b.share - a.share || b.count - a.count; });
      // two cards of five rows fit under a two-line headline; more creators keep their strongest words
      if (rows.length > 10) rows = rows.slice().sort(function (a, b) { return score(b) - score(a); }).slice(0, 10)
        .sort(function (a, b) { return b.share - a.share || b.count - a.count; });
      // the headline word: „sowie“ when smartrev is here (or nobody is), else the strongest word in the room
      var lead = rows.filter(function (r) { return r.ch === "smartrev"; })[0] ||
        rows.slice().sort(function (a, b) { return score(b) - score(a); })[0];
      var headline = lead
        ? (lead.count === lead.total
          ? wordLabel(F, lead.word, lead.cand) + " steht in " + F.num(lead.total) + " Titeln, alle von " + ctx.title(lead.ch)
          : "Von " + F.num(lead.total) + " Titeln mit " + wordLabel(F, lead.word, lead.cand) + " sind " + F.num(lead.count) + " von " + ctx.title(lead.ch))
        : "Titelwörter mit Besitzer";
      if (lead) rows = [lead].concat(rows.filter(function (r) { return r !== lead; }));

      var v = K.view(el, { headline: headline });
      var mk = function (r) {
        var c = r === lead ? "point" : ctx.room.has(r.ch) ? "room" : "rest";
        return K.entityRow({ icon: "format-quote-close", color: c, name: wordLabel(F, r.word, r.cand),
          secondary: ctx.title(r.ch), state: F.num(r.count) + " von " + F.num(r.total) });
      };
      var half = rows.length > 6 ? Math.ceil(rows.length / 2) : rows.length;
      var left = rows.slice(0, half), right = rows.slice(half);
      v.add(K.entitiesCard({ rows: left.map(mk) }), { span: 6 });
      if (right.length) v.add(K.entitiesCard({ rows: right.map(mk) }), { span: 6 });
      v.add(K.markdownCard({ textOnly: true, content: h("p", { class: "muted" },
        "Rechts: Titel mit dem Wort bei diesem Kanal, von allen Titeln der " +
        F.num(ctx.value("meta.channels_visible", null)) + " Kanäle mit dem Wort. " + stand(ctx) + ".") }), { span: 12 });
    },
  });
})();
