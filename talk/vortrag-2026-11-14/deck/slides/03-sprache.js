/* 03-sprache: chapter 02 „Wie die Szene spricht“ (Jan), see GLIEDERUNG.md.
 * Every number comes from deck-data.json (facts.<slide-id>); everything that names or
 * counts creators in the room is computed from ctx.room at render time. */
(function () {
  "use strict";

  var SELF = "fernbedient";
  // The Wörter-Karte is a finished render of the keyword graph from the 12.09.2026 snapshot
  // (analysis/woerter-karte). Its date belongs to the asset, not to deck-data.json.
  var MAP_DATE = "2026-09-12";
  // „YAML“ per word only for channels with enough text (same rule as the pipeline's
  // yaml_top_per_word_min100k_words), so a short channel cannot win by chance.
  var YAML_MIN_WORDS = 100000;
  // Category labels of the dense bar charts (15 to 17 creators): 12 HA px instead of 14, so a
  // full room still fits one card. Value labels keep the kit size.
  var DENSE_LABEL = 24;
  // Unit of the *_per_100k fields in deck-data.json.
  var PER_100K = 100000;
  function per100k(F) { return "je " + F.num(PER_100K); }

  // ---------- small helpers ----------
  function stand(ctx) { return ctx.value("meta.snapshot_label", "–"); }
  function present(ctx, key) { return key !== SELF && ctx.room.has(key); }
  function cap(w) { return w ? w.charAt(0).toUpperCase() + w.slice(1) : w; }
  function byKey(rows) {
    var o = {};
    (rows || []).forEach(function (r) { o[r.ch] = r; });
    return o;
  }
  // Two short lines inside a sensor card's secondary text.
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
  function setIconColor(card, c) {
    if (c) card.style.setProperty("--sensor-color", c);
    else card.style.removeProperty("--sensor-color");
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
        style: { position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover", objectPosition: im.position || "50% 50%" } });
      card.appendChild(img);
      return img;
    });
    return card;
  }

  // =====================================================================
  // 17 · Kapitel 02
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
      var lines = [];
      if (v.words != null && v.transcripts != null) {
        lines.push(F.short(v.words) + " Wörter aus " + F.num(v.transcripts) + " Transkripten.");
      }
      if (v.books != null) lines.push("So viel wie " + F.rate(v.books) + "-mal „Krieg und Frieden“.");
      var view = K.view(el, {});
      view.add(K.markdownCard({
        content: [
          K.h("h1", null, (Deck.PART_TITLES && Deck.PART_TITLES.sprache) || "02 Wie die Szene spricht"),
          lines.map(function (l) { return K.h("p", { class: "muted" }, l); }),
        ],
      }), { span: 7 });
    },
  });

  // =====================================================================
  // 18 · „einfach“ (guess first)
  // =====================================================================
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
      var rows = (fact.rows || []).slice(0, 6);
      var top = rows[0] || {};
      var n = fact.n;
      var total = ctx.value("meta.channels_visible", 39) /* DUMMY fallback */;
      var view = K.view(el, { headline: "Welches Wort fällt in den meisten Videos?", fill: true });

      var sensor = K.sensorCard({ name: "Lieblingswort der Szene", icon: "format-quote-close", value: "Unbekannt", size: "hero",
        secondary: F.num(n) + " Videos mit Transkript" });
      view.add(sensor, { span: 5 });

      var g = K.graphCard({ header: "Wörter in den meisten Videos", icon: "chart-bar",
        context: "Anteil der Videos, in denen das Wort fällt (Füll- und Stoppwörter ausgenommen); n = " + F.num(n) +
          " Videos mit Transkript, Stand " + stand(ctx) + "." });
      view.add(g, { span: 7, fill: true });
      ctx.charts.bars(g.chartEl, {
        unit: "Anteil der Videos", sort: "none", max: 100, ticks: 4,
        format: function (x) { return F.pct(x); }, axisFormat: function (x) { return F.pct(x); },
        rows: rows.map(function (r, i) {
          return { label: F.quote(r.word), value: r.share * 100, color: i === 0 ? "point" : "rest", showLabel: i === 1 || i === 2 };
        }),
      });

      // second place: a tie when the two are less than half a percent of all videos apart
      var second = [];
      if (rows[1] && rows[2] && n && Math.abs(rows[1].videos - rows[2].videos) / n < 0.005) {
        second = ["Dahinter gleichauf: " + F.quote(rows[1].word) + " und " + F.quote(rows[2].word),
          F.num(rows[1].videos) + " und " + F.num(rows[2].videos) + " Videos"];
      } else if (rows[1]) {
        second = ["Dahinter: " + F.quote(rows[1].word) + ", " + F.share(rows[1].share)];
      }
      var allCh = top.channels === total ? "bei allen " + F.num(total) + " Kanälen" : "bei " + F.num(top.channels) + " von " + F.num(total) + " Kanälen";
      el._p = {
        view: view, sensor: sensor, graph: g,
        question: "Welches Wort fällt in den meisten Videos?",
        answer: "In " + F.share(top.share) + " aller Videos fällt das Wort " + F.quote(top.word),
        word: F.quote(top.word),
        lines0: [F.num(n) + " Videos mit Transkript"],
        lines1: [F.num(top.videos) + " von " + F.num(n) + " Videos, " + allCh].concat(second),
      };
    },
    step: function (el, ctx, n) {
      var p = el._p;
      setHeadline(el, ctx, p.view.headline, n >= 1 ? p.answer : p.question);
      p.sensor.setValue(n >= 1 ? p.word : "Unbekannt");
      setTone(p.sensor, n >= 1 ? "point" : null);
      setLines(p.sensor, n >= 1 ? p.lines1 : p.lines0);
      ctx.kit.reveal(p.graph, n >= 1);
    },
  });

  // =====================================================================
  // 19 · Tempo (guess first, dynamic)
  // =====================================================================
  function tempoStory(ctx) {
    var F = ctx.fmt;
    var fact = ctx.fact("tempo");
    var v = fact.values || {};
    var rows = fact.rows || [];
    var by = byKey(rows);
    var jp = "jan_poertner", sr = "smartrev";
    var factor = v.jan_poertner_wpm ? v.jan_poertner_075 / v.jan_poertner_wpm : null;
    if (present(ctx, jp) && present(ctx, sr) && factor && v.jan_poertner_075 > v.smartrev_wpm) {
      return ctx.title(jp) + " auf " + F.dec(factor, 2) + "× ist immer noch schneller als " + ctx.title(sr);
    }
    var here = rows.filter(function (r) { return present(ctx, r.ch); });
    var a, b;
    if (here.length >= 2) { a = here[0]; b = here[here.length - 1]; }
    else { a = by[v.fastest]; b = by[v.slowest]; }
    if (!a || !b || !b.wpm) return "So schnell redet die Szene";
    return ctx.title(a.ch) + " redet " + F.rate(a.wpm / b.wpm) + "-mal so schnell wie " + ctx.title(b.ch);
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
      var keep = rows.filter(function (r) {
        return r.ch === v.fastest || r.ch === v.slowest || present(ctx, r.ch);
      });
      var view = K.view(el, { headline: "Wer redet am schnellsten?", fill: true });
      var g = K.graphCard({
        context: "Gesprochene Wörter je Minute, Mittel je Kanal über " + F.num(fact.n) + " Videos mit Transkript; Median der " +
          F.num(ctx.value("meta.channels_visible", 39) /* DUMMY fallback */) + " Kanäle: " + F.short(v.median_channels) + ". Stand " + stand(ctx) + "." });
      view.add(g, { span: 12, fill: true });
      var factor = v.jan_poertner_wpm ? v.jan_poertner_075 / v.jan_poertner_wpm : null;
      ctx.charts.bars(g.chartEl, {
        unit: "Wörter pro Minute", room: ctx.room, sort: "desc", format: F.short, categoryFontSize: DENSE_LABEL,
        rows: keep.map(function (r) {
          return { label: ctx.title(r.ch), key: r.ch, value: r.wpm,
            color: r.ch === v.fastest ? "point" : null, showLabel: r.ch === v.slowest };
        }),
        ref: present(ctx, "jan_poertner") && factor ? { value: v.jan_poertner_075, label: ctx.title("jan_poertner") + " × " + F.dec(factor, 2) } : undefined,
      });
      el._p = { view: view, graph: g, answer: tempoStory(ctx) };
    },
    step: function (el, ctx, n) {
      var p = el._p;
      setHeadline(el, ctx, p.view.headline, n >= 1 ? p.answer : "Wer redet am schnellsten?");
      ctx.kit.reveal(p.graph, n >= 1);
    },
  });

  // =====================================================================
  // 20 · Füllwörter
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
      var all = (fact.rows || []).filter(function (r) { return r.word && r.ratio != null && r.ch !== SELF; });
      var here = all.filter(function (r) { return present(ctx, r.ch); });
      var rows = here.length >= 3 ? here : all.slice(0, 12);
      rows = rows.slice().sort(function (a, b) { return b.ratio - a.ratio; });
      var lead = here.length ? here.slice().sort(function (a, b) { return b.ratio - a.ratio; })[0]
        : all.find(function (r) { return r.ch === v.record_ch; }) || all[0];
      var headline = lead
        ? ctx.title(lead.ch) + " sagt " + F.quote(lead.word) + " " + F.rate(lead.ratio) + "-mal so oft wie die Szene"
        : "Jeder hat sein Füllwort";
      var view = K.view(el, { headline: headline, fill: true });

      var g = K.graphCard({
        context: "Je Kanal das Füllwort, das er im Vergleich zur Szene am häufigsten sagt (" + F.num((fact.scene || []).length) +
          " Füllwörter); " + F.short(fact.n) + " Wörter, Stand " + stand(ctx) + "." });
      view.add(g, { span: 8, fill: true });
      ctx.charts.bars(g.chartEl, {
        unit: "so oft wie die Szene", room: ctx.room, sort: "none", categoryFontSize: DENSE_LABEL,
        format: function (x) { return F.factor(x); }, axisFormat: function (x) { return F.num(x) + "×"; },
        ref: { value: 1, label: "Schnitt der Szene" },
        rows: rows.map(function (r) {
          return { label: ctx.title(r.ch), key: r.ch, value: r.ratio, showLabel: true,
            labelText: F.quote(r.word) + " " + F.factor(r.ratio) };
        }),
      });

      // the scene record and the two words that nearly belong to one channel
      var rec = all.find(function (r) { return r.ch === v.record_ch; });
      var side = [];
      if (rec) {
        side.push(K.sensorCard({ name: "Rekord der Szene", icon: "trophy-outline", value: F.factor(rec.ratio), unit: F.quote(rec.word),
          tone: "point", secondary: ctx.title(rec.ch) + ", " + F.num(rec.count) + "-mal" }));
      }
      var owners = (fact.owners || []).slice().sort(function (a, b) { return b.share - a.share; });
      if (owners.length) {
        side.push(K.entitiesCard({ header: "Vor allem bei einem", rows: owners.map(function (o) {
          return { icon: "format-quote-close", color: present(ctx, o.ch) ? "room" : "rest", name: F.quote(o.word),
            secondary: ctx.title(o.ch), state: F.share(o.share) };
        }) }));
      }
      if (side.length) view.add(K.stack(side, { gap: "l" }), { span: 4 });
    },
  });

  // =====================================================================
  // 21 · Längste Wörter (reveal: the record)
  // =====================================================================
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
      var rows = (fact.rows || []).filter(function (r) { return r.ch === recCh || present(ctx, r.ch); });
      if (rows.length < 4) rows = (fact.rows || []).filter(function (r) { return r.ch !== SELF; }).slice(0, 12); // nobody here: the scene's longest
      rows = rows.slice().sort(function (a, b) { return b.len - a.len || ctx.title(a.ch).localeCompare(ctx.title(b.ch), "de"); });
      var view = K.view(el, { headline: "Das längste Wort, das ihr je gesagt habt", fill: true });
      var g = K.graphCard({
        context: "Je Kanal das längste Wort ohne Bindestrich und Ziffern, wie im automatischen Transkript (Hörfehler inklusive); " +
          F.num(fact.n) + " Videos, Stand " + stand(ctx) + "." });
      view.add(g, { span: 12, fill: true });
      var recIndex = -1;
      var chartRows = rows.map(function (r, i) {
        if (r.ch === recCh) recIndex = i;
        return { label: ctx.title(r.ch), value: r.len, labelText: cap(r.word), showLabel: true,
          color: r.ch === recCh ? "point" : present(ctx, r.ch) ? "room" : "rest" };
      });
      el._chart = ctx.charts.bars(g.chartEl, { unit: "Buchstaben", sort: "none", rows: chartRows, ticks: 4, categoryFontSize: DENSE_LABEL });
      el._p = {
        view: view, recIndex: recIndex,
        recWord: v.record_word ? cap(v.record_word) : null,
        answer: v.record_word
          ? "Den Rekord hält " + ctx.title(recCh) + " mit " + F.num(v.record_len) + " Buchstaben"
          : "Das längste Wort, das ihr je gesagt habt",
      };
    },
    step: function (el, ctx, n) {
      var p = el._p;
      setHeadline(el, ctx, p.view.headline, n >= 1 ? p.answer : "Das längste Wort, das ihr je gesagt habt");
      if (!el._chart || p.recIndex < 0) return;
      var data = el._chart.getOption().series[0].data;
      var d = data[p.recIndex];
      d.itemStyle.color = n >= 1 ? ctx.color.point : ctx.color.rest;
      d.label.formatter = n >= 1 ? p.recWord : "?";
      el._chart.setOption({ series: [{ data: data }] });
    },
  });

  // =====================================================================
  // 22 · Wörter mit Besitzer (reveal: who says it)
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
      var view = K.view(el, { headline: "Manche Wörter gehören einer einzigen Person" });
      var cards = [];

      function ownerCard(word, owner, count, total) {
        var o = by[owner] || {};
        var c = K.sensorCard({ name: F.quote(word), icon: "format-quote-close", value: F.num(o[count]), unit: "von " + F.num(v[total]), size: "hero", secondary: "Wer?" });
        cards.push({ card: c, owner: owner, here: present(ctx, owner), who: [ctx.title(owner)] });
        view.add(c, { span: 4, fill: true });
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
        : "im Raum am häufigsten: " + ctx.title(roomTop.ch);
      var never = by[v.offenbar_owner];
      if (never && never.yaml === 0) {
        var y = K.sensorCard({ name: "„YAML“", icon: "format-quote-close", value: F.num(never.yaml), unit: "von " + F.num(v.yaml_total), size: "hero", secondary: "Wer?" });
        cards.push({ card: y, owner: v.offenbar_owner, here: present(ctx, v.offenbar_owner), who: [ctx.title(v.offenbar_owner), topText] });
        view.add(y, { span: 4, fill: true });
      } else if (sceneTop && by[sceneTop]) {
        var t = by[sceneTop];
        var y2 = K.sensorCard({ name: "„YAML“", icon: "format-quote-close", value: F.rate(t.yaml_per_100k), unit: per100k(F) + " Wörter", size: "hero", secondary: "Wer?" });
        cards.push({ card: y2, owner: sceneTop, here: present(ctx, sceneTop), who: [ctx.title(sceneTop)] });
        view.add(y2, { span: 4, fill: true });
      }
      el._cards = cards;
    },
    step: function (el, ctx, n) {
      (el._cards || []).forEach(function (c) {
        setLines(c.card, n >= 1 ? c.who : ["Wer?"]);
        setTone(c.card, n >= 1 && c.here ? "room" : null);
        setIconColor(c.card, n >= 1 && c.here ? ctx.color.room : null);
      });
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
      var gptYear = v.chatgpt_release ? Number(String(v.chatgpt_release).slice(0, 4)) : null;
      var before = series.find(function (s) { return s.year === gptYear - 1; }) || series[0] || {};
      var last = series[series.length - 1] || {};
      var headline = before.year != null
        ? before.year + " fiel „KI“ alle " + F.short(before.words_per_ki) + " Wörter, " + last.year + " schon alle " + F.short(last.words_per_ki)
        : "„KI“ fällt jedes Jahr öfter";
      var view = K.view(el, { headline: headline, fill: true });
      var g = K.graphCard({ header: "„KI“ in den Transkripten", icon: "robot",
        context: "„KI“ und „künstliche Intelligenz“ in den Transkripten, " + per100k(F) + " gesprochene Wörter nach Upload-Jahr; " +
          F.short(fact.n) + " Wörter, Stand " + stand(ctx) + "." });
      view.add(g, { span: 8, fill: true });
      ctx.charts.line(g.chartEl, {
        x: { type: "category", data: series.map(function (s) { return String(s.year); }), unit: "Upload-Jahr" },
        y: { unit: "Nennungen " + per100k(F) + " Wörter", format: F.short },
        marks: gptYear ? [{ x: String(gptYear), label: "ChatGPT, " + F.monthShort(v.chatgpt_release) }] : [],
        series: [{ name: "„KI“", color: "point", markers: true, data: series.map(function (s) { return s.ki_per_100k; }),
          endLabelText: F.rate(last.ki_per_100k) }],
      });

      // simon42's question, four weeks after ChatGPT (title from the data, emoji dropped)
      if (v.simon42_title) {
        var t = String(v.simon42_title);
        var q = t.indexOf(" - ") >= 0 ? t.slice(t.indexOf(" - ") + 3) : t;
        q = q.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}️‍]/gu, "").trim();
        var who = ctx.title("simon42");
        view.add(K.markdownCard({
          content: [
            K.h("h2", null, F.quote(q)),
            K.h("p", null, "fragte " + who + " am " + F.date(v.simon42_date) + ","),
            K.h("p", { class: "muted" }, F.plural(v.simon42_days_after_chatgpt, "Tag", "Tage") + " nach dem Start von ChatGPT."),
          ],
        }), { span: 4 });
      }
    },
  });

  // =====================================================================
  // 24 · Wörter-Karte (Schaufenster, crossfade from the whole map to one island)
  // =====================================================================
  Deck.slide({
    id: "woerterkarte",
    title: "Wörter-Karte",
    part: "sprache",
    speaker: "jan",
    type: "schaufenster",
    minutes: 0.75,
    steps: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var view = K.view(el, { headline: "Die ganze Szene auf einer Karte: Wörter, die oft zusammen fallen, liegen nah beieinander", fill: true });
      var pic = pictureCard(K, [
        { src: "assets/karten/woerter-gesamt-breit.jpg", alt: "Wörter-Karte, ganze Szene" },
        { src: "assets/karten/woerter-saugroboter.jpg", alt: "Wörter-Karte, Ausschnitt Saugroboter" },
      ]);
      view.add(pic, { span: 8, fill: true });
      var legend = K.markdownCard({
        content: [
          K.h("h2", null, "So liest man die Karte"),
          K.h("p", null, "Jeder Punkt ist ein Wort."),
          K.h("p", null, "Je größer, desto öfter fällt es."),
          K.h("p", null, "Wörter, die oft im selben Video fallen, ziehen sich an."),
          K.h("p", null, "Die Farbe zeigt die Gruppe."),
        ],
      });
      var island = K.markdownCard({
        content: [
          K.h("h2", null, "Die Saugroboter-Insel"),
          K.h("p", null, "Roborock, Dreame und Ecovacs, dazu wischen, saugen und Station."),
          K.h("p", null, "Ganz unten am Rand, mit eigenem Wortschatz."),
        ],
      });
      var ctxLine = K.markdownCard({ textOnly: true, content: [
        K.h("p", { class: "muted" }, "Wörter aus Titeln, Untertiteln und Kommentaren. Stand " + F.dateNum(MAP_DATE) + "."),
      ] });
      var right = K.h("div", { style: { position: "relative" } }, legend, island);
      island.style.position = "absolute";
      island.style.inset = "0 0 auto 0";
      view.add(K.stack([right, ctxLine], { gap: "l" }), { span: 4 });
      el._p = { pic: pic, legend: legend, island: island };
    },
    step: function (el, ctx, n) {
      var p = el._p;
      ctx.kit.reveal(p.pic.imgs[1], n >= 1);
      ctx.kit.reveal(p.legend, n < 1);
      ctx.kit.reveal(p.island, n >= 1);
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
      var ciao = (fact.rows || []).find(function (r) { return r.id === "ciao"; }) || {};
      var series = fact.series || [];
      var peak = Math.max.apply(null, series.map(function (s) { return s.mean_score; }).concat([0]));
      var end = v.end_vs_max;
      var first = ciao.share != null && ciao.share >= 0.45 && ciao.share < 0.55
        ? "Jedes zweite Video endet mit Ciao"
        : F.share(ciao.share) + " der Videos enden mit Ciao";
      var second = end != null && end < 0.2 ? "gehört wird es kaum" : "gehört wird es von " + F.share(end);
      var view = K.view(el, { headline: first + " – " + second, fill: true });

      var g = K.graphCard({ header: "Aufmerksamkeit über die Laufzeit", icon: "eye-outline",
        context: "YouTubes „Meistgesehen“-Kurve, je Video " + F.num(series.length) + " Abschnitte, gemittelt über " + F.num(v.heatmap_videos) +
          " lange Videos (ohne lange Livestreams); höchster Wert = 100 %. Stand " + stand(ctx) + "." });
      view.add(g, { span: 8, fill: true });
      var data = series.map(function (s) { return [s.segment + 0.5, peak ? (s.mean_score / peak) * 100 : 0]; });
      var lastPt = data[data.length - 1];
      var inst = ctx.charts.line(g.chartEl, {
        x: { type: "value", min: 0, max: 100, interval: 25, unit: "Laufzeit des Videos", format: function (x) { return F.pct(x); } },
        y: { unit: "Aufmerksamkeit", min: 0, max: 100, interval: 25, format: function (x) { return F.pct(x); } },
        series: [{ name: "Aufmerksamkeit", color: "rest", data: data, endLabelText: "hier: Ciao, " + F.share(end, { digits: 0 }) }],
      });
      if (inst && lastPt) {
        var z = parseFloat(getComputedStyle(g.chartEl).getPropertyValue("--deck-zoom")) || 2;
        inst.setOption({ series: [{}, { type: "scatter", data: [lastPt], symbolSize: 12 * z, z: 4, silent: true,
          itemStyle: { color: ctx.color.point, borderColor: ctx.charts.color("card"), borderWidth: 2 * z } }] });
      }

      // share of videos that end with Ciao, and the Ciao record among the creators in the room
      var side = [K.sensorCard({ name: "Enden mit Ciao", icon: "hand-wave", value: F.share(ciao.share), size: "xl",
        secondary: F.num(ciao.videos) + " von " + F.num(fact.n) + " langen Videos" })];
      var chans = (fact.by_channel || []).filter(function (r) { return r.ch !== SELF; })
        .sort(function (a, b) { return b.ciao_share - a.ciao_share; });
      var hereTop = chans.find(function (r) { return present(ctx, r.ch); });
      var rec = hereTop || chans[0];
      if (rec) {
        side.push(K.sensorCard({ name: hereTop ? "Ciao-Rekord im Raum" : "Ciao-Rekord", icon: "trophy-outline", value: F.share(rec.ciao_share), size: "xl",
          tone: hereTop ? "room" : null, color: hereTop ? "room" : null,
          secondary: ctx.title(rec.ch) + ", " + F.num(rec.videos) + " lange Videos" }));
      }
      view.add(K.stack(side, { gap: "l" }), { span: 4 });
    },
  });
})();
