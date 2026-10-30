/* 06b-geld: chapter 06 „Geld & Produkte“ (Jan), between Thumbnails & Titel and the
 * FERNBEDIENT experiment. See GLIEDERUNG.md and recherche-sponsoren/VERIFY.md (only verified
 * findings). Every number comes from deck-data.json (facts werbung-wo, aqara-welle, akara,
 * ein-geraet, codes, champion) and is formatted with Fmt; counts that depend on the room are
 * computed from ctx.room at render time. FERNBEDIENT never counts as a creator in the room.
 * Tone (brief): sponsoring pays the creators' rent. Nothing here ranks who advertises most or
 * says anything about disclosure. */
(function () {
  "use strict";

  var PART = "geld";
  var SELF = "fernbedient";
  var CARDINAL = { 1: "ein", 2: "zwei", 3: "drei", 4: "vier", 5: "fünf", 6: "sechs", 7: "sieben", 8: "acht", 9: "neun", 10: "zehn" };
  var DAY_MS = 86400000;

  // ---------- small helpers ----------
  function zoomOf(el) {
    var z = parseFloat(getComputedStyle(el).getPropertyValue("--deck-zoom"));
    return isFinite(z) && z > 0 ? z : 2;
  }
  function stand(ctx) { return "Stand " + ctx.value("meta.snapshot_label", ctx.fmt.EMPTY) + "."; }
  function nEq(F, n, unit) { return "n" + F.NBSP + "=" + F.NBSP + F.num(n) + (unit ? F.NBSP + unit : ""); }
  // deck-data writes UTC timestamps without a zone ("2026-10-04T15:16:16")
  function utcMs(s) { s = String(s || ""); return Date.parse(/(Z|[+-]\d\d:?\d\d)$/.test(s) ? s : s + "Z"); }
  // Berlin wall-clock parts of an instant, and the instant of Berlin midnight of that day
  function berlin(ms) {
    var p = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = +x.value; });
    var offset = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 60000) * 60000;
    return { y: p.year, m: p.month, d: p.day, h: p.hour, mi: p.minute, midnight: Date.UTC(p.year, p.month - 1, p.day) - offset };
  }
  function berlinIso(ms) {
    var b = berlin(ms);
    var pad = function (x) { return (x < 10 ? "0" : "") + x; };
    return b.y + "-" + pad(b.m) + "-" + pad(b.d) + "T" + pad(b.h) + ":" + pad(b.mi) + ":00";
  }
  // "fünf von sechs" when a share is close to a simple fraction, else null
  function fraction(r) {
    var best = null;
    for (var b = 2; b <= 10; b++) {
      for (var a = 1; a < b; a++) {
        var d = Math.abs(a / b - r);
        if (d <= 0.012 && (!best || d < best.d - 1e-9)) best = { a: a, b: b, d: d };
      }
    }
    return best ? CARDINAL[best.a] + (best.a === 1 ? "er" : "") + " von " + CARDINAL[best.b] : null;
  }
  // "Aqara, Dreame und Narwal"
  function joinAnd(list) {
    if (list.length < 2) return list.join("");
    return list.slice(0, -1).join(", ") + " und " + list[list.length - 1];
  }
  // Guess slides swap the question for the answer in the same grid cell of the headline, so
  // it is as tall as the taller one from the start and nothing below moves (as on `acht-minuten`).
  function guessHeadline(K, headline, question, answer) {
    headline.textContent = "";
    headline.style.display = "grid";
    var q = K.h("span", { style: { gridArea: "1 / 1" } }, question);
    var a = K.h("span", { style: { gridArea: "1 / 1" } }, answer);
    headline.appendChild(q);
    headline.appendChild(a);
    return { show: function (on) { K.reveal(q, !on); K.reveal(a, on); } };
  }
  // The reveal as HA shows it: an automation row whose switch flips (as on `herzen`).
  function revealRow(K, name) {
    return K.entityRow({ icon: "robot", color: "active", name: name, secondary: "Automation", toggle: false });
  }
  function setRevealRow(row, on) {
    if (row.toggle) row.toggle.set(on);
    row.setSecondary(on ? "Gerade eben" : "Automation");
  }
  // ECharts measures its box once; resize when the layout moves after render (fonts).
  function watchCharts(el, ctx) {
    if (typeof ResizeObserver === "undefined") return;
    var ro = new ResizeObserver(function () { ctx.charts.resizeIn(el); });
    el.querySelectorAll(".ha-graph .chart").forEach(function (c) { ro.observe(c); });
    el._ro = ro;
  }
  function unwatchCharts(el) {
    if (el._ro) el._ro.disconnect();
    el._ro = null;
  }

  // ---------- kapitel-geld ----------
  Deck.slide({
    id: "kapitel-geld",
    title: "Kapitel: Geld & Produkte",
    part: PART,
    speaker: "jan",
    type: "kapitel",
    minutes: 0.25,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var name = ((Deck.PART_TITLES && Deck.PART_TITLES[PART]) || "Geld & Produkte").replace(/^\d+\s+/, "");
      var codes = ctx.value("codes.values.codes", null);
      var amazon = ctx.value("codes.values.long_amazon_share", null);
      var sponsor = ctx.value("werbung-wo.values.sponsor_videos", null);
      var badges = [K.personBadge({ name: "Jan", stateText: "spricht", size: "l", showState: true })];
      if (amazon != null) badges.push(K.badge({ icon: "cart-outline", label: "Lange Videos mit Amazon-Link", content: F.share(amazon), size: "l" }));
      if (codes != null) badges.push(K.badge({ icon: "tag-outline", label: "Rabattcodes", content: F.num(codes), size: "l" }));
      if (sponsor != null) badges.push(K.badge({ icon: "bullhorn-outline", label: "Videos mit Sponsor-Ansage", content: F.num(sponsor), size: "l" }));
      K.view(el, { headline: name, subtitle: "Werbung, Codes und Geräte, so wie sie in euren Beschreibungen, Untertiteln und Titeln stehen.", badges: badges });
    },
  });

  // ---------- werbung-wo (raten) ----------
  // Two rows like small multiples: where the first sponsor read and the first request to
  // subscribe sit in a long video (tenths of the running time). Step 0: the empty rows; step 1:
  // the bars and a band over the last quarter with its share.
  var WO_Q = "Wo im Video kommt der Sponsor, wo die Bitte ums Abo?";
  var WO_KINDS = [
    { kind: "sponsor", title: "Sponsor-Ansage", band: [0, 50], bandLabel: "erste Hälfte", bandPos: "insideTop" },
    { kind: "abo", title: "Bitte um Abo oder Like", band: [75, 100], bandLabel: "letztes Viertel", bandPos: "top" },
  ];
  function woChart(ctx, el, panels) {
    var C = ctx.charts, F = ctx.fmt;
    var z = zoomOf(el);
    var H = el.clientHeight || 560;
    var small = 12 * z, label = 14 * z;
    var maxShare = Math.max.apply(null, panels.map(function (p) { return Math.max.apply(null, p.shares); }).concat([0.1]));
    var sc = C.scale(maxShare * 100, 3);
    var yFmt = function (v) { return F.pct(v, { digits: 0 }); };
    var yLab = C.textWidth(yFmt(sc.max), small) + 10 * z;
    var topPad = small * 1.6, titleH = label * 1.6, xLabH = small * 1.8, xNameH = small * 1.8, gap = 10 * z;
    var cellH = (H - topPad - xLabH - xNameH - gap) / panels.length;
    var grids = [], xAxes = [], yAxes = [], titles = [], series = [];
    panels.forEach(function (p, i) {
      var top = topPad + i * (cellH + gap);
      var bottomRow = i === panels.length - 1;
      grids.push({ left: yLab, right: 16 * z, top: top + titleH, height: cellH - titleH });
      titles.push({ text: p.title, left: yLab, top: top, textStyle: { fontSize: label, fontWeight: 500, color: C.color("text") } });
      xAxes.push({ type: "value", gridIndex: i, min: 0, max: 100, interval: 25, splitLine: { show: false },
        axisLabel: { show: bottomRow, fontSize: small, formatter: function (v) { return F.pct(v, { digits: 0 }); } },
        name: bottomRow ? "Stelle im Video, Anteil der Laufzeit" : "", nameLocation: "middle", nameGap: xLabH + 4 * z,
        nameTextStyle: { fontSize: small, color: C.color("muted") } });
      yAxes.push({ type: "value", gridIndex: i, min: 0, max: sc.max, interval: sc.step,
        axisLabel: { formatter: yFmt, fontSize: small },
        name: i === 0 ? "Anteil der Videos" : "", nameGap: titleH + 4 * z, nameTextStyle: { align: "left", padding: [0, 0, 0, -yLab] } });
      series.push({ type: "bar", xAxisIndex: i, yAxisIndex: i, data: [] });
    });
    var inst = C.init(el, { animationDurationUpdate: 400, title: titles, grid: grids, xAxis: xAxes, yAxis: yAxes, series: series });
    var barW = Math.max(4, (((el.clientWidth || 1000) - yLab - 16 * z) / 10) * 0.78);
    // the bars exist in both states (height 0 before the click), so the layout never changes
    inst._show = function (on) {
      inst.setOption({
        series: panels.map(function (p) {
          return {
            barWidth: barW,
            data: p.shares.map(function (s, b) {
              return { value: [b * 10 + 5, on ? s * 100 : 0], itemStyle: { color: C.color(p.point && b === 9 ? "point" : "rest"), borderRadius: [2 * z, 2 * z, 0, 0] } };
            }),
            markArea: { silent: true, itemStyle: { color: C.color("muted"), opacity: 0.12 },
              label: { show: true, position: p.bandPos, distance: 4 * z, color: C.color("muted"), fontSize: small, formatter: p.bandLabel },
              data: on ? [[{ xAxis: p.band[0] }, { xAxis: p.band[1] }]] : [] },
          };
        }),
      });
    };
    inst._show(false);
    return inst;
  }

  Deck.slide({
    id: "werbung-wo",
    title: "Werbung und Abo-Bitte",
    part: PART,
    speaker: "jan",
    type: "zusammenhang",
    minutes: 0.75,
    steps: 1,
    skip: function (ctx) { return !(ctx.fact().series || []).length; },
    enter: watchCharts,
    leave: unwatchCharts,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var byKind = {};
      (fact.rows || []).forEach(function (r) { byKind[r.kind] = r; });
      var panels = WO_KINDS.map(function (k) {
        var shares = [];
        for (var b = 0; b < 10; b++) shares.push(0);
        (fact.series || []).forEach(function (s) { if (s.kind === k.kind) shares[Math.round(s.from_pct / 10)] = s.share; });
        return { title: k.title, shares: shares, band: k.band, bandLabel: k.bandLabel, bandPos: k.bandPos, point: k.kind === "abo" };
      });
      var sp = byKind.sponsor || {}, ab = byKind.abo || {};
      var early = sp.first_half >= 0.5 ? "in der ersten Hälfte" : "vor dem Schluss";
      var answer = "Der Sponsor kommt " + early + ", die Bitte ums Abo am Schluss";
      var v = K.view(el, { headline: WO_Q, fill: true, layout: "8+4" });
      var hl = guessHeadline(K, v.headline, WO_Q, answer);
      var g = K.graphCard({
        context: "Erste Fundstelle je langem Video in Zehnteln der Laufzeit, gesprochen laut Untertiteln: Sponsor-Ansage in " +
          F.num(sp.videos) + " Videos von " + F.num(sp.channels) + " Kanälen, Abo-Bitte in " + F.num(ab.videos) + " von " +
          F.num(ab.channels) + "; " + nEq(F, fact.n, "lange Videos mit Transkript") + ". " + stand(ctx),
      });
      v.add(g, { fill: true });
      var row = revealRow(K, "Auflösung zeigen");
      var card = K.entitiesCard({
        rows: [
          { icon: "bullhorn-outline", name: "Sponsor-Ansage", secondary: "in der ersten Hälfte", state: F.share(sp.first_half), color: "rest" },
          { icon: "bell-outline", name: "Abo-Bitte", secondary: "im letzten Viertel", state: F.share(ab.last_quarter), color: "point" },
        ],
      });
      v.add(K.stack([K.entitiesCard({ rows: [row] }), card], { gap: "l" }));
      el._p = { headline: hl, row: row, card: card, chart: woChart(ctx, g.chartEl, panels) };
    },
    step: function (el, ctx, n) {
      var p = el._p;
      if (!p) return;
      var on = n >= 1;
      p.headline.show(on);
      setRevealRow(p.row, on);
      ctx.kit.reveal(p.card, on);
      p.chart._show(on);
    },
  });

  // ---------- aqara-welle ----------
  // Timeline like `gleichzeitig`: one row per channel, a dot at the upload of its first video of
  // the wave, Berlin time. Blue only when the wave mixes the room with other channels.
  Deck.slide({
    id: "aqara-welle",
    title: "Aqara-Welle",
    part: PART,
    speaker: "jan",
    type: "zusammenhang",
    minutes: 0.75,
    skip: function (ctx) { return !(ctx.fact().rows || []).length; },
    enter: watchCharts,
    leave: unwatchCharts,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var fact = ctx.fact(), val = fact.values || {};
      var rows = (fact.rows || []).filter(function (r) { return r.ch !== SELF; }).map(function (r) {
        return { ch: r.ch, t: utcMs(r.published_utc), spoken: r.spoken, desc: r.in_description };
      }).sort(function (a, b) { return a.t - b.t || (a.ch < b.ch ? -1 : 1); });
      var first = rows[0], last = rows[rows.length - 1];
      var hours = Math.round(val.span_hours);
      var event = val.videos_naming_prime_days > 0 ? "Zu den Prime Deal Days" : "Im " + F.monthLong(berlinIso(first.t));
      var headline = event + " hatten " + F.num(rows.length) + " Kanäle in " + F.plural(hours, "Stunde", "Stunden") +
        " ein Video mit " + val.brand + "-Code oder Werbehinweis";
      var v = K.view(el, { headline: headline, fill: true, layout: "8+4" });
      var mixed = rows.some(function (r) { return ctx.room.has(r.ch); }) && rows.some(function (r) { return !ctx.room.has(r.ch); });
      var g = K.graphCard({
        context: "Je Kanal das erste Video mit " + val.brand + " in einer Beschreibungszeile mit Code oder Werbehinweis oder gesprochen neben „Sponsor“, " +
          "„Werbung“ und Ähnlichem; Berliner Zeit, " + F.date(berlinIso(first.t)) + " bis " + F.date(berlinIso(last.t)) + ". " +
          stand(ctx) + (mixed ? " Blau: heute hier." : ""),
      });
      v.add(g, { fill: true });
      var next = (fact.other_brands || [])[0];
      if (next) {
        v.add(K.sensorCard({
          name: "Jede andere Marke", icon: "calendar-clock", size: "xl",
          value: F.num(next.channels_7d), unit: next.channels_7d === 1 ? "Kanal" : "Kanäle",
          secondary: "höchstens, in einer Woche (" + next.brand + ", " + F.monthLong(next.week_from) + ")",
        }));
      }

      var z = zoomOf(el);
      var text = C.color("text"), muted = C.color("muted");
      var cats = rows.map(function (r) { return ctx.title(r.ch); });
      var x0 = berlin(first.t).midnight, x1 = berlin(last.t).midnight + DAY_MS;
      var left = Math.max.apply(null, cats.map(function (c) { return C.textWidth(c, 14 * z); }).concat([0])) + 12 * z;
      var timeLabel = function (ms) { var b = berlin(ms); return F.dayMonth(berlinIso(ms)) + ", " + F.clock(b.h + b.mi / 60, false); };
      el._chart = C.init(g.chartEl, {
        grid: { left: left, right: 24 * z, top: 34 * z, bottom: 30 * z },
        xAxis: { type: "value", min: x0, max: x1, interval: DAY_MS, splitLine: { show: true },
          axisLabel: { formatter: function (ms) { return ms >= x1 ? "" : F.dayMonth(berlinIso(ms + 12 * 3600000)); }, align: "left" } },
        yAxis: { type: "category", inverse: true, data: cats, splitLine: { show: false },
          axisLabel: { interval: 0, fontSize: 14 * z, margin: 12 * z,
            color: function (c) { var r = rows[cats.indexOf(c)]; return !mixed || (r && ctx.room.has(r.ch)) ? text : muted; } } },
        series: [{
          type: "scatter", symbolSize: 12 * z, silent: true,
          itemStyle: { borderColor: C.color("card"), borderWidth: 2 * z, opacity: 1 },
          data: rows.map(function (r) {
            var edge = r === first || r === last;
            return {
              value: [r.t, ctx.title(r.ch)],
              itemStyle: { color: C.color(mixed && ctx.room.has(r.ch) ? "room" : "rest") },
              label: { show: edge, position: r === last ? "left" : "right", distance: 10 * z, fontSize: 14 * z, fontWeight: 500, color: text,
                formatter: timeLabel(r.t) },
            };
          }),
          markArea: {
            silent: true, itemStyle: { color: C.color("muted"), opacity: 0.12 },
            label: { show: true, position: "top", distance: 6 * z, color: text, fontSize: 14 * z, fontWeight: 500, formatter: F.plural(hours, "Stunde", "Stunden") },
            data: [[{ xAxis: first.t }, { xAxis: last.t }]],
          },
        }],
      });
    },
  });

  // ---------- akara (raten) ----------
  // Four sensor cards: the caption spelling as the state, the brand appears on the click.
  var AKARA_Q = "Welche Marken sind das?";
  var AKARA_ORDER = ["Aqara", "Dreame", "Narwal", "SwitchBot"];
  Deck.slide({
    id: "akara",
    title: "Akara",
    part: PART,
    speaker: "jan",
    type: "schaufenster",
    minutes: 0.75,
    steps: 1,
    skip: function (ctx) { return !(ctx.fact().rows || []).length; },
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var rows = AKARA_ORDER.map(function (b) { return (fact.rows || []).filter(function (r) { return r.brand === b; })[0]; }).filter(Boolean);
      var never = rows.filter(function (r) { return r.wrong_share >= 0.95; }).map(function (r) { return r.brand; });
      var answer = "YouTubes Untertitel schreiben " + joinAnd(never) + " fast nie richtig";
      var v = K.view(el, {
        headline: AKARA_Q, layout: "6+6",
        subtitle: "So stehen die Marken in YouTubes automatischen Untertiteln: " + nEq(F, fact.n, "Videos") + " der " +
          F.num(ctx.value("meta.channels_visible", null)) + " Kanäle, jede Nennung gezählt. " + stand(ctx),
      });
      var hl = guessHeadline(K, v.headline, AKARA_Q, answer);
      var cards = rows.map(function (r) {
        var c = K.sensorCard({ name: F.NBSP, icon: "closed-caption-outline", size: "xl", value: F.quote(r.top_wrong), secondary: F.NBSP });
        v.add(c);
        return { card: c, row: r };
      });
      el._p = { headline: hl, cards: cards };
    },
    step: function (el, ctx, n) {
      var p = el._p, F = ctx.fmt;
      if (!p) return;
      var on = n >= 1;
      p.headline.show(on);
      p.cards.forEach(function (c) {
        var name = c.card.querySelector(".sensor-name");
        if (name) name.textContent = on ? c.row.brand : F.NBSP;
        c.card.setSecondary(on ? "richtig geschrieben: " + F.num(c.row.right_n) + " von " + F.num(c.row.total) : F.NBSP);
      });
    },
  });

  // ---------- ein-geraet (raten) ----------
  // The four single devices with the most channels as sensor cards; the counts appear on the
  // click, the leaders in orange, with how many of their channels are here today.
  var GERAET_Q = "Welches einzelne Gerät stand bei den meisten Kanälen im Titel?";
  Deck.slide({
    id: "ein-geraet",
    title: "Ein Gerät",
    part: PART,
    speaker: "jan",
    type: "schaufenster",
    minutes: 0.75,
    steps: 1,
    skip: function (ctx) { return (ctx.fact().rows || []).length < 4; },
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var top = (fact.rows || []).slice().sort(function (a, b) { return b.channels - a.channels || b.videos - a.videos || (a.device < b.device ? -1 : 1); }).slice(0, 4);
      var maxCh = top[0].channels;
      var leaders = top.filter(function (r) { return r.channels === maxCh; });
      // the options in a fixed order that gives nothing away: by maker
      var shown = top.slice().sort(function (a, b) { return (a.maker + a.device).localeCompare(b.maker + b.device, "de"); });
      var here = {};
      (fact.channels || []).forEach(function (r) {
        if (r.ch !== SELF && ctx.room.has(r.ch)) here[r.device] = (here[r.device] || 0) + 1;
      });
      var total = ctx.value("meta.channels_visible", null);
      var names = leaders.map(function (r) { return r.maker + " " + r.device; });
      var answer = leaders.length > 1
        ? joinAnd(names) + " standen bei je " + F.num(maxCh) + " von " + F.num(total) + " Kanälen im Titel"
        : names[0] + " stand bei " + F.num(maxCh) + " von " + F.num(total) + " Kanälen im Titel";
      var v = K.view(el, {
        headline: GERAET_Q, layout: "6+6",
        subtitle: "Ein Kanal zählt, wenn das genaue Modell in einem seiner Titel steht, A/B-Titel und Shorts eingeschlossen. " + stand(ctx),
      });
      var hl = guessHeadline(K, v.headline, GERAET_Q, answer);
      var cards = shown.map(function (r) {
        var c = K.sensorCard({ name: r.maker + " " + r.device, icon: r.icon, size: "xl", value: F.EMPTY, unit: F.NBSP, secondary: F.NBSP });
        v.add(c);
        return { card: c, row: r, lead: r.channels === maxCh };
      });
      el._p = { headline: hl, cards: cards, here: here };
    },
    step: function (el, ctx, n) {
      var p = el._p, F = ctx.fmt;
      if (!p) return;
      var on = n >= 1;
      p.headline.show(on);
      p.cards.forEach(function (c) {
        var h = p.here[c.row.device] || 0;
        c.card.setValue(on ? F.num(c.row.channels) : F.EMPTY, on ? (c.row.channels === 1 ? "Kanal" : "Kanäle") : F.NBSP);
        c.card.setSecondary(on ? (ctx.room.count() ? F.num(h) + " davon heute hier" : "seit " + F.monthLong(c.row.first_day)) : F.NBSP);
        c.card.classList.toggle("tone-point", on && c.lead);
      });
    },
  });

  // ---------- links ----------
  // Every link in the current descriptions of long videos, sorted into kinds by its address.
  // Amazon is the answer (orange); the record description and the typical one on the right.
  var LINK_KINDS = {
    amazon: "Amazon", own_site: "Eigene Websites", social: "Social Media", own_short: "Eigene Kurzlinks",
    support: "Unterstützen & Merch", video: "YouTube-Videos", info: "Wissen & Doku", partner: "Andere Partnerlinks",
    brand: "Hersteller & Shops", shortener: "Fremde Kurzlinks", other: "Sonstiges",
  };
  var LINK_OWN = ["own_site", "social", "support"]; // "zu euch selbst": your sites, channels, support and merch
  Deck.slide({
    id: "links",
    title: "Links",
    part: PART,
    speaker: "jan",
    type: "zusammenhang",
    minutes: 0.75,
    skip: function (ctx) { return !(ctx.fact().rows || []).length; },
    enter: watchCharts,
    leave: unwatchCharts,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact(), val = fact.values || {}, rec = fact.record || {};
      var rows = (fact.rows || []).slice();
      var amazon = rows.filter(function (r) { return r.kind === "amazon"; })[0] || { share: 0 };
      var own = val.own_share != null ? val.own_share
        : rows.filter(function (r) { return LINK_OWN.indexOf(r.kind) >= 0; }).reduce(function (t, r) { return t + r.share; }, 0);
      var headline = "In euren Beschreibungen führen " + F.share(amazon.share) + " der Links zu Amazon und " + F.share(own) + " zu euren eigenen Seiten und Kanälen";
      var v = K.view(el, { headline: headline, fill: true, layout: "8+4" });
      var g = K.graphCard({
        context: "Alle " + F.num(val.links) + " Links in der aktuellen Beschreibung von " + F.num(fact.n) + " langen Videos der " +
          F.num(ctx.value("meta.channels_visible", null)) + " Kanäle, jeder einzeln gezählt, auch Vorlagen-Links; Art nach Adresse. " +
          "Eigene Seiten und Kanäle: Websites, Social Media, Unterstützen & Merch. " + stand(ctx),
      });
      v.add(g, { fill: true });
      el._chart = ctx.charts.bars(g.chartEl, {
        unit: "Anteil der Links", labels: "all", sort: "desc",
        format: function (x) { return F.pct(x); },
        rows: rows.map(function (r) {
          return { label: LINK_KINDS[r.kind] || r.kind, value: r.share * 100, color: r.kind === "amazon" ? "point" : null };
        }),
      });
      var record = K.sensorCard({
        name: "Rekord-Beschreibung", icon: "link-variant", size: "xl",
        value: F.num(rec.links), unit: "Links",
        secondary: ctx.title(rec.ch) + ", " + F.date(rec.published) + ": " + F.num(rec.amazon) + " zu Amazon, " + F.num(rec.own_short) + " eigene Kurzlinks",
      });
      var typical = K.sensorCard({ name: "Typische Beschreibung", icon: "text-box-outline", size: "l", value: F.num(val.median_links), unit: "Links",
        secondary: "Median der langen Videos" });
      v.add(K.stack([record, typical], { gap: "l" }));
    },
  });

  // The codes whose number is not the discount, as entity rows: a channel's yearly codes
  // (SUZ2024, SUZ2025 …) become one row; the state is the discount that stood next to them.
  function exceptionRows(ctx, rows) {
    var F = ctx.fmt;
    var groups = [], byPrefix = {};
    rows.forEach(function (r) {
      var key = r.ch + "|" + r.code.replace(/\d+$/, "");
      if (r.year && byPrefix[key]) { byPrefix[key].codes.push(r); return; }
      var g = { codes: [r], year: r.year };
      if (r.year) byPrefix[key] = g;
      groups.push(g);
    });
    groups.forEach(function (g) { g.videos = g.codes.reduce(function (t, c) { return t + c.videos; }, 0); });
    groups.sort(function (a, b) { return b.videos - a.videos || (a.codes[0].code < b.codes[0].code ? -1 : 1); });
    return groups.map(function (g) {
      var cs = g.codes.slice().sort(function (a, b) { return a.number - b.number; });
      var pcts = [];
      cs.forEach(function (c) { (c.pcts || []).forEach(function (x) { if (pcts.indexOf(x) < 0) pcts.push(x); }); });
      pcts.sort(function (a, b) { return a - b; });
      return {
        icon: "tag-outline",
        name: cs.length > 1 ? cs[0].code + " bis " + cs[cs.length - 1].number : cs[0].code,
        secondary: g.year ? "Jahreszahl" : cs[0].in_channel_name ? "Kanalname" : ctx.title(cs[0].ch),
        state: pcts.length > 1 ? F.num(pcts[0]) + " bis " + F.pct(pcts[pcts.length - 1], { digits: 0 }) : F.pct(pcts[0], { digits: 0 }),
      };
    });
  }

  // ---------- codes (raten, dann wir) ----------
  // A wall of tiles: one code per channel with its name and a number at the end. Click 1: the
  // number turns orange and becomes the discount; the facts on the right. Click 2: the codes whose
  // number is not the discount. Click 3: our own tile.
  var CODES_Q = "Was bedeutet die Zahl in euren Rabattcodes?";
  var MAX_CODES = 8;        // 3 × 3 tiles with ours
  var MAX_CODE_CHARS = 12;  // a longer code is cut off before its number in a tile
  Deck.slide({
    id: "codes",
    title: "Rabattcodes",
    part: PART,
    speaker: "jan",
    type: "schaufenster",
    minutes: 1,
    steps: 3,
    skip: function (ctx) { return !(ctx.fact().rows || []).length; },
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts, h = K.h;
      var fact = ctx.fact(), val = fact.values || {}, rec = fact.record || {};
      // one code per channel: the one in the most videos (ties: alphabetical)
      var best = {};
      (fact.rows || []).forEach(function (r) {
        if (!r.plain || r.ch === SELF || r.code.length > MAX_CODE_CHARS) return;
        var b = best[r.ch];
        if (!b || r.videos > b.videos || (r.videos === b.videos && r.code < b.code)) best[r.ch] = r;
      });
      var byUse = function (a, b) { return b.videos - a.videos || (a.ch < b.ch ? -1 : 1); };
      var all = Object.keys(best).map(function (k) { return best[k]; }).sort(byUse);
      var room = all.filter(function (r) { return ctx.room.has(r.ch); });
      var picks = room.slice(0, MAX_CODES);
      if (picks.length < 6) picks = picks.concat(all.filter(function (r) { return !ctx.room.has(r.ch); }).slice(0, 6 - picks.length));
      var mixed = picks.some(function (r) { return !ctx.room.has(r.ch); }) && picks.some(function (r) { return ctx.room.has(r.ch); });

      var share = val.number_and_pct ? val.number_is_pct / val.number_and_pct : 0;
      var words = fraction(share);
      var answer = "Die Zahl hinter eurem Namen ist " + (words ? "in " + words + " Fällen" : "in " + F.share(share) + " der Fälle") + " der Rabatt in Prozent";
      var v = K.view(el, { headline: CODES_Q, fill: true, layout: "8+4" });
      var hl = guessHeadline(K, v.headline, CODES_Q, answer);

      var tiles = picks.map(function (r) {
        var m = /^(.*?)(\d+)$/.exec(r.code) || [r.code, r.code, ""];
        var num = h("span", null, m[2]);
        var t = K.tile({ icon: "tag-outline", name: "", state: ctx.title(r.ch), color: mixed && ctx.room.has(r.ch) ? "room" : "rest" });
        var primary = t.querySelector(".primary");
        primary.appendChild(document.createTextNode(m[1]));
        primary.appendChild(num);
        return { tile: t, num: num, row: r };
      });
      var self = K.tile({ icon: "tag-off-outline", name: ctx.title(SELF), state: "Unbekannt", active: false });
      var grid = h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "var(--ha-space-3)", alignContent: "start", flex: "1", minHeight: "0" } },
        tiles.map(function (t) { return t.tile; }).concat([self]));
      var context = "Je Kanal der meistgenutzte Code mit dem Kanalnamen und einer Zahl am Ende, bei dem in derselben Zeile genau dieser Prozentsatz steht; " +
        "aus allen gespeicherten Beschreibungen" + (mixed ? ". Blau: heute hier." : room.length ? ", nur Kanäle im Raum" +
        (picks.length < room.length ? ", die " + F.num(picks.length) + " mit den meistgenutzten von " + F.num(room.length) + "." : ".") : ".") + " " + stand(ctx);
      v.add(K.card({ content: [grid, h("div", { class: "context" }, context)], class: "ha-graph" }), { fill: true });

      // the two most frequent percentages next to a code, and their share of all
      var hist = (fact.pct_hist || []).slice().sort(function (a, b) { return b.offers - a.offers || a.pct - b.pct; });
      var common = hist.slice(0, 2).map(function (r) { return r.pct; }).sort(function (a, b) { return a - b; });
      var offers = hist.reduce(function (t, r) { return t + r.offers; }, 0);
      var commonShare = offers ? hist.slice(0, 2).reduce(function (t, r) { return t + r.offers; }, 0) / offers : 0;
      var row = revealRow(K, "Auflösung zeigen");
      var facts = K.entitiesCard({
        rows: [
          { icon: "tag-outline", name: "Zahl = Rabatt", state: F.num(val.number_is_pct) + " von " + F.num(val.number_and_pct) },
          { icon: "percent", name: F.num(common[0]) + " oder " + F.pct(common[1], { digits: 0 }), secondary: "aller Codes mit Prozent", state: F.share(commonShare) },
          { icon: "trophy-outline", name: rec.code, secondary: [rec.brand, ctx.title(rec.ch)].filter(Boolean).join(" · "), state: F.pct(rec.pct, { digits: 0 }), color: "point" },
        ],
      });
      var mismatch = fact.mismatch || [];
      var exceptions = K.entitiesCard({ header: F.plural(mismatch.length, "Ausnahme", "Ausnahmen"), rows: exceptionRows(ctx, mismatch).slice(0, 3) });
      var subs = ctx.value("channels.fernbedient.subs", null);
      var ours = K.markdownCard({ text: [
        h("p", null, F.quote(ctx.value("codes.values.fernbedient.werbung_line", ""))),
        h("p", { class: "muted" }, [ctx.title(SELF), subs != null ? F.plural(subs, "Abo", "Abos") : null,
          F.plural(val.fernbedient_codes, "Rabattcode", "Rabattcodes"), F.plural(val.fernbedient_amazon, "Amazon-Link", "Amazon-Links")].filter(Boolean).join(" · ")),
      ] });
      v.add(K.stack([K.entitiesCard({ rows: [row] }), facts, exceptions, ours], { gap: "l" }));
      el._p = { headline: hl, row: row, facts: facts, exceptions: exceptions, ours: ours, self: self, tiles: tiles, point: C.color("point") };
    },
    step: function (el, ctx, n) {
      var p = el._p, F = ctx.fmt;
      if (!p) return;
      var on = n >= 1;
      p.headline.show(on);
      setRevealRow(p.row, on);
      // the cards on the right leave the flow when hidden, so the one shown sits under the switch
      ctx.kit.reveal(p.facts, n === 1, { gone: true });
      ctx.kit.reveal(p.exceptions, n === 2, { gone: true });
      ctx.kit.reveal(p.ours, n >= 3, { gone: true });
      ctx.kit.reveal(p.self, n >= 3);
      p.tiles.forEach(function (t) {
        t.num.style.color = on ? p.point : "";
        t.tile.setState(on ? F.pct(t.row.pct, { digits: 0 }) + " Rabatt" : ctx.title(t.row.ch));
      });
    },
  });
})();
