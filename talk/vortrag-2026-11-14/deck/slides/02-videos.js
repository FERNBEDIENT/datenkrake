/* 02-videos: chapter 01 „Videos & Shorts“ (Linus), see GLIEDERUNG.md slides 9 to 16.
 * Every number comes from deck-data.json (facts.<slide-id>, facts.was, meta) and is
 * formatted with Fmt. Everything about the room is computed from ctx.room at render time. */
(function () {
  "use strict";

  // ---------- small helpers ----------

  var WORDS = ["null", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"];

  // A factor in words when it is close to a whole number: 5,04 → "fünfmal", else "5,4-mal".
  function timesWord(F, f) {
    var r = Math.round(f);
    if (r >= 3 && r < WORDS.length && Math.abs(f - r) < 0.15) return WORDS[r] + "mal";
    return F.rate(f) + "-mal";
  }
  // "fast doppelt so viele" for 1,76; "doppelt so viele" for 2,0; else "1,4-mal so viele".
  function soViele(F, r) {
    if (r >= 1.95 && r < 2.05) return "doppelt so viele";
    if (r >= 1.65 && r < 1.95) return "fast doppelt so viele";
    return timesWord(F, r) + " so viele";
  }
  // A share 0..1 as a fraction word when it is close to one: 0,3345 → "ein Drittel"; else "35 %".
  function shareWord(F, s) {
    var fr = [[1 / 2, "die Hälfte"], [1 / 3, "ein Drittel"], [1 / 4, "ein Viertel"], [1 / 5, "ein Fünftel"],
      [2 / 3, "zwei Drittel"], [3 / 4, "drei Viertel"]];
    for (var i = 0; i < fr.length; i++) if (Math.abs(s - fr[i][0]) < 0.015) return { text: fr[i][1], word: true };
    return { text: F.share(s), word: false };
  }
  function ymd(iso) {
    var a = String(iso).slice(0, 10).split("-").map(Number);
    return { y: a[0], m: a[1], d: a[2] };
  }
  // 2008-02-21 → 2008.14 (position on a year axis)
  function decYear(iso) {
    var p = ymd(iso);
    var start = Date.UTC(p.y, 0, 1), end = Date.UTC(p.y + 1, 0, 1);
    return p.y + (Date.UTC(p.y, p.m - 1, p.d) - start) / (end - start);
  }
  function dayMs(iso) {
    var p = ymd(iso);
    return Date.UTC(p.y, p.m - 1, p.d, 12);
  }
  // "2026-06-20 – 2026-10-30" → ["2026-06-20", "2026-10-30"]
  function windowDays(win) {
    var m = String(win || "").match(/\d{4}-\d{2}-\d{2}/g);
    return m && m.length >= 2 ? m : null;
  }
  function zoomOf(el) {
    var z = parseFloat(getComputedStyle(el).getPropertyValue("--deck-zoom"));
    return isFinite(z) && z > 0 ? z : 2;
  }
  // Cut a text with "…" so that it fits into px at the given font size.
  function fit(C, text, px, avail) {
    text = String(text || "").replace(/\s+/g, " ").trim();
    if (avail <= 0) return "";
    if (C.textWidth(text, px) <= avail) return text;
    var lo = 0, hi = text.length;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (C.textWidth(text.slice(0, mid).replace(/[\s,;:.\-–|]+$/, "") + "…", px) <= avail) lo = mid; else hi = mid - 1;
    }
    return lo > 3 ? text.slice(0, lo).replace(/[\s,;:.\-–|]+$/, "") + "…" : "";
  }
  // "n = 13.896 Videos" with no-break spaces, so it never wraps inside
  function nEq(F, n, unit) {
    return "n" + F.NBSP + "=" + F.NBSP + F.num(n) + (unit ? F.NBSP + unit : "");
  }
  // Titles are data, but emoji in them render as colour glyphs on stage: leave them out.
  function plain(t) {
    return String(t || "").replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim();
  }
  // Guess slides swap the headline from the question to the answer. Both texts sit in the same
  // grid cell of the view headline, so it is as tall as the taller one from the start: nothing
  // below moves when the answer fades in, whatever font is loaded at render time.
  // → { show(answer: bool) }
  function guessHeadline(K, headline, question, answer) {
    headline.textContent = "";
    headline.style.display = "grid";
    var q = K.h("span", { style: { gridArea: "1 / 1" } }, question);
    var a = K.h("span", { style: { gridArea: "1 / 1" } }, answer);
    headline.appendChild(q);
    headline.appendChild(a);
    return { show: function (on) { K.reveal(q, !on); K.reveal(a, on); } };
  }
  // ECharts measures its box once. If the layout moves after render (the headline font finishing
  // its load with font-display: block), resize the charts of this slide while it is visible.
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
  function stand(ctx) {
    return "Stand " + ctx.value("meta.snapshot_label", ctx.fmt.EMPTY) + ".";
  }
  function dashed(C, z) {
    return { color: C.color("muted"), width: 1.5 * z, type: [4 * z, 4 * z] };
  }

  // ---------- 9. Kapitel ----------
  Deck.slide({
    id: "kapitel-videos",
    title: "Kapitel: Videos & Shorts",
    part: "videos",
    speaker: "linus",
    type: "kapitel",
    minutes: 0.25,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, h = K.h;
      var videos = ctx.value("was.values.videos", null);
      var shorts = ctx.value("was.values.shorts", null);
      var channels = ctx.value("meta.channels_visible", null);
      var line = videos == null ? null
        : F.num(videos) + " Videos von " + F.num(channels) + " Kanälen" + (shorts == null ? "." : ", " + F.num(shorts) + " davon Shorts.");
      var v = K.view(el, {});
      v.add(K.markdownCard({
        content: [h("h1", null, (Deck.PART_TITLES && Deck.PART_TITLES.videos) || "01 Videos & Shorts"), line ? h("p", { class: "muted" }, line) : null],
      }), { span: 7 });
    },
  });

  // ---------- 10. Erste Videos (raten) ----------
  // Timeline: one row per creator in the room, a dot at the date of the oldest public video,
  // its title next to the dot. Step 0 shows only the empty year axis.
  function firstVideosChart(ctx, el, rows, oldestKey) {
    var C = ctx.charts;
    var z = zoomOf(el);
    var W = el.clientWidth || 1500, H = el.clientHeight || 600;
    var top = 8 * z, bottom = 56 * z;
    var rowH = (H - top - bottom) / Math.max(1, rows.length);
    var nameSize = rowH >= 34 ? 14 * z : 12 * z;
    var noteSize = rowH >= 34 ? 12 * z : 10 * z;
    var showNotes = rowH >= 26;
    var cats = rows.map(function (r) { return r.label; });
    var left = cats.reduce(function (m, s) { return Math.max(m, C.textWidth(s, nameSize, 500)); }, 0) + 12 * z;
    var right = 16 * z;
    var xs = rows.map(function (r) { return decYear(r.date); });
    var minX = Math.floor(Math.min.apply(null, xs) / 2) * 2;
    var maxX = Math.ceil(Math.max.apply(null, xs) / 2) * 2;
    if (maxX - minX < 4) maxX = minX + 4;
    var plotW = W - left - right;
    var text = C.color("text"), muted = C.color("muted");
    var pts = rows.map(function (r, i) {
      var px = left + ((xs[i] - minX) / (maxX - minX)) * plotW;
      var side = px - left < plotW * 0.55 ? "right" : "left";
      var avail = side === "right" ? left + plotW - px - 14 * z : px - left - 14 * z;
      var note = showNotes ? fit(C, r.note, noteSize, avail) : "";
      var hi = r.key === oldestKey;
      return {
        value: [xs[i], r.label],
        itemStyle: { color: C.color(r.color) },
        label: { show: !!note, position: side, distance: 10 * z, formatter: note.replace(/\{/g, "(").replace(/\}/g, ")"),
          color: hi ? text : muted, fontSize: noteSize, fontWeight: hi ? 500 : 400 },
      };
    });
    var inst = C.init(el, {
      animationDurationUpdate: 400,
      grid: { left: left, right: right, top: top, bottom: bottom },
      xAxis: { type: "value", min: minX, max: maxX, interval: 2, name: "Jahr des ersten Videos", nameLocation: "middle", nameGap: 36 * z,
        axisLabel: { formatter: function (v) { return String(v); } }, splitLine: { show: false },
        axisLine: { show: true }, axisTick: { show: true, length: 4 * z } },
      yAxis: { type: "category", inverse: true, data: cats, splitLine: { show: true },
        axisLabel: { interval: 0, fontSize: nameSize, margin: 12 * z,
          color: function (v) { return rows.some(function (r) { return r.label === v && r.color !== "rest"; }) ? text : muted; } } },
      series: [{ type: "scatter", data: pts, symbolSize: 14 * z, z: 3,
        itemStyle: { borderColor: C.color("card"), borderWidth: 2 * z, opacity: 1 } }],
    });
    inst._pts = pts;
    return inst;
  }

  Deck.slide({
    id: "erste-videos",
    title: "Erste Videos",
    part: "videos",
    speaker: "linus",
    type: "schaufenster",
    minutes: 1.25,
    steps: 1,
    skip: function (ctx) { return !(ctx.fact().rows || []).length; },
    enter: watchCharts,
    leave: unwatchCharts,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var byKey = {};
      (fact.rows || []).forEach(function (r) { byKey[r.ch] = r; });
      var keys = ctx.room.keys().filter(function (k) { return byKey[k]; });
      var inRoom = keys.length > 0;
      if (!inRoom) {
        // nobody from the room: the oldest first videos of the whole scene, all grey
        keys = (fact.rows || []).filter(function (r) { return r.ch !== "fernbedient"; })
          .sort(function (a, b) { return a.first_date < b.first_date ? -1 : 1; }).slice(0, 12).map(function (r) { return r.ch; });
      }
      var rows = keys.map(function (k) { return byKey[k]; })
        .sort(function (a, b) { return a.first_date < b.first_date ? -1 : a.first_date > b.first_date ? 1 : 0; });
      var oldest = rows[0];
      var gapYears = oldest.days_to_second / 365.25;
      var question = inRoom ? "Wessen erstes Video ist das älteste hier im Raum?" : "Wessen erstes Video ist das älteste der Szene?";
      var answer = "Am Anfang war " + F.quote(plain(oldest.title));
      var v = K.view(el, { headline: question, fill: true });
      var hl = guessHeadline(K, v.headline, question, answer);
      var total = rows.length;
      var contextFor = function (shown) {
        var who = !inRoom ? "die " + F.num(shown) + " ältesten Kanäle"
          : shown < total ? "die " + F.num(shown) + " ältesten der " + F.num(total) + " Kanäle im Raum"
          : F.plural(total, "Kanal", "Kanäle") + " im Raum";
        return "Ältestes heute noch öffentliches Video je Kanal, " + who + ", Datum in Berliner Zeit. " + stand(ctx);
      };
      var g = K.graphCard({ context: contextFor(total > 9 ? total - 1 : total) });
      v.add(g, { span: 12, fill: true });
      // at most as many rows as fit at 30 px each; with a very full room the oldest ones stay
      var zz = zoomOf(g.chartEl);
      var maxRows = Math.max(5, Math.floor(((g.chartEl.clientHeight || 560) - 64 * zz) / (15 * zz)));
      if (rows.length > maxRows) rows = rows.slice(0, maxRows);
      g.setContext(contextFor(rows.length));
      var chartRows = rows.map(function (r) {
        var isOld = r.ch === oldest.ch;
        return {
          key: r.ch, label: ctx.title(r.ch), date: r.first_date,
          color: isOld ? "point" : inRoom ? "room" : "rest",
          note: isOld ? F.dateNum(r.first_date) + (gapYears >= 1 ? " · nächstes Video erst " + ymd(r.second_date).y : "") : plain(r.title),
        };
      });
      el._p = { headline: hl,
        chart: firstVideosChart(ctx, g.chartEl, chartRows, oldest.ch) };
    },
    step: function (el, ctx, n) {
      var p = el._p;
      if (!p) return;
      var on = n >= 1;
      p.headline.show(on);
      p.chart.setOption({
        yAxis: { axisLabel: { show: on } },
        series: [{ data: p.chart._pts.map(function (d) {
          return { value: d.value, itemStyle: Object.assign({}, d.itemStyle, { opacity: on ? 1 : 0 }), label: Object.assign({}, d.label, { show: on && d.label.show }) };
        }) }],
      });
    },
  });

  // ---------- 11. Shorts ----------
  Deck.slide({
    id: "shorts",
    title: "Shorts",
    part: "videos",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 1,
    skip: function (ctx) { return !(ctx.fact().series || []).length; },
    enter: watchCharts,
    leave: unwatchCharts,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var ser = fact.series.slice().sort(function (a, b) { return a.year - b.year; });
      var last = ser[ser.length - 1];
      var snapYear = ymd(ctx.value("meta.snapshot_utc", "")).y;
      var cross = ser.filter(function (r) { return r.shorts > r.long && r.year >= 2010; })[0];
      var headline = cross
        ? cross.year + (cross.year >= snapYear ? " wird" : " wurde") + " zum ersten Mal mehr hochkant gefilmt"
        : "Lange Videos liegen noch vorn, aber die Shorts holen auf";
      var v = K.view(el, { headline: headline, fill: true });
      var days = windowDays(fact.window);
      var g = K.graphCard({
        header: "Uploads je Jahr", icon: "chart-line",
        context: "Videos der " + F.num(ctx.value("meta.channels_visible", null)) + " Kanäle je Jahr, nur heute noch öffentliche, " + last.year +
          (days ? " bis " + F.dayMonth(days[1]) : "") + "; " + nEq(F, fact.n, "Videos") + ".",
      });
      v.add(g, { span: 8, fill: true });

      // Shorts record: the creator in the room with the highest share of Shorts
      var rows = (fact.rows || []).filter(function (r) { return r.ch !== "fernbedient" && r.videos >= 20; });
      var present = rows.filter(function (r) { return ctx.room.has(r.ch); });
      var pool = present.length ? present : rows;
      var rec = pool.slice().sort(function (a, b) { return b.short_share - a.short_share; })[0];
      if (rec) {
        v.add(K.sensorCard({
          name: present.length ? "Shorts-Rekord im Raum" : "Shorts-Rekord der Szene", icon: "phone-rotate-portrait",
          value: F.share(rec.short_share), unit: "Shorts", size: "xl", tone: present.length ? "room" : null,
          secondary: ctx.title(rec.ch) + ", " + F.num(rec.shorts) + " von " + F.num(rec.videos) + " Videos",
        }), { span: 4 });
      }

      var launch = ctx.value("shorts.values.shorts_launch_de", null);
      var years = ser.map(function (r) { return String(r.year); });
      ctx.charts.line(g.chartEl, {
        x: { type: "category", data: years, unit: "Jahr der Veröffentlichung" },
        y: { unit: "Videos", format: F.short },
        marks: launch && years.indexOf(String(ymd(launch).y)) >= 0 ? [{ x: String(ymd(launch).y), label: "Shorts in Deutschland ab " + F.date(launch) }] : [],
        series: [
          { name: "Shorts", color: "point", data: ser.map(function (r) { return r.shorts; }), endLabelText: "Shorts " + F.num(last.shorts) },
          { name: "Lange Videos", color: "rest", data: ser.map(function (r) { return r.long; }), endLabelText: "Lange Videos " + F.num(last.long) },
        ],
      });
    },
  });

  // ---------- 12. IFA (Jan Pörtner) ----------
  Deck.slide({
    id: "ifa",
    title: "IFA",
    part: "videos",
    speaker: "linus",
    type: "schaufenster",
    minutes: 0.5,
    requires: ["jan_poertner"],
    skip: function (ctx) { return !(ctx.fact().series || []).length; },
    enter: watchCharts,
    leave: unwatchCharts,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var fact = ctx.fact(), val = fact.values || {};
      var days = fact.series;
      var recDay = val.jan_poertner_day;
      var shorts = val.jan_poertner_shorts, uploads = val.jan_poertner_uploads;
      var what = shorts === uploads ? "Shorts" : "Videos";
      var headline = ctx.title("jan_poertner") + " hat an einem einzigen IFA-Tag " + F.num(shorts === uploads ? shorts : uploads) + " " + what + " hochgeladen";
      var v = K.view(el, { headline: headline, fill: true });
      var g = K.graphCard({
        header: ctx.title("jan_poertner") + " · Uploads je Tag", icon: "chart-bar",
        context: "Uploads je Kalendertag in Berliner Zeit. Gestrichelt: der zweitgrößte Upload-Tag eines Kanals überhaupt. " + stand(ctx),
      });
      v.add(g, { span: 8, fill: true });

      var z = zoomOf(g.chartEl);
      var room = C.color("room"), point = C.color("point");
      var maxV = Math.max.apply(null, days.map(function (d) { return d.uploads; }).concat([val.second_uploads || 0]));
      var sc = C.scale(maxV, 4);
      var showDays = { 1: 1, 7: 1, 14: 1, 21: 1, 28: 1 };
      var cats = days.map(function (d) { return F.dayMonth(d.day); });
      var yLeft = C.textWidth(F.num(sc.max), 12 * z) + 8 * z;
      el._chart = C.init(g.chartEl, {
        grid: { left: yLeft, right: 16 * z, top: 64 * z, bottom: 60 * z },
        xAxis: { type: "category", data: cats, name: "Tag im " + F.monthLong(days[0].day), nameLocation: "middle", nameGap: 36 * z,
          axisLabel: { interval: function (i) { return !!showDays[ymd(days[i].day).d]; } } },
        yAxis: { type: "value", min: 0, max: sc.max, interval: sc.step, name: "Uploads", nameGap: 40 * z,
          nameTextStyle: { align: "left", padding: [0, 0, 0, -yLeft] }, axisLabel: { formatter: F.num } },
        series: [{
          type: "bar", barCategoryGap: "20%",
          data: days.map(function (d) {
            var hi = d.day === recDay;
            return { value: d.uploads, itemStyle: { color: hi ? point : room, borderRadius: [2 * z, 2 * z, 0, 0] },
              label: { show: hi, position: "top", distance: 6 * z, formatter: F.num(d.uploads), color: C.color("text"), fontSize: 14 * z, fontWeight: 500 } };
          }),
          markLine: val.second_uploads ? { silent: true, symbol: "none", animation: false, lineStyle: dashed(C, z),
            label: { position: "insideEndTop", formatter: "Platz 2: " + F.num(val.second_uploads) + " an einem Tag, " + ctx.title(val.second_ch),
              color: C.color("muted"), fontSize: 12 * z, distance: 4 * z },
            data: [{ yAxis: val.second_uploads }] } : undefined,
        }],
      });
    },
  });

  // ---------- 13. Länger ----------
  Deck.slide({
    id: "laenger",
    title: "Länger",
    part: "videos",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 0.75,
    skip: function (ctx) { return !(ctx.fact().series || []).length; },
    enter: watchCharts,
    leave: unwatchCharts,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var fact = ctx.fact(), val = fact.values || {};
      var ser = fact.series.slice().sort(function (a, b) { return a.year - b.year; });
      // the base year is the one whose median the pipeline stored as median_2014_min
      var base = ser.filter(function (r) { return r.median_min === val.median_2014_min; })[0] || ser[0];
      var last = ser[ser.length - 1];
      var factor = last.median_min / base.median_min;
      var headline = "Ein typisches Video dauert heute " + timesWord(F, factor) + " so lange wie " + base.year;
      var v = K.view(el, { headline: headline, fill: true });
      var days = windowDays(fact.window);
      var g = K.graphCard({
        header: "Median-Länge je Jahr", icon: "timer-outline",
        context: "Median je Jahr, ohne Shorts und Livestreams über einer Stunde, " + last.year +
          (days ? " bis " + F.dayMonth(days[1]) : "") + "; " + nEq(F, fact.n, "Videos") + ".",
      });
      v.add(g, { span: 8, fill: true });
      var z = zoomOf(g.chartEl);
      var shown = ser.filter(function (r) { return r.year >= base.year; });
      var point = C.color("point");
      var durLabel = function (min) { return F.dur(min * 60) + F.NBSP + "Min."; };
      C.line(g.chartEl, {
        x: { type: "category", data: shown.map(function (r) { return String(r.year); }), unit: "Jahr der Veröffentlichung" },
        y: { unit: "Minuten", format: F.num },
        rightPad: 40,
        series: [{
          name: "Median", color: "rest", markers: true, endLabel: false,
          data: shown.map(function (r) {
            var hi = r.year === base.year || r.year === last.year;
            if (!hi) return { value: r.median_min, symbolSize: 0 };
            // the first label stands above its point, starting at the point (the axis is right next to it);
            // the point colour marks only today's value, the base year stays grey
            var first = r.year === base.year;
            return { value: r.median_min, symbolSize: 12 * z, itemStyle: { color: first ? C.color("rest") : point },
              label: { show: true, position: "top", align: first ? "left" : "center", distance: (first ? 22 : 10) * z,
                offset: first ? [-6 * z, 0] : [0, 0], formatter: durLabel(r.median_min),
                color: C.color("text"), fontSize: 14 * z, fontWeight: 500 } };
          }),
        }],
      });
    },
  });

  // ---------- 14. Acht Minuten (raten) ----------
  Deck.slide({
    id: "acht-minuten",
    title: "Acht Minuten",
    part: "videos",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 1,
    steps: 1,
    skip: function (ctx) { return !(ctx.fact().series || []).length; },
    enter: watchCharts,
    leave: unwatchCharts,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var fact = ctx.fact(), val = fact.values || {};
      var mark = val.midroll_threshold_s;
      var bins = fact.series.slice().sort(function (a, b) { return a.bin_s - b.bin_s; });
      var w = bins.length > 1 ? bins[1].bin_s - bins[0].bin_s : 10;
      var lo = bins[0].bin_s, hi = bins[bins.length - 1].bin_s + w;
      var days = windowDays(fact.window);
      var question = "Was passiert hier bei " + F.dur(mark) + "?";
      var answer = "Knapp über " + F.dur(mark) + " Minuten gibt es " + soViele(F, val.ratio) + " Videos wie knapp darunter";
      var v = K.view(el, { headline: question, fill: true });
      var hl = guessHeadline(K, v.headline, question, answer);
      var since = days ? ymd(days[0]).y : null;
      var g = K.graphCard({
        header: "Videolänge", icon: "chart-histogram",
        context: "Lange Videos" + (since ? " seit " + since : "") + " in " + F.num(w) + "-Sekunden-Schritten, mit Premieren und Livestreams; " + nEq(F, fact.n, "Videos") + ". " + stand(ctx),
      });
      v.add(g, { span: 8, fill: true });

      // the comparison behind the headline, as entity states
      var a0 = mark - 3 * w, a1 = mark - 1, b1 = mark + 3 * w - 1;
      var card = K.entitiesCard({
        header: since ? "Seit " + since : "Videos",
        rows: [
          { icon: "timer-outline", name: F.dur(mark) + " bis " + F.dur(b1), state: F.plural(val.from_8_00_to_8_29, "Video", "Videos"), color: "point" },
          { icon: "timer-outline", name: F.dur(a0) + " bis " + F.dur(a1), state: F.plural(val.from_7_30_to_7_59, "Video", "Videos"), color: "rest" },
          { icon: "sigma", name: "Verhältnis", state: F.factor(val.ratio) },
        ],
      });
      v.add(card, { span: 4 });

      var z = zoomOf(g.chartEl);
      var sc = C.scale(Math.max.apply(null, bins.map(function (b) { return b.ab_2022; })), 4);
      var yLeft = C.textWidth(F.num(sc.max), 12 * z) + 8 * z;
      var W = g.chartEl.clientWidth || 1000;
      var barW = Math.max(2, ((W - yLeft - 16 * z) / bins.length) * 0.86);
      var inst = C.init(g.chartEl, {
        animationDurationUpdate: 400,
        grid: { left: yLeft, right: 16 * z, top: 64 * z, bottom: 60 * z },
        xAxis: { type: "value", min: lo, max: hi, interval: 30, name: "Länge (Minuten:Sekunden)", nameLocation: "middle", nameGap: 36 * z,
          axisLabel: { formatter: function (s) { return F.dur(s); } }, splitLine: { show: false } },
        yAxis: { type: "value", min: 0, max: sc.max, interval: sc.step, name: "Videos", nameGap: 40 * z,
          nameTextStyle: { align: "left", padding: [0, 0, 0, -yLeft] }, axisLabel: { formatter: F.num } },
        series: [{ type: "bar", barWidth: barW, data: [] }],
      });
      el._p = { headline: hl, card: card, inst: inst, bins: bins, w: w, mark: mark, z: z };
    },
    step: function (el, ctx, n) {
      var p = el._p;
      if (!p) return;
      var C = ctx.charts, F = ctx.fmt, on = n >= 1, z = p.z;
      p.headline.show(on);
      ctx.kit.reveal(p.card, on);
      p.inst.setOption({
        series: [{
          data: p.bins.map(function (b) {
            var hit = on && b.bin_s >= p.mark && b.bin_s < p.mark + 3 * p.w;
            return { value: [b.bin_s + p.w / 2, b.ab_2022], itemStyle: { color: C.color(hit ? "point" : "rest"), borderRadius: [2 * z, 2 * z, 0, 0] } };
          }),
          markLine: { silent: true, symbol: "none", animation: false, lineStyle: dashed(C, z),
            label: { color: C.color("muted"), fontSize: 12 * z, position: "end", distance: 4 * z,
              formatter: F.dur(p.mark) + ": ab hier Werbung mitten im Video" },
            data: on ? [{ xAxis: p.mark }] : [] },
        }],
      });
    },
  });

  // ---------- 15. Abos ----------
  Deck.slide({
    id: "abos",
    title: "Abos",
    part: "videos",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 0.75,
    skip: function (ctx) { return !(ctx.fact().rows || []).length; },
    enter: watchCharts,
    leave: unwatchCharts,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact(), val = fact.values || {};
      var all = (fact.rows || []).filter(function (r) { return r.ch !== "fernbedient"; });
      var top = all.slice().sort(function (a, b) { return b.gain - a.gain; })[0];
      var topKey = val.top_ch || top.ch;
      var topRow = all.filter(function (r) { return r.ch === topKey; })[0] || top;
      var days = windowDays(fact.window);
      var sw = shareWord(F, val.top_share != null ? val.top_share : topRow.share);
      var headline = "Seit dem " + (days ? F.dayMonth(days[0]) : "Sommer") + (sw.word ? " ging " : " gingen ") + sw.text + " aller neuen Abos an " + ctx.title(topKey);
      var v = K.view(el, { headline: headline, fill: true });

      var contextFor = function (shown) {
        return "Zuwachs der angezeigten Abozahl vom " + (days ? F.date(days[0]) + " bis " + F.date(days[1]) : "") +
          "; YouTube rundet große Kanäle auf drei Stellen. Gezeigt: die " + F.num(shown) + " größten Zuwächse der " +
          F.num(ctx.value("meta.channels_visible", all.length)) + " Kanäle.";
      };
      var g = K.graphCard({ context: contextFor(16) });
      v.add(g, { span: 8, fill: true });
      // as many of the biggest gains as fit at a readable row height (each row 38 px on stage)
      var z = zoomOf(g.chartEl);
      var fitRows = Math.max(6, Math.min(16, Math.floor(((g.chartEl.clientHeight || 500) - 60 * z) / (19 * z))));
      var rows = all.filter(function (r) { return r.gain > 0; }).sort(function (a, b) { return b.gain - a.gain; }).slice(0, fitRows);
      g.setContext(contextFor(rows.length));
      ctx.charts.bars(g.chartEl, {
        unit: "Neue Abos", room: ctx.room, format: F.short, axisFormat: F.short,
        rows: rows.map(function (r) {
          var isTop = r.ch === topKey;
          return { label: ctx.title(r.ch), key: r.ch, value: r.gain, color: isTop ? "point" : undefined,
            labelText: isTop ? F.short(r.gain) + " von " + F.short(val.gain_total) : undefined };
        }),
      });
    },
  });

  // ---------- 16. Serverschrank (Richard Polzer) ----------
  Deck.slide({
    id: "serverschrank",
    title: "Serverschrank",
    part: "videos",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 0.75,
    requires: ["richard_polzer"],
    skip: function (ctx) { return !(ctx.fact().series || []).length; },
    enter: watchCharts,
    leave: unwatchCharts,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var fact = ctx.fact(), val = fact.values || {};
      var name = ctx.title("richard_polzer");
      var before = new Date(dayMs(val.published) - 86400000).toISOString().slice(0, 10);
      var headline = name + " gewann von " + F.MONTHS_LONG[ymd(val.first_day).m - 1] + " bis " + F.MONTHS_LONG[ymd(before).m - 1] + " " +
        F.plural(val.gain_before, "Abo", "Abos") + " – dann kam der Serverschrank";
      var v = K.view(el, { headline: headline, fill: true });
      var g = K.graphCard({
        header: name + " · Abonnenten", icon: "youtube-subscription",
        context: "Angezeigte Abozahl, höchster Wert je Tag (unter 1.000 zeigt YouTube die genaue Zahl), " + F.date(val.first_day) + " bis " + F.date(val.last_day) + ".",
      });
      v.add(g, { span: 8, fill: true });

      // the video itself, like a templated markdown card; views only as context (new counting)
      var views = fact.views || [];
      var lastViews = views.length ? views[views.length - 1] : null;
      v.add(K.markdownCard({
        title: F.quote(plain(val.title)),
        text: ["Hochgeladen am " + F.date(val.published)].concat(lastViews
          ? [K.h("p", { class: "muted" }, F.plural(lastViews.views, "Aufruf", "Aufrufe", F.num) + " bis " + F.date(lastViews.day) + ", nach YouTubes neuer Zählweise")] : []),
      }), { span: 4 });

      var ser = fact.series;
      var subs = ser.map(function (d) { return d.subs; });
      var lo = Math.floor((Math.min.apply(null, subs) - 10) / 50) * 50;
      var hi = Math.ceil(Math.max.apply(null, subs) / 50) * 50;
      var inst = C.line(g.chartEl, {
        x: { type: "time", unit: "Datum", min: dayMs(ser[0].day), max: dayMs(ser[ser.length - 1].day), format: function (t) { return F.month(new Date(t)); } },
        y: { unit: "Abos", min: lo, max: hi, interval: 50, format: F.num },
        marks: [{ x: dayMs(val.published), label: "Video vom " + F.dayMonth(val.published) }],
        series: [{
          name: "Abos", color: "room", step: "end",
          data: ser.map(function (d) { return [dayMs(d.day), d.subs]; }),
          endLabelText: F.signed(val.gain_after, true) + " in " + F.plural(val.days_after, "Tag", "Tagen"),
        }],
      });
      // HA history graphs have no vertical grid; the time axis' week lines are only noise here
      inst.setOption({ xAxis: { splitLine: { show: false }, axisLine: { show: true } } });
    },
  });
})();
