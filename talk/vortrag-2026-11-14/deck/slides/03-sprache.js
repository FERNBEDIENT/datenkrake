/* 03-sprache: chapter 02 „Wie die Szene spricht“ (Jan), see GLIEDERUNG.md.
 * Every number comes from deck-data.json (facts.<slide-id>); everything that names or
 * counts creators in the room is computed from ctx.room at render time.
 * Colour rule (CONTRACT.md): a chart of creators in the room only is grey with the answer in
 * orange; a chart that mixes room and scene shows the room in blue and says so. */
(function () {
  "use strict";

  var SELF = "fernbedient";
  // „YAML“ per word only for channels with enough text (same rule as the pipeline's
  // yaml_top_per_word_min100k_words), so a short channel cannot win by chance.
  var YAML_MIN_WORDS = 100000;
  // Unit of the *_per_100k fields in deck-data.json.
  var PER_100K = 100000;
  // Rankings show at most this many rows (CONTRACT.md); more becomes a cut-out.
  var MAX_ROWS = 12;

  // ---------- small helpers ----------
  function stand(ctx) { return "Stand " + ctx.value("meta.snapshot_label", "–") + "."; }
  function nChannels(ctx) { return ctx.value("meta.channels_visible", 39); } // DUMMY fallback
  function present(ctx, key) { return key !== SELF && ctx.room.has(key); }
  function cap(w) { return w ? w.charAt(0).toUpperCase() + w.slice(1) : w; }
  function per100k(F) { return "je " + F.num(PER_100K); }
  function nIs(F, n) { return "n" + F.NBSP + "=" + F.NBSP + F.num(n); }
  function byKey(rows) {
    var o = {};
    (rows || []).forEach(function (r) { o[r.ch] = r; });
    return o;
  }
  // „blau: heute hier“ only when the chart mixes room and scene (CONTRACT.md)
  function colourNote(ctx, keys) {
    var mixed = keys.some(function (k) { return !present(ctx, k); }) && keys.some(function (k) { return present(ctx, k); });
    return mixed ? " Blau: heute hier." : "";
  }
  // Short lines inside a sensor card's secondary text.
  function setLines(card, lines) {
    var sec = card.querySelector(".sensor-secondary");
    if (!sec) { card.setSecondary(""); sec = card.querySelector(".sensor-secondary"); }
    sec.textContent = "";
    lines.filter(Boolean).forEach(function (l, i) {
      sec.appendChild(Kit.h("div", { style: { marginTop: i ? "var(--ha-space-1)" : null } }, l));
    });
  }
  function setTone(card, tone) {
    card.classList.toggle("tone-room", tone === "room");
    card.classList.toggle("tone-point", tone === "point");
  }
  // Set the headline and re-fit the charts of the slide, since a second headline line shrinks the grid.
  function setHeadline(el, ctx, headline, text) {
    if (headline.textContent === text) return;
    headline.textContent = text;
    ctx.charts.resizeIn(el);
  }
  // The automation row that flips on a reveal (the same idiom as `herzen`).
  function revealRow(K, name) {
    return K.entityRow({ icon: "robot", color: "active", name: name, secondary: "Automation", toggle: false });
  }
  function setRevealRow(row, on) {
    row.toggle.set(on);
    row.setSecondary(on ? "Gerade eben" : "Automation");
  }
  // Guess first: the same bars, all grey, without names, values or reference line (hide = true).
  function greyChart(ctx, inst, hide) {
    if (!inst || inst.isDisposed()) return;
    if (!inst._full) {
      var o = inst.getOption();
      inst._full = { data: o.series[0].data, labelColor: o.yAxis[0].axisLabel.color };
    }
    var full = inst._full;
    inst.setOption({
      yAxis: { axisLabel: { color: hide ? "transparent" : full.labelColor } },
      series: [{
        data: full.data.map(function (d) {
          return hide ? Object.assign({}, d, { itemStyle: Object.assign({}, d.itemStyle, { color: ctx.color.rest }),
            label: Object.assign({}, d.label, { show: false }) }) : d;
        }),
        markLine: { lineStyle: { opacity: hide ? 0 : 1 }, label: { show: !hide } },
      }],
    });
  }
  // At most `max` rows: the rows in `must` stay, the rest are filled from the top of `ranked`.
  function cutRows(ranked, must, max) {
    var keep = ranked.filter(function (r) { return must.indexOf(r.ch) >= 0; });
    ranked.forEach(function (r) { if (keep.length < max && keep.indexOf(r) < 0) keep.push(r); });
    return ranked.filter(function (r) { return keep.indexOf(r) >= 0; });
  }

  // HA picture card (hui-picture-card): the image fills the card edge to edge. The kit has no
  // picture card, so it is a kit card with absolutely placed images; extra images stack on top
  // for a crossfade.
  function pictureCard(K, images) {
    var card = K.card({});
    card.style.overflow = "hidden";
    card.style.height = "100%";
    card.imgs = images.map(function (im) {
      var img = K.h("img", { src: im.src, alt: im.alt || "", draggable: "false",
        style: { position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: im.fit || "cover", objectPosition: im.position || "50% 50%" } });
      card.appendChild(img);
      return img;
    });
    return card;
  }

  // =====================================================================
  // 17 · Kapitel 02: the view header, as HA shows it (no card)
  // =====================================================================
  Deck.slide({
    id: "kapitel-sprache",
    title: "Kapitel 02: Wie die Szene spricht",
    part: "sprache",
    speaker: "jan",
    type: "kapitel",
    minutes: 0.25,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var v = ctx.fact().values || {};
      var title = ((Deck.PART_TITLES && Deck.PART_TITLES.sprache) || "Wie die Szene spricht").replace(/^\d+\s+/, "");
      var badges = [K.personBadge({ name: "Jan", stateText: "spricht", size: "l", showState: true })];
      if (v.words != null) badges.push(K.badge({ icon: "text-long", label: "Wörter", content: F.short(v.words), size: "l" }));
      if (v.transcripts != null) badges.push(K.badge({ icon: "text-box-outline", label: "Transkripte", content: F.short(v.transcripts), size: "l" }));
      badges.push(K.badge({ icon: "youtube", label: "Kanäle", content: F.num(nChannels(ctx)), size: "l" }));
      K.view(el, {
        headline: title,
        // "Halbe Bibel" is a meme; the Luther Bible 1912 counted with the transcript word rule
        subtitle: v.bibles != null ? "Halbe Bibel? Nein, " + F.plural(v.bibles, "Bibel", "Bibeln", F.rate) + "." : null,
        badges: badges,
      });
    },
  });

  // =====================================================================
  // 18 · „einfach“ (guess first)
  // =====================================================================
  var EINFACH_Q = "Welches Wort fällt in den meisten Videos?";
  Deck.slide({
    id: "einfach",
    title: "„einfach“",
    part: "sprache",
    speaker: "jan",
    type: "zusammenhang",
    minutes: 0.75,
    steps: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      // direct count in all transcripts (the kiosk lists cut each channel to 40 words)
      var rows = (fact.rows_direct || fact.rows || []).slice(0, 6);
      var top = rows[0] || {};
      var n = fact.n;
      var total = nChannels(ctx);
      var view = K.view(el, { headline: EINFACH_Q, fill: true, layout: "8+4" });
      var g = K.graphCard({
        context: "Anteil der Videos, in denen das Wort fällt, ohne die Füll- und Stoppwörter der Kiosk-Liste; " +
          nIs(F, n) + " Videos mit Transkript. " + stand(ctx) });
      view.add(g, { fill: true });
      var row = revealRow(K, "Auflösen");
      var sensor = K.sensorCard({ name: "Lieblingswort der Szene", icon: "format-quote-close", value: "Unbekannt", size: "xl", secondary: "" });
      view.add(K.stack([K.entitiesCard({ rows: [row] }), sensor], { gap: "l" }));
      el._chart = ctx.charts.bars(g.chartEl, {
        unit: "Anteil der Videos", sort: "none", max: 100, ticks: 4,
        format: function (x) { return F.pct(x); }, axisFormat: function (x) { return F.pct(x); },
        rows: rows.map(function (r, i) {
          return { label: F.quote(r.word), value: r.share * 100, color: i === 0 ? "point" : null };
        }),
      });
      el._p = {
        view: view, sensor: sensor, row: row,
        answer: "In " + F.share(top.share) + " aller Videos fällt das Wort " + F.quote(top.word),
        word: F.quote(top.word),
        lines0: [F.num(n) + " Videos mit Transkript"],
        lines1: [top.channels === total ? "fällt bei allen " + F.num(total) + " Kanälen"
          : "fällt bei " + F.num(top.channels) + " von " + F.num(total) + " Kanälen"],
      };
    },
    step: function (el, ctx, n) {
      var p = el._p;
      setHeadline(el, ctx, p.view.headline, n >= 1 ? p.answer : EINFACH_Q);
      greyChart(ctx, el._chart, n < 1);
      setRevealRow(p.row, n >= 1);
      p.sensor.setValue(n >= 1 ? p.word : "Unbekannt");
      setTone(p.sensor, n >= 1 ? "point" : null);
      setLines(p.sensor, n >= 1 ? p.lines1 : p.lines0);
    },
  });

  // =====================================================================
  // 19 · Tempo (guess first, dynamic)
  // =====================================================================
  var TEMPO_Q = "Wer von euch redet am schnellsten?";
  // The headline and the one or two names it is about (both orange).
  function tempoStory(ctx) {
    var F = ctx.fmt;
    var fact = ctx.fact("tempo");
    var v = fact.values || {};
    var rows = fact.rows || [];
    var jp = "jan_poertner", sr = "smartrev";
    var factor = v.jan_poertner_wpm ? v.jan_poertner_075 / v.jan_poertner_wpm : null;
    var here = rows.filter(function (r) { return present(ctx, r.ch); });
    if (present(ctx, jp) && present(ctx, sr) && factor && v.jan_poertner_075 > v.smartrev_wpm && here[0] && here[0].ch === jp) {
      return { headline: ctx.title(jp) + " auf " + F.dec(factor, 2) + "× ist immer noch schneller als " + ctx.title(sr),
        answer: jp, other: sr, pointe: true };
    }
    if (here.length >= 2) {
      var a = here[0], b = here[here.length - 1];
      return { headline: ctx.title(a.ch) + " redet " + F.rate(a.wpm / b.wpm) + "-mal so schnell wie " + ctx.title(b.ch),
        answer: a.ch, other: b.ch };
    }
    if (here.length === 1) {
      return { headline: "Von euch redet " + ctx.title(here[0].ch) + " am schnellsten", answer: here[0].ch, other: null };
    }
    var f = rows.find(function (r) { return r.ch === v.fastest; }), s = rows.find(function (r) { return r.ch === v.slowest; });
    if (!f || !s || !s.wpm) return { headline: "So schnell redet die Szene", answer: v.fastest, other: null };
    return { headline: ctx.title(f.ch) + " redet " + F.rate(f.wpm / s.wpm) + "-mal so schnell wie " + ctx.title(s.ch),
      answer: f.ch, other: s.ch };
  }

  Deck.slide({
    id: "tempo",
    title: "Tempo",
    part: "sprache",
    speaker: "jan",
    type: "zusammenhang",
    minutes: 1.25,
    steps: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var v = fact.values || {};
      var rows = fact.rows || [];
      var story = tempoStory(ctx);
      var here = rows.filter(function (r) { return present(ctx, r.ch); });
      var record = rows.find(function (r) { return r.ch === v.fastest; });
      // the room, cut to the fastest plus the names from the headline; the scene's fastest channel as a grey bar
      var ranked = here.length ? here.slice() : rows.filter(function (r) { return r.ch !== SELF; });
      var withRecord = record && ranked.indexOf(record) < 0;
      // a two-line headline (long names in the fallback) leaves room for two rows less
      var maxRows = story.headline.length > 60 ? MAX_ROWS - 2 : MAX_ROWS;
      var shown = cutRows(ranked, [story.answer, story.other], withRecord ? maxRows - 1 : maxRows);
      if (withRecord) shown = [record].concat(shown);
      var shownHere = shown.filter(function (r) { return present(ctx, r.ch); }).length;

      var view = K.view(el, { headline: TEMPO_Q, fill: true, layout: "8+4" });
      var what = here.length
        ? (shownHere < here.length ? F.num(shownHere) + " von " + F.num(here.length) + " Kanälen im Raum" : "alle " + F.num(here.length) + " Kanäle im Raum")
        : "eine Auswahl der Szene";
      var g = K.graphCard({
        context: "Mittel je Kanal über " + F.num(fact.n) + " Videos mit Transkript; " + what +
          (withRecord && here.length ? ", dazu " + ctx.title(record.ch) + ", der schnellste der Szene" : "") + ". " + stand(ctx) +
          (here.length ? colourNote(ctx, shown.map(function (r) { return r.ch; })) || " Nur Kanäle im Raum." : "") });
      view.add(g, { fill: true });
      var factor = v.jan_poertner_wpm ? v.jan_poertner_075 / v.jan_poertner_wpm : null;
      var jpHere = present(ctx, "jan_poertner") && factor;
      el._chart = ctx.charts.bars(g.chartEl, {
        unit: "Wörter pro Minute", room: ctx.room, sort: "desc", format: F.short, labels: "none",
        rows: shown.map(function (r) {
          var hi = r.ch === story.answer || r.ch === story.other;
          return { label: ctx.title(r.ch), key: r.ch, value: r.wpm, color: hi ? "point" : null, showLabel: hi || r === record };
        }),
        ref: jpHere ? { value: v.jan_poertner_075, label: ctx.title("jan_poertner") + " × " + F.dec(factor, 2) + " = " + F.short(v.jan_poertner_075) } : undefined,
      });

      var row = revealRow(K, "Rangliste zeigen");
      var sensor;
      if (story.pointe) {
        sensor = K.sensorCard({ name: ctx.title("jan_poertner") + " auf " + F.dec(factor, 2) + "×", icon: "speedometer",
          value: F.short(v.jan_poertner_075), unit: "Wörter pro Minute", size: "l",
          secondary: ctx.title("smartrev") + ": " + F.short(v.smartrev_wpm) });
      } else {
        var a = rows.find(function (r) { return r.ch === story.answer; });
        sensor = a ? K.sensorCard({ name: here.length ? "Am schnellsten im Raum" : "Am schnellsten", icon: "speedometer",
          value: F.short(a.wpm), unit: "Wörter pro Minute", size: "l", secondary: ctx.title(a.ch) }) : null;
      }
      view.add(K.stack([K.entitiesCard({ rows: [row] }), sensor].filter(Boolean), { gap: "l" }));
      el._p = { view: view, row: row, sensor: sensor, answer: story.headline };
    },
    step: function (el, ctx, n) {
      var p = el._p;
      setHeadline(el, ctx, p.view.headline, n >= 1 ? p.answer : TEMPO_Q);
      greyChart(ctx, el._chart, n < 1);
      setRevealRow(p.row, n >= 1);
      if (p.sensor) ctx.kit.reveal(p.sensor, n >= 1);
    },
  });

  // =====================================================================
  // 20 · Füllwörter (signature words within one caption generation)
  // =====================================================================
  Deck.slide({
    id: "fuellwoerter",
    title: "Füllwörter",
    part: "sprache",
    speaker: "jan",
    type: "schaufenster",
    minutes: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var v = fact.values || {};
      var rr = v.robust_record || {};
      // `robust`: each channel's word in the caption generation where it has more words
      var robust = (fact.robust || []).filter(function (r) { return r.word && r.ratio > 1 && r.ch !== SELF; })
        .sort(function (a, b) { return b.ratio - a.ratio; });
      var here = robust.filter(function (r) { return present(ctx, r.ch); });
      var useRoom = here.length >= 3;
      var ranked = useRoom ? here : robust;
      var rows = ranked.slice(0, MAX_ROWS);
      var lead = useRoom ? here[0] : robust.find(function (r) { return r.ch === rr.ch; }) || robust[0];
      var headline = lead
        ? ctx.title(lead.ch) + " sagt " + F.quote(lead.word) + " " + F.rate(lead.ratio) + "-mal so oft wie die Szene"
        : "Jeder hat sein Füllwort";
      var view = K.view(el, { headline: headline, fill: true, layout: "12" });

      var year = v.regime_split_year;
      var capsFactor = rr.aeh_rate_to_2024 ? rr.aeh_rate_from_2025 / rr.aeh_rate_to_2024 : null;
      var caps = year && capsFactor
        ? ", nur innerhalb gleicher Untertitel verglichen (YouTube schreibt „äh“ und „ähm“ für Uploads ab " + year + " " + F.rate(capsFactor) + "-mal so oft aus)"
        : "";
      var inRoom = (fact.robust || []).filter(function (r) { return present(ctx, r.ch); }).length;
      var what = useRoom
        ? "nur Kanäle im Raum" + (rows.length < inRoom ? ", die " + F.num(rows.length) + " deutlichsten von " + F.num(inRoom) : "")
        : "die " + F.num(rows.length) + " deutlichsten Kanäle der Szene";
      var g = K.graphCard({
        context: "Je Kanal das Füllwort (aus " + F.num((fact.scene || []).length) + "), das er öfter sagt als die Szene" + caps +
          "; " + what + ", " + F.short(fact.n) + " Wörter. " + stand(ctx) +
          (useRoom ? "" : colourNote(ctx, rows.map(function (r) { return r.ch; }))) });
      view.add(g, { fill: true });
      ctx.charts.bars(g.chartEl, {
        unit: "so oft wie die Szene", room: ctx.room, sort: "none",
        format: function (x) { return F.factor(x); }, axisFormat: function (x) { return F.num(x) + "×"; },
        ref: { value: 1, label: "Schnitt der Szene" },
        rows: rows.map(function (r) {
          var hi = lead && r.ch === lead.ch;
          return { label: ctx.title(r.ch), key: r.ch, value: r.ratio, color: hi ? "point" : null, showLabel: true,
            labelText: F.quote(r.word) + (hi ? " " + F.factor(r.ratio) : "") };
        }),
      });
    },
  });

  // =====================================================================
  // 21 · Längste Wörter (reveal: the record)
  // =====================================================================
  var LAENGSTE_Q = "Das längste Wort, das ihr je gesagt habt";
  Deck.slide({
    id: "laengste-woerter",
    title: "Längste Wörter",
    part: "sprache",
    speaker: "jan",
    type: "schaufenster",
    minutes: 0.75,
    steps: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var v = fact.values || {};
      var recCh = v.record_ch;
      var order = function (a, b) { return b.len - a.len || ctx.title(a.ch).localeCompare(ctx.title(b.ch), "de"); };
      var all = (fact.rows || []).filter(function (r) { return r.ch !== SELF; }).sort(order);
      var here = all.filter(function (r) { return present(ctx, r.ch); });
      var useRoom = here.length >= 3;
      var ranked = useRoom ? here : all;
      var rec = all.find(function (r) { return r.ch === recCh; });
      var withRecord = rec && ranked.indexOf(rec) < 0;
      var rows = cutRows(ranked, [recCh], withRecord ? MAX_ROWS - 1 : MAX_ROWS);
      if (withRecord) rows = [rec].concat(rows);
      var keys = rows.map(function (r) { return r.ch; });
      var shownHere = rows.filter(function (r) { return present(ctx, r.ch); }).length;
      var what = useRoom
        ? (shownHere < here.length ? "die " + F.num(shownHere) + " längsten von " + F.num(here.length) + " Kanälen im Raum" : "alle Kanäle im Raum") +
          (withRecord ? " und der Rekord der Szene" : "")
        : "die " + F.num(rows.length) + " längsten der Szene";
      var view = K.view(el, { headline: LAENGSTE_Q, fill: true, layout: "12" });
      var g = K.graphCard({
        context: "Je Kanal das längste Wort ohne Bindestrich und Ziffern, wie im automatischen Transkript (Hörfehler inklusive); " +
          what + ", " + F.num(fact.n) + " Videos. " + stand(ctx) + (colourNote(ctx, keys) || (useRoom ? " Nur Kanäle im Raum." : "")) });
      view.add(g, { fill: true });
      var recIndex = -1;
      var chartRows = rows.map(function (r, i) {
        if (r.ch === recCh) recIndex = i;
        return { label: ctx.title(r.ch), key: r.ch, value: r.len, labelText: cap(r.word), showLabel: true,
          color: r.ch === recCh ? "point" : null };
      });
      el._chart = ctx.charts.bars(g.chartEl, { unit: "Buchstaben", sort: "none", rows: chartRows, ticks: 4, room: ctx.room });
      el._p = {
        view: view, recIndex: recIndex,
        recWord: v.record_word ? cap(v.record_word) : null,
        answer: v.record_word ? "Den Rekord hält " + ctx.title(recCh) + " mit " + F.num(v.record_len) + " Buchstaben" : LAENGSTE_Q,
      };
    },
    step: function (el, ctx, n) {
      var p = el._p;
      setHeadline(el, ctx, p.view.headline, n >= 1 ? p.answer : LAENGSTE_Q);
      if (!el._chart || p.recIndex < 0) return;
      var data = el._chart.getOption().series[0].data;
      var d = data[p.recIndex];
      d.itemStyle.color = n >= 1 ? ctx.color.point : ctx.color.rest;
      d.label.formatter = n >= 1 ? p.recWord : "?";
      el._chart.setOption({ series: [{ data: data }] });
    },
  });

  // =====================================================================
  // 22 · Wörter mit Besitzer (reveal: who says it, and who never says „YAML“)
  // =====================================================================
  Deck.slide({
    id: "besitzer",
    title: "Wörter mit Besitzer",
    part: "sprache",
    speaker: "jan",
    type: "schaufenster",
    minutes: 0.75,
    steps: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var v = fact.values || {};
      var by = byKey(fact.rows);
      var view = K.view(el, { headline: "Manche Wörter gehören einer einzigen Person", layout: "4+4+4" });
      var cards = [];

      // „offenbar“, 530-mal gesagt · 508 davon · von Spiel und Zeug
      function ownerCard(word, owner, count, total) {
        var o = by[owner] || {};
        var c = K.sensorCard({ name: F.quote(word) + ", " + F.short(v[total]) + "-mal gesagt", value: F.num(o[count]), unit: "davon",
          size: "hero", secondary: "" });
        cards.push({ card: c, ask: ["Wer?"], who: ["von " + ctx.title(owner)] });
        view.add(c, { fill: true });
      }
      if (v.offenbar_owner) ownerCard("offenbar", v.offenbar_owner, "offenbar", "offenbar_total");
      if (v.daeumchen_owner) ownerCard("Däumchen", v.daeumchen_owner, "daeumchen", "daeumchen_total");

      // „YAML“: the owner of „offenbar“ never says it; who says it most per word (in the room if possible)
      var rows = (fact.rows || []).filter(function (r) { return r.ch !== SELF && r.words >= YAML_MIN_WORDS && r.yaml > 0; })
        .sort(function (a, b) { return b.yaml_per_100k - a.yaml_per_100k; });
      var sceneTop = v.yaml_top_per_word_min100k_words || (rows[0] && rows[0].ch);
      var roomTop = rows.find(function (r) { return present(ctx, r.ch); });
      var topText = present(ctx, sceneTop) || !roomTop
        ? "am häufigsten: " + ctx.title(sceneTop)
        : "am häufigsten im Raum: " + ctx.title(roomTop.ch);
      var never = by[v.offenbar_owner];
      if (never && never.yaml === 0) {
        var y = K.sensorCard({ name: "„YAML“, " + F.short(v.yaml_total) + "-mal gesagt", value: F.num(never.yaml), unit: "davon", size: "hero", secondary: "" });
        cards.push({ card: y, ask: ["Wer sagt es nie?"],
          who: ["von " + ctx.title(v.offenbar_owner) + ", in " + F.short(never.words) + " Wörtern", topText] });
        view.add(y, { fill: true });
      } else if (sceneTop && by[sceneTop]) {
        var t = by[sceneTop];
        var y2 = K.sensorCard({ name: "„YAML“, " + F.short(v.yaml_total) + "-mal gesagt", value: F.rate(t.yaml_per_100k),
          unit: per100k(F) + " Wörter", size: "hero", secondary: "" });
        cards.push({ card: y2, ask: ["Wer sagt es am häufigsten?"], who: ["bei " + ctx.title(sceneTop)] });
        view.add(y2, { fill: true });
      }
      // context line in a card of its own under the three numbers
      var videos = (fact.rows || []).reduce(function (s, r) { return s + (r.videos || 0); }, 0);
      var spelling = (fact.yaml_spellings || [])[0];
      view.add(K.card({ class: "ha-graph", content: K.h("div", { class: "context", style: { marginTop: "0" } },
        "Nennungen in den Transkripten der " + F.num(nChannels(ctx)) + " Kanäle (" + F.num(videos) +
        " Videos, " + F.short(fact.n) + " Wörter, meist automatische Untertitel); „YAML“ in allen Schreibweisen der Untertitel" +
        (spelling ? ", meist " + F.quote(cap(spelling.spelling)) : "") + ". " + stand(ctx)) }), { span: 12 });
      el._cards = cards;
    },
    step: function (el, ctx, n) {
      (el._cards || []).forEach(function (c) { setLines(c.card, n >= 1 ? c.who : c.ask); });
    },
  });

  // =====================================================================
  // 23 · KI
  // =====================================================================
  Deck.slide({
    id: "ki",
    title: "KI",
    part: "sprache",
    speaker: "jan",
    type: "zusammenhang",
    minutes: 0.75,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var v = fact.values || {};
      var series = fact.series || [];
      var gptDate = v.chatgpt_release_date || v.chatgpt_release;
      var gptYear = gptDate ? Number(String(gptDate).slice(0, 4)) : null;
      var before = series.find(function (s) { return s.year === gptYear - 1; }) || {};
      var last = series[series.length - 1] || {};
      var headline = before.words_per_ki && last.words_per_ki
        ? before.year + " fiel „KI“ alle " + F.short(before.words_per_ki) + " Wörter, " + last.year + " schon alle " + F.short(last.words_per_ki)
        : "„KI“ fällt jedes Jahr öfter";
      var view = K.view(el, { headline: headline, fill: true, layout: "12" });
      var g = K.graphCard({ header: "„KI“ in den Transkripten",
        context: "„KI“ (auch in Wörtern wie „KI-Assistent“) und „künstliche Intelligenz“, gesprochen, " + per100k(F) +
          " Wörter nach Upload-Jahr, ohne Fehltreffer wie „KiKa“; " + F.short(fact.n) + " Wörter. " + stand(ctx) });
      view.add(g, { fill: true });
      var muted = ctx.color.muted;
      var z = parseFloat(getComputedStyle(g.chartEl).getPropertyValue("--deck-zoom")) || 2;
      ctx.charts.line(g.chartEl, {
        x: { type: "category", data: series.map(function (s) { return String(s.year); }),
          partial: "bis " + F.dayMonth(ctx.value("meta.snapshot_utc", null)) },
        y: { unit: "Nennungen " + per100k(F) + " Wörter", format: F.short },
        marks: gptYear ? [{ x: String(gptYear), label: "ChatGPT, " + F.monthShort(gptDate) }] : [],
        series: [{ name: "„KI“", color: "point", markers: true,
          data: series.map(function (s) {
            // the year before ChatGPT carries the first number of the headline
            return s === before && s.words_per_ki
              ? { value: s.ki_per_100k, label: { show: true, position: "top", distance: 10 * z, color: muted, fontSize: 14 * z,
                  formatter: "alle " + F.short(s.words_per_ki) + " Wörter" } }
              : s.ki_per_100k;
          }),
          endLabelText: last.words_per_ki ? F.rate(last.ki_per_100k) + ", also alle " + F.short(last.words_per_ki) + " Wörter" : null }],
      });
    },
  });

  // =====================================================================
  // 24 · Wörter-Karte (Schaufenster: the whole map, then one island per click, bottom to top)
  // =====================================================================
  // The cut-outs come from scripts/crop_woerterkarte.py (vacuum robots) and
  // scripts/crop_woerterkarte_inseln.py (the others and the overview with all frames; it also
  // checks that no hidden channel or unknown name is readable). [image, title, line 1, line 2]
  var ISLANDS = [
    ["woerter-saugroboter.jpg", "Die Saugroboter-Insel",
      "Roborock, Dreame und Ecovacs, dazu wischen, saugen und Station.",
      "Sie liegt ganz unten am Rand und hat ihren eigenen Wortschatz."],
    ["woerter-schloss.jpg", "Die Schloss-Insel",
      "Nuki und SwitchBot, dazu Schloss, Schlüssel, Haustür und Fenster.",
      "Sie liegt mitten auf der Karte, direkt unter Zigbee und Apple, und ist eine eigene Gruppe."],
    ["woerter-gaming.jpg", "Gaming im Linux-Viertel",
      "Steam, Gaming, Zocken, Nvidia und Konsole liegen mitten zwischen Linux, Windows, Proxmox und Docker.",
      "Sie gehören zur selben Gruppe, und Gaming hängt direkt an Steam und Linux."],
    ["woerter-lob.jpg", "Die Lob-Ecke",
      "Informativ, unterhaltsam, sympathisch, lustig, hilfreich und Humor.",
      "Sie liegt ganz oben am Rand der Home-Assistant-Gruppe, und am engsten hängen informativ und unterhaltsam zusammen."],
  ];
  Deck.slide({
    id: "woerterkarte",
    title: "Wörter-Karte",
    part: "sprache",
    speaker: "jan",
    type: "schaufenster",
    minutes: 1.75,
    steps: ISLANDS.length,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var view = K.view(el, { headline: "Wörter, die oft zusammen fallen, liegen nah beieinander", fill: true, layout: "8+4" });
      // the overview carries one orange frame per island; blocked labels are blurred in it
      // the overview is shown whole (its frames touch the top and bottom edge), on the map's own
      // background (#101010) so the strips left and right blend in
      var pic = pictureCard(K, [{ src: "assets/karten/woerter-gesamt-breit-inseln.jpg", alt: "Wörter-Karte, ganze Szene, vier Ausschnitte orange umrandet", fit: "contain" }]
        .concat(ISLANDS.map(function (i) { return { src: "assets/karten/" + i[0], alt: "Wörter-Karte, Ausschnitt: " + i[1] }; })));
      pic.style.background = "#101010";
      view.add(pic, { fill: true });
      var mapDate = ctx.value("woerterkarte.values.map_date", null);
      var context = "Wörter-Karte" + (mapDate ? " vom " + F.date(mapDate) : "") +
        " aus allen damals erfassten Kanälen; Wörter aus Titeln, Untertiteln und Kommentaren.";
      var legend = K.markdownCard({
        content: [
          K.h("h2", null, "So liest man die Karte"),
          K.h("p", null, "Jeder Punkt ist ein Wort."),
          K.h("p", null, "Je größer, desto öfter fällt es."),
          K.h("p", null, "Die Farbe zeigt die Gruppe."),
          K.h("p", null, "Orange umrandet sind die Ausschnitte, die wir gleich vergrößern."),
          K.h("p", { class: "muted" }, context),
        ],
      });
      var islands = ISLANDS.map(function (i) {
        var c = K.markdownCard({ content: [K.h("h2", null, i[1]), K.h("p", null, i[2]), K.h("p", null, i[3]), K.h("p", { class: "muted" }, context)] });
        c.style.position = "absolute";
        c.style.inset = "0 0 auto 0";
        return c;
      });
      view.add(K.h("div", { style: { position: "relative" } }, [legend].concat(islands)));
      el._p = { pic: pic, legend: legend, islands: islands };
    },
    step: function (el, ctx, n) {
      var p = el._p;
      p.pic.imgs.forEach(function (img, i) { if (i > 0) ctx.kit.reveal(img, n >= i); });
      ctx.kit.reveal(p.legend, n === 0);
      p.islands.forEach(function (c, i) { ctx.kit.reveal(c, n === i + 1); });
    },
  });

  // =====================================================================
  // 25 · Ciao
  // =====================================================================
  Deck.slide({
    id: "ciao",
    title: "Ciao",
    part: "sprache",
    speaker: "jan",
    type: "zusammenhang",
    minutes: 0.75,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var v = fact.values || {};
      var rows = fact.rows || [];
      var both = rows.find(function (r) { return r.id === "ciao"; }) || {};   // „Ciao“ oder „Tschüss“
      var series = fact.series_peak || [];
      var end = v.end_vs_peak;
      var first = both.share != null && both.share >= 0.45 && both.share < 0.55
        ? "Jedes zweite Video endet mit Ciao oder Tschüss"
        : F.share(both.share) + " der Videos enden mit Ciao oder Tschüss";
      var second = end != null && end < 0.2 ? "gehört wird es kaum" : "gehört wird es von " + F.share(end);
      var view = K.view(el, { headline: first + ", aber " + second, fill: true, layout: "8+4" });

      var g = K.graphCard({ header: "YouTubes „Meistgesehen“-Kurve",
        context: "Je Video relativ zu seiner meistgesehenen Stelle " +
          (v.peak_from_segment_index != null && series.length
            ? "ab " + F.pct(v.peak_from_segment_index * 100 / series.length, { digits: 0 }) + " der Laufzeit"
            : "nach dem Videostart") +
          ", gemittelt über " + F.num(v.heatmap_videos_peak || v.heatmap_videos) +
          " lange Videos ohne lange Livestreams; keine Zuschauerzahl. " + stand(ctx) });
      view.add(g, { fill: true });
      var z = parseFloat(getComputedStyle(g.chartEl).getPropertyValue("--deck-zoom")) || 2;
      var data = series.map(function (s) { return [s.segment + 0.5, s.mean_rel_peak * 100]; });
      var lastPt = series.length ? [series[series.length - 1].segment + 0.5, series[series.length - 1].mean_rel_peak * 100] : null;
      var inst = ctx.charts.line(g.chartEl, {
        x: { type: "value", min: 0, max: 100, interval: 25, unit: "Laufzeit des Videos", format: function (x) { return F.pct(x); } },
        y: { unit: "meistgesehene Stelle = 100 %", min: 0, max: 100, interval: 25, format: function (x) { return F.pct(x); } },
        series: [{ name: "Meistgesehen", color: "rest", data: data, endLabelText: "hier: Ciao, " + F.share(end) + " der Spitze" }],
      });
      if (inst && lastPt) {
        inst.setOption({ series: [{}, { type: "scatter", data: [lastPt], symbolSize: 12 * z, z: 4, silent: true,
          itemStyle: { color: ctx.color.point, opacity: 1, borderColor: ctx.charts.color("card"), borderWidth: 2 * z } },
        { type: "scatter", data: [data[0]], symbolSize: 0, z: 4, silent: true,
          label: { show: true, opacity: 1, position: "right", distance: 8 * z, color: ctx.color.muted, fontSize: 12 * z, formatter: "Videostart" } }] });
      }

      // the headline's share, and the „Ciao“ record among the creators in the room („Ciao“ alone)
      var only = rows.find(function (r) { return r.id === "ciao_allein"; }) || {};
      var side = [K.sensorCard({ name: "Ciao oder Tschüss", icon: "hand-wave", value: F.share(both.share), size: "xl",
        secondary: "am Ende der " + F.num(fact.n) + " langen Videos; nur „Ciao“: " + F.share(only.share != null ? only.share : v.ciao_only_share) })];
      var chans = (fact.by_channel || []).filter(function (r) { return r.ch !== SELF && r.ciao_only_share != null; })
        .sort(function (a, b) { return b.ciao_only_share - a.ciao_only_share; });
      var hereTop = chans.find(function (r) { return present(ctx, r.ch); });
      var rec = hereTop || chans[0];
      if (rec) {
        side.push(K.sensorCard({ name: hereTop ? "„Ciao“-Rekord im Raum" : "„Ciao“-Rekord", icon: "trophy-outline",
          value: F.share(rec.ciao_only_share), size: "xl",
          secondary: ctx.title(rec.ch) + ", nur „Ciao“, " + F.num(rec.videos) + " lange Videos" }));
      }
      view.add(K.stack(side, { gap: "l" }));
    },
  });
})();
