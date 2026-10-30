/* 03 Kommentare (Linus): kapitel-kommentare, stimmung, herzen, emoji, besuch, top-kommentar.
 * See GLIEDERUNG.md. Every number comes from deck-data.json; everything that names or counts
 * creators in the room is computed from ctx.room at render time. `besuch` and `top-kommentar`
 * need prod aggregates and skip themselves while their facts are "pending".
 *
 * After the number review the reply rate is no longer a slide of its own: measured against
 * comments by others it tells the same story about the same creator as the heart rate, so it
 * is the one side fact on `herzen`. */
(function () {
  "use strict";

  var SELF = "fernbedient"; // our own channel: never one of "the creators in the room"
  var MAX_ROWS = 12;        // a ranking shows at most 12 rows (design review)
  var SPEAKER = { linus: "Linus", jan: "Jan" };
  var CARDINAL = { 1: "ein", 2: "zwei", 3: "drei", 4: "vier", 5: "fünf", 6: "sechs", 7: "sieben", 8: "acht", 9: "neun", 10: "zehn", 11: "elf", 12: "zwölf" };

  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  // "zwei" for small whole numbers, otherwise the formatted number
  function word(n, F) { return CARDINAL[n] || F.num(n); }
  function stand(ctx) { return "Stand " + ctx.value("meta.snapshot_label", "–") + "."; }
  function present(ctx, key) { return key !== SELF && ctx.room.has(key); }
  function byKey(rows, key) { return (rows || []).find(function (r) { return r.ch === key; }) || null; }

  // Rows of a per-channel fact for a ranking: every creator in the room; if fewer than
  // `min` are here, the leaders of the scene fill up (they are drawn blue/grey then).
  function roomRows(ctx, rows, value, min) {
    var all = (rows || []).filter(function (r) { return r.ch && r.ch !== SELF; });
    var out = all.filter(function (r) { return ctx.room.has(r.ch); });
    if (out.length < min) {
      all.filter(function (r) { return !ctx.room.has(r.ch); })
        .sort(function (a, b) { return value(b) - value(a); })
        .slice(0, min - out.length)
        .forEach(function (r) { out.push(r); });
    }
    return out.sort(function (a, b) { return value(b) - value(a); });
  }
  // The leader among the creators in the room, else among everyone.
  function leader(ctx, rows, value) {
    var all = (rows || []).filter(function (r) { return r.ch && r.ch !== SELF; });
    var pool = all.filter(function (r) { return ctx.room.has(r.ch); });
    if (!pool.length) pool = all;
    return pool.slice().sort(function (a, b) { return value(b) - value(a); })[0] || null;
  }

  // A ranking of chart rows (sorted, highest first) cut to MAX_ROWS: the top rows, one grey
  // line "N weitere" without a bar, and the last row. Returns { rows, shown, total }.
  function cutRows(F, rows, max) {
    max = Math.min(max || MAX_ROWS, MAX_ROWS);
    if (rows.length <= max) return { rows: rows, shown: rows.length, total: rows.length };
    var head = rows.slice(0, max - 2);
    var hidden = rows.length - head.length - 1;
    return { rows: head.concat([{ label: F.num(hidden) + " weitere", value: null }], [rows[rows.length - 1]]),
      shown: head.length + 1, total: rows.length };
  }
  // How many rows fit the chart with 28 px names: at least 34 px (17 HA px) per row.
  function fitRows(chartEl, hasRef) {
    var z = parseFloat(getComputedStyle(chartEl).getPropertyValue("--deck-zoom")) || 2;
    var plot = (chartEl.clientHeight || 0) - (hasRef ? 32 : 20) * z - 56 * z;
    return Math.max(6, Math.min(MAX_ROWS, Math.floor(plot / (17 * z))));
  }
  // Context line ending after the colour rule: a chart with only creators in the room is grey
  // and says so; a mixed one explains blue.
  function roomNote(ctx, rows, cut) {
    var F = ctx.fmt;
    var mixed = rows.some(function (r) { return r.key && !present(ctx, r.key); });
    if (mixed) return { mid: "", end: " Blau: heute hier." };
    return { mid: "; nur Kanäle im Raum" + (cut.shown < cut.total ? ", " + F.num(cut.shown) + " von " + F.num(cut.total) + " gezeigt" : ""), end: "" };
  }
  // Values that would read the same on the slide get one decimal (NAKO: shown ties are resolved).
  function tieFormat(F, rows) {
    var shown = rows.filter(function (r) { return r.color === "point" || r.showLabel; });
    var seen = {}, tie = false;
    shown.forEach(function (r) { var s = F.pct(r.value); if (seen[s]) tie = true; seen[s] = true; });
    return tie ? function (v) { return F.pct(v, { digits: 1 }); } : function (v) { return F.pct(v); };
  }

  // A symbol that defaults to text presentation (❤, ✌, ➡, ☺) gets U+FE0F so it renders as a colour emoji.
  function emo(s) {
    s = String(s || "");
    if (Array.from(s).length === 1 && s.codePointAt(0) < 0x2c00) return s + "️";
    return s;
  }
  function sameEmoji(a, b) { return String(a || "").replace(/️/g, "") === String(b || "").replace(/️/g, ""); }

  // Sorted bars for a ranking of creators (rows already sorted and cut). Blue/grey follows the
  // kit's colour rule; the orange answer and the last row carry the value labels.
  function rankBars(ctx, chartEl, o) {
    var rows = o.rows || [];
    var last = rows[rows.length - 1];
    return ctx.charts.bars(chartEl, Object.assign({ room: ctx.room, sort: "none", labels: "highlight" }, o, {
      rows: rows.map(function (r) { return r === last && r.value != null && rows.length > 2 ? Object.assign({ showLabel: true }, r) : r; }),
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

  // The automation row that flips on a reveal (same idiom as the other guess slides).
  function revealRow(K, name) {
    return K.entityRow({ icon: "robot", color: "active", name: name, secondary: "Automation", toggle: false });
  }
  function setRevealRow(row, on) {
    row.toggle.set(on);
    row.setSecondary(on ? "Gerade eben" : "Automation");
  }
  // A guess slide swaps the question for the answer. The headline keeps the height of the
  // longer one from the start, so the cards below never move when the answer appears.
  function reserveHeadline(headline, texts) {
    var hMax = 0;
    texts.forEach(function (t) { headline.textContent = t; hMax = Math.max(hMax, headline.offsetHeight); });
    headline.style.minHeight = hMax + "px";
    headline.textContent = texts[0];
  }

  // ---------- 26 · Kapitel ----------
  Deck.slide({
    id: "kapitel-kommentare",
    title: "Kapitel: Kommentare",
    part: "kommentare",
    speaker: "linus",
    type: "kapitel",
    minutes: 0.25,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact("kapitel-kommentare");
      var comments = ctx.value("kapitel-kommentare.values.comments", null);
      var replies = ctx.value("kapitel-kommentare.values.creator_replies", null);
      var hearts = ctx.value("kapitel-kommentare.values.hearts", null);
      var channels = ctx.value("meta.channels_visible", null);
      // "von euch": the replies of the creators in the room, summed from the toggles
      var mine = (fact.rows || []).filter(function (r) { return present(ctx, r.ch); })
        .reduce(function (s, r) { return s + (Number(r.creator_replies) || 0); }, 0);
      var subtitle = comments == null ? null : F.short(comments) + " gesammelte Kommentare von allen " + F.num(channels) + " Kanälen" +
        (ctx.room.count() ? ", " + F.short(mine) + " davon Antworten von euch." : ".");
      var badges = [K.personBadge({ name: SPEAKER[ctx.slide.speaker] || "Linus", stateText: "spricht" })];
      if (replies != null) badges.push(K.badge({ icon: "message-reply-text", label: "Antworten aller Creator", content: F.short(replies) }));
      if (hearts != null) badges.push(K.badge({ icon: "heart", label: "Herzen der Creator", content: F.short(hearts) }));
      K.view(el, { headline: "Kommentare", subtitle: subtitle, badges: badges });
    },
  });

  // ---------- 27 · Stimmung (fact "danke") ----------
  // "doppelt", "gut doppelt", "fast dreimal" … for a ratio; otherwise "2,6-mal"
  var TIMES = { 2: "doppelt", 3: "dreimal", 4: "viermal", 5: "fünfmal" };
  function times(r, F) {
    var n = Math.round(r);
    if (!TIMES[n] || Math.abs(r - n) >= 0.25) return F.rate(r) + "-mal";
    return (Math.abs(r - n) <= 0.05 ? "" : r > n ? "gut" + F.NBSP : "fast" + F.NBSP) + TIMES[n];
  }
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
      var headline = ratio == null ? "Was in euren Kommentarspalten steht"
        : "In euren Kommentarspalten steht " + times(ratio, F) + " so oft Dank wie Enttäuschung";
      var v = K.view(el, { headline: headline, fill: true, layout: "12" });
      var own = ctx.value("kapitel-kommentare.values.creator_share", null);
      var g = K.graphCard({
        context: "Treffer der Schlagwortsuche in " + F.num(fact.n) + " gesammelten Kommentaren der " + F.num(ctx.value("meta.channels_visible", null)) +
          " Kanäle (Enttäuschung: „leider“, „schade“ und Ähnliches), ein Kommentar kann mehrere haben; die eigenen Antworten der Creator" +
          (own != null ? " (" + F.share(own) + " aller Kommentare)" : "") + " zählen mit. " + stand(ctx) });
      v.add(g, { fill: true });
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

  // ---------- 28 · Herzen (guess first; the reply rate is its side fact) ----------
  var HERZEN_Q = "Wer verteilt die meisten Herzen?";
  function share(r) { return r.heart_share_others; }
  // "neun von zehn Zuschauerkommentaren", "jeden zweiten Zuschauerkommentar", or a percentage
  function tenths(s, F) {
    var k = Math.round(s * 10);
    if (k >= 10) return (s < 0.995 ? "fast " : "") + "jeden Zuschauerkommentar";
    if (k === 5) return (s < 0.495 ? "fast " : "") + "jeden zweiten Zuschauerkommentar";
    if (k < 1) return F.share(s) + " der Zuschauerkommentare";
    return word(k, F) + " von zehn Zuschauerkommentaren";
  }
  function herzenHeadline(ctx) {
    var F = ctx.fmt;
    var rows = ctx.fact("herzen").rows;
    var top = leader(ctx, rows, share);
    if (!top) return HERZEN_Q;
    return ctx.title(top.ch) + " herzt " + tenths(share(top), F);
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
      var top = leader(ctx, fact.rows, share);
      var chartRows = roomRows(ctx, fact.rows, share, 8).map(function (r) {
        return { label: ctx.title(r.ch), key: r.ch, value: share(r) * 100, color: top && r.ch === top.ch && present(ctx, r.ch) ? "point" : null };
      });
      var v = K.view(el, { headline: HERZEN_Q, fill: true, layout: "8+4" });
      reserveHeadline(v.headline, [HERZEN_Q, herzenHeadline(ctx)]); // before the chart measures its card
      var context = function (note) {
        return "Kommentare anderer mit Herz vom Creator, eigene Antworten nicht mitgezählt; Kanäle ab " +
          F.num(ctx.value("herzen.values.min_comments", null)) + " Kommentaren" + note.mid + ". " + stand(ctx) + note.end;
      };
      // the card is laid out with the longest context first, then the rows are cut to fit
      var g = K.graphCard({ context: context({ mid: "; nur Kanäle im Raum, 10 von 15 gezeigt", end: "" }) });
      v.add(g, { fill: true });
      var cut = cutRows(F, chartRows, fitRows(g.chartEl, false));
      g.setContext(context(roomNote(ctx, cut.rows, cut)));
      var row = revealRow(K, "Rangliste zeigen");
      // side fact: the same creator's replies, against the same comments by others
      var reply = top ? byKey(ctx.fact("antworten").rows, top.ch) : null;
      var replies = reply ? K.sensorCard({ name: ctx.title(top.ch) + " antwortet auch", icon: "message-reply-text",
        value: F.rate(reply.replies_per_100_others), unit: "Antworten", size: "xl",
        secondary: "auf 100 Kommentare von anderen" }) : null;
      v.add(K.stack([K.entitiesCard({ rows: [row] }), replies], { gap: "l" }));
      var fmt = tieFormat(F, cut.rows.map(function (r) { return Object.assign({ showLabel: r === cut.rows[cut.rows.length - 1] }, r); }));
      el._chart = rankBars(ctx, g.chartEl, {
        unit: "Anteil der Kommentare anderer mit Herz", format: fmt, axisFormat: function (x) { return F.pct(x); },
        rows: cut.rows,
      });
      el._parts = { headline: v.headline, row: row, replies: replies };
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      p.headline.textContent = n >= 1 ? herzenHeadline(ctx) : HERZEN_Q;
      greyBars(ctx, el._chart, n < 1);
      setRevealRow(p.row, n >= 1);
      if (p.replies) ctx.kit.reveal(p.replies, n >= 1);
    },
  });

  // ---------- 30 · Emoji ----------
  // Each comment section shows its own emoji, not its most frequent one: 👍 leads almost
  // everywhere, so that would be the same picture fifteen times. Own = the largest factor between
  // its share in this comment section and its share in the whole scene (fact rows "signature").
  var EMOJI_Q = "Wer erkennt sein Emoji?";
  function emojiByChannel(rows) {
    var by = {};
    (rows || []).forEach(function (r) {
      if (!r.ch || r.ch === SELF) return;
      (by[r.ch] = by[r.ch] || []).push(r);
    });
    Object.keys(by).forEach(function (k) { by[k].sort(function (a, b) { return a.rank - b.rank; }); });
    return by;
  }
  function emojiValues(fact) {
    var v = fact.values || {};
    return fact.rows_merged && v.merged ? v.merged : v;
  }
  // The channels on the slide (the room, or the biggest comment sections when nobody is here),
  // one emoji each: the channel with the strongest emoji picks first, no emoji shows twice. A
  // comment section without any emoji 10 times (no "signature" rows) shows its most frequent.
  function emojiModel(ctx) {
    var fact = ctx.fact("emoji");
    var top = emojiByChannel(fact.rows_merged || fact.rows);
    var sig = emojiByChannel(fact.signature);
    Object.keys(top).forEach(function (k) {
      if (!sig[k]) sig[k] = top[k].map(function (r) { return Object.assign({}, r, { lift: 0, others_upper: Infinity }); });
    });
    var keys = ctx.room.keys().filter(function (k) { return sig[k] && sig[k].length; });
    var inRoom = keys.length > 0;
    if (!inRoom) {
      keys = Object.keys(sig).filter(function (k) { return top[k]; })
        .sort(function (a, b) { return top[b][0].count - top[a][0].count; }).slice(0, 10);
    }
    var pick = {}, taken = [];
    keys.slice().sort(function (a, b) { return sig[b][0].lift - sig[a][0].lift; }).forEach(function (k) {
      var r = sig[k].filter(function (s) { return !taken.some(function (t) { return sameEmoji(t, s.emoji); }); })[0];
      if (r) { pick[k] = r; taken.push(r.emoji); }
    });
    keys = keys.filter(function (k) { return pick[k]; }).sort(function (a, b) { return pick[b].count - pick[a].count; });
    var thumb = emojiValues(fact).most_common_top_emoji;
    var withThumb = keys.filter(function (k) { return top[k] && sameEmoji(top[k][0].emoji, thumb); }).length;
    return { pick: pick, keys: keys, inRoom: inRoom, thumb: thumb, withThumb: withThumb };
  }
  // The answer: the biggest own emoji that beats all other channels together, even against the
  // upper bound for theirs (others_upper); else how many have 👍 first.
  function emojiHeadline(ctx, m) {
    var F = ctx.fmt;
    var best = m.keys.filter(function (k) { return m.pick[k].count > m.pick[k].others_upper; })[0];
    if (best) return "Bei " + ctx.title(best) + " steht " + emo(m.pick[best].emoji) + " öfter als bei allen anderen Kanälen zusammen";
    if (!m.thumb || !m.keys.length) return EMOJI_Q;
    return "Bei " + F.num(m.withThumb) + " von " + F.num(m.keys.length) + (m.inRoom ? " hier" : "") + " steht " + emo(m.thumb) + " vorn";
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
      var m = emojiModel(ctx);
      var n = m.keys.length;
      var v = K.view(el, { headline: EMOJI_Q, fill: true, layout: "12" });
      reserveHeadline(v.headline, [EMOJI_Q, emojiHeadline(ctx, m)]);
      var names = [];
      // one emoji per channel, the name below it (hidden until the click)
      var cols = n > 15 ? 6 : 5;
      var grid = h("div", { style: { display: "grid", gridTemplateColumns: "repeat(" + cols + ", minmax(0, 1fr))",
        gridTemplateRows: "repeat(" + Math.ceil(n / cols) + ", minmax(0, 1fr))", columnGap: "var(--ha-space-4)", rowGap: "var(--ha-space-3)",
        flex: "1", minHeight: "0", marginBottom: "var(--ha-space-3)" } },
        m.keys.map(function (k) {
          var name = h("div", { style: { maxWidth: "100%", fontSize: "var(--ha-font-size-l)", lineHeight: "var(--ha-line-height-condensed)",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
            color: m.inRoom ? "var(--primary-text-color)" : "var(--secondary-text-color)" } }, ctx.title(k));
          names.push(name);
          return h("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            gap: "var(--ha-space-1)", minWidth: 0 } },
            h("span", { style: { fontFamily: K.EMOJI_FONT, fontSize: "calc(48px * var(--deck-zoom))", lineHeight: 1 } }, emo(m.pick[k].emoji)),
            name);
        }));
      var context = (m.inRoom ? "" : "Die " + F.num(n) + " größten Kommentarspalten. ") +
        "Je Kanal das Emoji, das am stärksten über dem Schnitt der " + F.num(ctx.value("meta.channels_visible", null)) +
        " Kanäle liegt (mindestens 10-mal, sonst das häufigste; aus seinen 15 häufigsten), keins doppelt; Antworten der Creator zählen mit. Vorn steht bei " +
        F.num(m.withThumb) + " von " + F.num(n) + (m.inRoom ? " hier " : " ") + emo(m.thumb) + ". " + stand(ctx);
      v.add(K.card({ content: [grid, h("div", { class: "context" }, context)], class: "ha-graph" }), { fill: true });
      el._parts = { headline: v.headline, names: names, answer: emojiHeadline(ctx, m) };
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      p.headline.textContent = n >= 1 ? p.answer : EMOJI_Q;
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
      if (fact.pending != null || !(fact.matrix && fact.matrix.length) || ctx.room.count() < 3) {
        // calm placeholder (the slide is skipped while the data is missing; reachable only via its hash)
        var pv = K.view(el, { headline: "Wer von euch war schon bei wem?", layout: "12" });
        pv.add(K.markdownCard({ text: ["Wer bei wem kommentiert, kommt aus den privaten Kommentaren als Aggregat und fehlt noch.",
          K.h("p", { class: "muted" }, "Die Folie füllt sich, sobald die Auswertung im Datenstand liegt und mindestens drei von euch hier sind.")] }));
        return;
      }
      var model = besuchModel(ctx);
      var chartRows = model.rows.slice().sort(function (a, b) { return b.visited - a.visited; }).map(function (r) {
        return { label: ctx.title(r.ch), key: r.ch, value: r.visited, color: r.visited === model.others ? "point" : null };
      });
      var v = K.view(el, { headline: besuchHeadline(ctx, model), fill: true, layout: model.quiet ? "8+4" : "12" });
      var context = function (note) {
        return "Kommentare eines Kanal-Accounts unter Videos der anderen " + F.num(model.others) + " Anwesenden, eigener Kanal ausgeschlossen" +
          note.mid + ". " + stand(ctx) + note.end;
      };
      var g = K.graphCard({ context: context({ mid: "; nur Kanäle im Raum, 10 von 15 gezeigt", end: "" }) });
      v.add(g, { fill: true });
      var cut = cutRows(F, chartRows, fitRows(g.chartEl, true));
      g.setContext(context(roomNote(ctx, cut.rows, cut)));
      if (model.quiet) {
        var q = model.quiet;
        v.add(K.sensorCard({ name: "Stille Verehrung", icon: "heart-outline", value: F.num(q.comments) + " : " + F.num(q.back), size: "xl",
          secondary: ctx.title(q.from) + " hat " + F.num(q.comments) + "-mal bei " + ctx.title(q.to) + " kommentiert, zurück kam bisher nichts." }));
      }
      // whole people only: ticks in steps of 1, 2, 5, 10 …
      var step = [1, 2, 5, 10, 20, 50].find(function (x) { return x >= model.others / 5; }) || 100;
      el._chart = rankBars(ctx, g.chartEl, {
        unit: "andere Anwesende, bei denen kommentiert wurde", format: F.num, axisFormat: F.num,
        max: Math.max(step, Math.ceil(model.others / step) * step), interval: step,
        ref: { value: model.others, label: "alle " + F.num(model.others) + " anderen" },
        rows: cut.rows,
      });
    },
  });

  // ---------- 32 · Top-Kommentar (prod aggregate) ----------
  // A quote is kept short (PROMPT §2.5): at most about 160 characters, cut after a sentence,
  // and @-mentions are masked so no private name reaches the screen. Check both quotes by hand
  // after the prod export.
  function shortQuote(text) {
    var t = String(text || "").replace(/\s+/g, " ").trim().replace(/@[^\s,.:;!?)]+/g, "@…");
    if (Array.from(t).length <= 160) return t;
    var head = t.slice(0, 160);
    var m = /^(.*[.!?…])\s/.exec(head);
    return (m && m[1].length >= 40 ? m[1] : head.replace(/\s+\S*$/, "")) + " […]";
  }
  function quoteCard(ctx, row, label) {
    var K = ctx.kit, F = ctx.fmt, h = K.h;
    var text = shortQuote(row.text);
    return K.markdownCard({ text: [
      h("p", { class: "muted" }, label + " · " + F.short(row.likes) + " Likes"),
      h(Array.from(text).length <= 110 ? "h2" : "p", null, F.quote(text)),
      h("p", { class: "muted" }, [ctx.title(row.ch), shortQuote(row.video_title)].filter(Boolean).join(" · ")),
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
        var pv = K.view(el, { headline: "Der meistgelikte Kommentar der Szene", layout: "12" });
        pv.add(K.markdownCard({ text: ["Die Rangliste der Kommentare nach Likes kommt aus den privaten Kommentaren und fehlt noch.",
          K.h("p", { class: "muted" }, "Die Folie füllt sich, sobald die Auswertung im Datenstand liegt.")] }));
        el._parts = null;
        return;
      }
      var first = rows[0];
      var socket = rows.find(function (r) { return r !== first && /steckdose/i.test(r.text); }) || rows[1] || null;
      // two quotes, one under the other, each over the full width
      var v = K.view(el, { headline: "Der meistgelikte Kommentar der Szene hat " + F.short(first.likes) + " Likes", layout: "12" });
      v.add(quoteCard(ctx, first, "Platz " + F.num(first.rank)));
      var second = socket ? v.add(quoteCard(ctx, socket, "Platz " + F.num(socket.rank))) : null;
      el._parts = { second: second };
    },
    step: function (el, ctx, n) {
      if (el._parts && el._parts.second) ctx.kit.reveal(el._parts.second, n >= 1);
    },
  });
})();
