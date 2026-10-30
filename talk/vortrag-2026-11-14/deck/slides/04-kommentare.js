/* 03 Kommentare (Linus): kapitel-kommentare, stimmung, herzen, antworten, emoji, besuch,
 * top-kommentar. See GLIEDERUNG.md. Every number comes from deck-data.json; everything
 * that names or counts creators in the room is computed from ctx.room at render time.
 * `besuch` and `top-kommentar` need prod aggregates and skip themselves while their
 * facts are "pending". */
(function () {
  "use strict";

  var SELF = "fernbedient"; // our own channel: never one of "the creators in the room"
  var EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  var CARDINAL = { 1: "ein", 2: "zwei", 3: "drei", 4: "vier", 5: "fünf", 6: "sechs", 7: "sieben", 8: "acht", 9: "neun", 10: "zehn", 11: "elf", 12: "zwölf" };
  var ORDINAL = { 2: "zweiten", 3: "dritten", 4: "vierten", 5: "fünften", 6: "sechsten", 7: "siebten", 8: "achten", 9: "neunten", 10: "zehnten" };

  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  // "zwei" for small whole numbers, otherwise the formatted number
  function word(n, F) { return CARDINAL[n] || F.num(n); }
  function stand(ctx) { return "Stand " + ctx.value("meta.snapshot_label", "–") + "."; }
  function present(ctx, key) { return key !== SELF && ctx.room.has(key); }

  // Rows of a per-channel fact for a ranking: every creator in the room; if fewer than
  // `min` are here, the leaders of the scene fill up (grey).
  function roomRows(ctx, rows, value, min) {
    var all = (rows || []).filter(function (r) { return r.ch && r.ch !== SELF; });
    var out = all.filter(function (r) { return ctx.room.has(r.ch); });
    if (out.length < min) {
      all.filter(function (r) { return !ctx.room.has(r.ch); })
        .sort(function (a, b) { return value(b) - value(a); })
        .slice(0, min - out.length)
        .forEach(function (r) { out.push(r); });
    }
    return out;
  }
  // The leader among the creators in the room, else among everyone.
  function leader(ctx, rows, value) {
    var all = (rows || []).filter(function (r) { return r.ch && r.ch !== SELF; });
    var pool = all.filter(function (r) { return ctx.room.has(r.ch); });
    if (!pool.length) pool = all;
    return pool.slice().sort(function (a, b) { return value(b) - value(a); })[0] || null;
  }

  // A symbol that defaults to text presentation (❤, ✌, ➡, ☺) gets U+FE0F so it renders as a colour emoji.
  function emo(s) {
    s = String(s || "");
    var cps = Array.from(s);
    if (cps.length === 1 && s.codePointAt(0) < 0x2c00) return s + "\uFE0F";
    return s;
  }
  function sameEmoji(a, b) { return String(a || "").replace(/\uFE0F/g, "") === String(b || "").replace(/\uFE0F/g, ""); }

  // Sorted bars for a ranking of creators. Many rows get HA's axis font size (12 HA px) as
  // category labels, so 15 creators fit under a headline; past 18 only the record keeps its value label.
  function rankBars(ctx, chartEl, o) {
    var z = parseFloat(getComputedStyle(chartEl).getPropertyValue("--deck-zoom")) || 2;
    var n = (o.rows || []).length;
    return ctx.charts.bars(chartEl, Object.assign({
      room: ctx.room,
      categoryFontSize: n > 10 ? 12 * z : undefined,
      labels: n > 18 ? "none" : "highlight",
    }, o, {
      rows: (o.rows || []).map(function (r) { return n > 18 && r.color === "point" ? Object.assign({ showLabel: true }, r) : r; }),
    }));
  }
  // Guess first: the same bars, all grey and without names or values (hide = true), or as drawn.
  function greyBars(ctx, inst, hide) {
    if (!inst || inst.isDisposed()) return;
    if (!inst._full) {
      var o = inst.getOption();
      inst._full = { data: o.series[0].data, labelColor: o.yAxis[0].axisLabel.color };
    }
    var full = inst._full;
    inst.setOption({
      yAxis: { axisLabel: { color: hide ? "transparent" : full.labelColor } },
      series: [{ data: full.data.map(function (d) {
        return hide ? Object.assign({}, d, { itemStyle: Object.assign({}, d.itemStyle, { color: ctx.color.rest }),
          label: Object.assign({}, d.label, { show: false }) }) : d;
      }) }],
    });
  }

  // The automation row that flips on a reveal (same idiom as the engine's example slide).
  function revealRow(K, name) {
    return K.entityRow({ icon: "robot", color: "active", name: name, secondary: "Automation", toggle: false });
  }
  function setRevealRow(row, on) {
    row.toggle.set(on);
    row.setSecondary(on ? "Gerade eben" : "Automation");
  }

  // ---------- 26 · Kapitel ----------
  Deck.slide({
    id: "kapitel-kommentare",
    title: "03 Kommentare",
    part: "kommentare",
    speaker: "linus",
    type: "kapitel",
    minutes: 0.25,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var comments = ctx.value("kapitel-kommentare.values.comments", null);
      var replies = ctx.value("kapitel-kommentare.values.creator_replies", null);
      var v = K.view(el, {});
      v.add(K.markdownCard({ content: [
        K.h("h1", null, (Deck.PART_TITLES && Deck.PART_TITLES.kommentare) || "03 Kommentare"),
        comments != null && replies != null ? K.h("p", { class: "muted" }, F.short(comments) + " Kommentare, " + F.short(replies) + " davon Antworten von euch.") : null,
      ] }), { span: 7 });
    },
  });

  // ---------- 27 · Stimmung (fact "danke") ----------
  Deck.slide({
    id: "stimmung",
    title: "Stimmung",
    part: "kommentare",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact("danke");
      var ratio = ctx.value("danke.values.gratitude_per_disappointment", null);
      var n = Math.round(ratio || 0);
      var headline = ratio == null ? "Was in euren Kommentarspalten steht"
        : n >= 2 && Math.abs(ratio - n) < 0.2 ? "Auf jede Enttäuschung kommen " + word(n, F) + " Dankeschöns"
        : "Dank kommt " + F.rate(ratio) + "-mal so oft wie Enttäuschung";
      var v = K.view(el, { headline: headline, fill: true });
      var g = K.graphCard({ header: "Was in euren Kommentarspalten steht", icon: "comment-text-multiple",
        context: "Treffer der Schlagwortsuche in " + F.num(fact.n) + " Kommentaren der " + F.num(ctx.value("meta.channels_visible", null)) +
          " Kanäle, ein Kommentar kann mehrere haben. " + stand(ctx) });
      v.add(g, { span: 8, fill: true });
      var perCorr = ctx.value("danke.values.comments_per_correction", null);
      v.add(K.sensorCard({ name: "Korrekturen", icon: "comment-outline", value: perCorr == null ? F.EMPTY : F.num(Math.round(perCorr)),
        unit: "Kommentare je Korrektur", size: "xl",
        secondary: "Formulierungen wie „stimmt nicht“ oder „kleiner Fehler“" }), { span: 4 });
      el._chart = ctx.charts.bars(g.chartEl, {
        unit: "Treffer in Kommentaren", format: F.short,
        rows: (fact.rows || []).map(function (r) {
          return { label: r.label, value: r.hits,
            color: r.intent === "gratitude" ? "point" : null,
            showLabel: r.intent === "disappointment" };
        }),
      });
    },
  });

  // ---------- 28 · Herzen (guess first) ----------
  var HERZEN_Q = "Wer verteilt die meisten Herzen?";
  function herzenHeadline(ctx) {
    var F = ctx.fmt;
    var top = leader(ctx, ctx.fact("herzen").rows, function (r) { return r.heart_share; });
    if (!top) return HERZEN_Q;
    var s = top.heart_share, n = Math.round(1 / s);
    var what = ORDINAL[n] && Math.abs(1 / s - n) < 0.25
      ? (s < 1 / n - 0.002 ? "fast " : "") + "jeden " + ORDINAL[n] + " Kommentar"
      : F.share(s) + " der Kommentare";
    // a creator who is not here leads the scene: the answer is the leader among you
    var beaten = present(ctx, top.ch) && (ctx.fact("herzen").rows || []).some(function (r) { return r.ch !== SELF && r.heart_share > s; });
    return beaten ? "Von euch herzt " + ctx.title(top.ch) + " am meisten: " + what : ctx.title(top.ch) + " herzt " + what;
  }
  Deck.slide({
    id: "herzen",
    title: "Herzen",
    part: "kommentare",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 1,
    steps: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact("herzen");
      var share = function (r) { return r.heart_share; };
      var top = leader(ctx, fact.rows, share);
      var rows = roomRows(ctx, fact.rows, share, 8);
      var v = K.view(el, { headline: HERZEN_Q, fill: true });
      var g = K.graphCard({
        context: "Kommentare mit Herz vom Creator je Kanal, Kanäle ab " + F.num(ctx.value("herzen.values.min_comments", null)) +
          " Kommentaren; blau: heute hier. " + stand(ctx) });
      v.add(g, { span: 8, fill: true });
      var hearts = ctx.value("herzen.values.hearts_total", null);
      var comments = ctx.value("kapitel-kommentare.values.comments", null);
      var row = revealRow(K, "Rangliste zeigen");
      v.add(K.stack([
        K.entitiesCard({ rows: [row] }),
        K.sensorCard({ name: "Herzen von Creatorn", icon: "heart-outline", value: hearts == null ? F.EMPTY : F.short(hearts), unit: "Herzen",
          size: "xl", secondary: hearts != null && comments ? "an " + F.share(hearts / comments) + " aller Kommentare der Szene" : null }),
      ], { gap: "l" }), { span: 4 });
      el._chart = rankBars(ctx, g.chartEl, {
        unit: "Anteil der Kommentare mit Creator-Herz", format: F.pct, axisFormat: function (x) { return F.pct(x); },
        rows: rows.map(function (r) {
          return { label: ctx.title(r.ch), key: r.ch, value: r.heart_share * 100, color: top && r.ch === top.ch && present(ctx, r.ch) ? "point" : null };
        }),
      });
      el._parts = { headline: v.headline, row: row };
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      p.headline.textContent = n >= 1 ? herzenHeadline(ctx) : HERZEN_Q;
      greyBars(ctx, el._chart, n < 1);
      setRevealRow(p.row, n >= 1);
    },
  });

  // ---------- 29 · Antworten ----------
  Deck.slide({
    id: "antworten",
    title: "Antworten",
    part: "kommentare",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 0.75,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact("antworten");
      var per = function (r) { return r.replies_per_100; };
      var top = leader(ctx, fact.rows, per);
      var headline = !top ? "Wie oft antwortet ihr?"
        : top.replies_per_100 > 100 ? ctx.title(top.ch) + " antwortet öfter, als kommentiert wird"
        : "Von euch antwortet " + ctx.title(top.ch) + " am häufigsten";
      var v = K.view(el, { headline: headline, fill: true });
      var g = K.graphCard({
        context: "Antworten des Kanal-Accounts unter eigenen Videos je 100 Kommentare der obersten Ebene, Kanäle ab " +
          F.num(ctx.value("antworten.values.min_comments", null)) + " Kommentaren; blau: heute hier. " + stand(ctx) });
      v.add(g, { span: 8, fill: true });
      var here = (fact.rows || []).filter(function (r) { return present(ctx, r.ch); });
      var over = here.filter(function (r) { return r.replies_per_100 > 100; }).length;
      if (here.length) {
        v.add(K.sensorCard({ name: "Antwortfreudig", icon: "message-reply-text", value: F.num(over),
          unit: "von " + F.num(here.length) + " hier", size: "xl",
          secondary: "mehr Antworten als Kommentare; in der ganzen Szene " + F.num(ctx.value("antworten.values.channels_over_100", null)) +
            " von " + F.num(fact.n) + " Kanälen" }), { span: 4 });
      }
      el._chart = rankBars(ctx, g.chartEl, {
        unit: "Antworten je 100 Kommentare", format: F.rate,
        ref: { value: 100, label: "eine Antwort je Kommentar" },
        rows: roomRows(ctx, fact.rows, per, 8).map(function (r) {
          return { label: ctx.title(r.ch), key: r.ch, value: r.replies_per_100, color: top && r.ch === top.ch && present(ctx, r.ch) ? "point" : null };
        }),
      });
    },
  });

  // ---------- 30 · Emoji ----------
  var EMOJI_Q = "Wer erkennt sein Emoji?";
  function emojiByChannel(fact) {
    var by = {};
    (fact.rows || []).forEach(function (r) {
      if (!r.ch || r.ch === SELF) return;
      (by[r.ch] = by[r.ch] || []).push(r);
    });
    Object.keys(by).forEach(function (k) { by[k].sort(function (a, b) { return a.rank - b.rank; }); });
    return by;
  }
  function emojiHeadline(ctx) {
    var fact = ctx.fact("emoji");
    var by = emojiByChannel(fact);
    var thumb = (fact.values || {}).most_common_top_emoji;
    var keys = ctx.room.keys().filter(function (k) { return by[k] && by[k].length; });
    if (!keys.length) {
      var with_ = (fact.values || {}).channels_with_that_top;
      return with_ != null ? "Bei " + ctx.fmt.num(with_) + " von " + ctx.fmt.num(fact.n) + " Kanälen steht " + emo(thumb) + " vorn" : EMOJI_Q;
    }
    var odd = keys.filter(function (k) { return !sameEmoji(by[k][0].emoji, thumb); })
      .sort(function (a, b) { return by[b][0].count - by[a][0].count; });
    if (odd.length) {
      var k = odd[0];
      return "Bei " + ctx.title(k) + " schlägt " + emo(by[k][0].emoji) + " " + (sameEmoji(thumb, "👍") ? "den Daumen" : emo(thumb));
    }
    return keys.length > 1 ? "Bei allen hier steht " + emo(thumb) + " vorn" : "Bei " + ctx.title(keys[0]) + " steht " + emo(thumb) + " vorn";
  }
  Deck.slide({
    id: "emoji",
    title: "Emoji",
    part: "kommentare",
    speaker: "linus",
    type: "schaufenster",
    minutes: 1,
    steps: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, h = K.h;
      var fact = ctx.fact("emoji");
      var by = emojiByChannel(fact);
      var thumb = (fact.values || {}).most_common_top_emoji;
      var keys = ctx.room.keys().filter(function (k) { return by[k] && by[k].length; });
      var inRoom = keys.length > 0;
      if (!inRoom) keys = Object.keys(by); // nobody here: the biggest comment sections of the scene
      keys.sort(function (a, b) { return by[b][0].count - by[a][0].count; });
      var cut = keys.length > (inRoom ? 18 : 10);
      keys = keys.slice(0, inRoom ? 18 : 10); // 18 cells fit in three rows of six
      var n = keys.length;
      var cols = n < 5 ? n : n <= 15 ? 5 : 6;
      var few = n <= 10; // up to two rows: the card hugs its content
      var size = n <= 15 ? "var(--ha-font-size-5xl)" : "var(--ha-font-size-4xl)";

      var v = K.view(el, { headline: EMOJI_Q, fill: !few });
      var names = [];
      var grid = h("div", { style: { display: "grid", gridTemplateColumns: "repeat(" + Math.max(cols, 1) + ", minmax(0, 1fr))",
        columnGap: "var(--ha-space-4)", rowGap: "var(--ha-space-4)", alignContent: "start", flex: few ? "none" : "1", minHeight: "0" } },
        keys.map(function (k) {
          var name = h("div", { style: { fontSize: "var(--ha-font-size-m)", lineHeight: "var(--ha-line-height-condensed)", whiteSpace: "nowrap",
            overflow: "hidden", textOverflow: "ellipsis", color: inRoom ? "var(--primary-text-color)" : "var(--secondary-text-color)",
            marginBottom: "var(--ha-space-2)" } }, ctx.title(k));
          names.push(name);
          return h("div", { style: { minWidth: 0 } }, name,
            h("div", { style: { display: "flex", gap: "var(--ha-space-2)", alignItems: "flex-start" } },
              by[k].slice(0, 3).map(function (e) {
                return h("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", minWidth: 0 } },
                  h("span", { style: { fontFamily: EMOJI_FONT, fontSize: size, lineHeight: 1.1 } }, emo(e.emoji)),
                  h("span", { style: { fontSize: "var(--ha-font-size-s)", color: "var(--secondary-text-color)", marginTop: "var(--ha-space-1)" } }, F.short(e.count)));
              })));
        }));
      var thumbs = keys.filter(function (k) { return sameEmoji(by[k][0].emoji, thumb); }).length;
      var context = (inRoom ? (cut ? "Die " + F.num(n) + " größten Kommentarspalten hier: häufigste Emoji" : "Häufigste Emoji je Kommentarspalte") +
          ", Antworten der Creator mitgezählt; bei " + F.num(thumbs) + " von " + F.num(n) + " hier steht " + emo(thumb) + " vorn. "
        : "Häufigste Emoji in den größten Kommentarspalten, Antworten der Creator mitgezählt; bei " +
          F.num(ctx.value("emoji.values.channels_with_that_top", null)) + " von " + F.num(fact.n) + " Kanälen steht " + emo(thumb) + " vorn. ") + stand(ctx);
      var card = K.card({ content: [grid, h("div", { class: "context" }, context)], class: "ha-graph" });
      v.add(card, { span: n < 5 ? Math.max(4, n * 3) : 12, fill: !few });
      el._parts = { headline: v.headline, names: names };
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      p.headline.textContent = n >= 1 ? emojiHeadline(ctx) : EMOJI_Q;
      p.names.forEach(function (nm) { ctx.kit.reveal(nm, n >= 1); });
    },
  });

  // ---------- 31 · Besuch (prod aggregate) ----------
  // fact.matrix: [{ author, target, comments }] = comments a creator account wrote under another channel's videos.
  function besuchModel(ctx) {
    var m = {};
    (ctx.fact("besuch").matrix || []).forEach(function (r) {
      var c = Number(r.comments);
      if (!r.author || !r.target || r.author === r.target || !(c > 0)) return;
      (m[r.author] = m[r.author] || {})[r.target] = c;
    });
    var keys = ctx.room.keys();
    var get = function (a, b) { return (m[a] && m[a][b]) || 0; };
    var rows = keys.map(function (a) {
      var visited = keys.filter(function (b) { return b !== a && get(a, b) > 0; }).length;
      return { ch: a, visited: visited };
    });
    // "stille Verehrung": the most comments in one direction, none back, both in the room
    var quiet = null;
    keys.forEach(function (a) {
      keys.forEach(function (b) {
        if (a === b || get(b, a) > 0) return;
        var c = get(a, b);
        if (c >= 3 && (!quiet || c > quiet.comments)) quiet = { from: a, to: b, comments: c, back: get(b, a) };
      });
    });
    return { rows: rows, others: keys.length - 1, quiet: quiet };
  }
  function besuchHeadline(ctx, model) {
    var F = ctx.fmt;
    var all = model.rows.filter(function (r) { return r.visited === model.others; });
    if (all.length && all.length === model.rows.length) return "Ihr wart alle schon bei allen hier";
    if (all.length > 1) return cap(word(all.length, F)) + " von euch waren schon bei allen hier";
    if (all.length === 1) return ctx.title(all[0].ch) + " war schon bei allen hier";
    var top = model.rows.slice().sort(function (a, b) { return b.visited - a.visited; })[0];
    return top ? ctx.title(top.ch) + " war schon bei " + F.num(top.visited) + " von " + F.num(model.others) + " anderen hier" : "Wer war schon bei wem?";
  }
  Deck.slide({
    id: "besuch",
    title: "Besuch",
    part: "kommentare",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 1,
    skip: function (ctx) {
      var f = ctx.fact();
      return f.pending != null || !(f.matrix && f.matrix.length) || ctx.room.count() < 3;
    },
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      if (fact.pending != null || !(fact.matrix && fact.matrix.length)) {
        // calm placeholder (the slide is skipped while the data is missing; reachable only via its hash)
        var pv = K.view(el, { headline: "Wer von euch war schon bei wem?" });
        pv.add(K.markdownCard({ text: ["Wer bei wem kommentiert, kommt aus den privaten Kommentaren als Aggregat und fehlt noch.",
          K.h("p", { class: "muted" }, "Die Folie füllt sich, sobald die Auswertung im Datenstand liegt.")] }), { span: 7 });
        return;
      }
      var model = besuchModel(ctx);
      var v = K.view(el, { headline: besuchHeadline(ctx, model), fill: true });
      var g = K.graphCard({
        context: "Kommentare eines Kanal-Accounts unter Videos der anderen " + F.num(model.others) + " Anwesenden, eigener Kanal ausgeschlossen. " + stand(ctx) });
      v.add(g, { span: 8, fill: true });
      if (model.quiet) {
        var q = model.quiet;
        v.add(K.sensorCard({ name: "Stille Verehrung", icon: "heart-outline", value: F.num(q.comments) + " : " + F.num(q.back), size: "xl",
          secondary: ctx.title(q.from) + " hat " + F.num(q.comments) + "-mal bei " + ctx.title(q.to) + " kommentiert. Zurück kam bisher nichts." }), { span: 4 });
      }
      // whole people only: ticks in steps of 1, 2, 5, 10 …
      var step = [1, 2, 5, 10, 20, 50].find(function (x) { return x >= model.others / 5; }) || 100;
      el._chart = rankBars(ctx, g.chartEl, {
        unit: "andere Anwesende, bei denen kommentiert wurde", format: F.num, axisFormat: F.num,
        max: Math.max(step, Math.ceil(model.others / step) * step), interval: step,
        ref: { value: model.others, label: "alle " + F.num(model.others) + " anderen" },
        rows: model.rows.map(function (r) {
          return { label: ctx.title(r.ch), key: r.ch, value: r.visited, color: r.visited === model.others ? "point" : null };
        }),
      });
    },
  });

  // ---------- 32 · Top-Kommentar (prod aggregate) ----------
  function quoteCard(ctx, row, label) {
    var K = ctx.kit, F = ctx.fmt, h = K.h;
    var text = String(row.text || "").replace(/\s+/g, " ").trim();
    var len = Array.from(text).length;
    // short quotes as a heading, long ones as body text (at most eight lines)
    var quote = h(len <= 140 ? "h2" : "p", { style: len > 140 ? { display: "-webkit-box", WebkitLineClamp: "8", WebkitBoxOrient: "vertical", overflow: "hidden" } : null },
      F.quote(text));
    return K.markdownCard({ text: [
      h("p", { class: "muted" }, label + " · " + F.plural(row.likes, "Like", "Likes")),
      quote,
      h("p", { class: "muted" }, [ctx.title(row.ch), row.video_title].filter(Boolean).join(" · ")),
    ] });
  }
  Deck.slide({
    id: "top-kommentar",
    title: "Top-Kommentar",
    part: "kommentare",
    speaker: "linus",
    type: "schaufenster",
    minutes: 0.75,
    steps: 1,
    skip: function (ctx) {
      var f = ctx.fact();
      return f.pending != null || !(f.rows && f.rows.length);
    },
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var rows = (fact.rows || []).filter(function (r) { return r.ch !== SELF && r.text; })
        .sort(function (a, b) { return a.rank - b.rank; });
      if (fact.pending != null || !rows.length) {
        var pv = K.view(el, { headline: "Der meistgelikte Kommentar der Szene" });
        pv.add(K.markdownCard({ text: ["Die Rangliste der Kommentare nach Likes kommt aus den privaten Kommentaren und fehlt noch.",
          K.h("p", { class: "muted" }, "Die Folie füllt sich, sobald die Auswertung im Datenstand liegt.")] }), { span: 7 });
        el._parts = null;
        return;
      }
      var first = rows[0];
      var socket = rows.find(function (r) { return r !== first && /steckdose/i.test(r.text); }) || rows[1] || null;
      var v = K.view(el, { headline: "Der meistgelikte Kommentar der Szene hat " + F.plural(first.likes, "Like", "Likes") });
      var a = quoteCard(ctx, first, "Platz " + F.num(first.rank));
      var second = socket ? quoteCard(ctx, socket, "Platz " + F.num(socket.rank)) : null;
      v.add(second ? K.stack([a, second], { horizontal: true, gap: "l" }) : a, { span: second ? 12 : 6 });
      el._parts = { second: second };
    },
    step: function (el, ctx, n) {
      if (el._parts && el._parts.second) ctx.kit.reveal(el._parts.second, n >= 1);
    },
  });
})();
