/* 02-videos: chapter 01 „Videos & Shorts“ (Linus), see GLIEDERUNG.md slides 9 to 16.
 * Every number comes from deck-data.json (facts.<slide-id>, facts.was, meta) and is
 * formatted with Fmt. Everything about the room is computed from ctx.room at render time.
 * Colours (CONTRACT.md): a chart with only creators in the room is grey with the answer in
 * orange; a chart that mixes room and scene shows the room in blue and says „Blau: heute hier.“ */
(function () {
  "use strict";

  // ---------- small helpers ----------

  var SPEAKERS = { linus: "Linus", jan: "Jan" };

  // "fast doppelt so viele" for 1,76; "doppelt so viele" for 2,0; else "1,4-mal so viele".
  function soViele(F, r) {
    if (r >= 1.95 && r < 2.05) return "doppelt so viele";
    if (r >= 1.65 && r < 1.95) return "fast doppelt so viele";
    return F.rate(r) + "-mal so viele";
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
  function daysBetween(a, b) {
    return Math.round((dayMs(b) - dayMs(a)) / 86400000);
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
  // ECharts reads {…} in label strings as rich-text markup
  function safeLabel(s) {
    return String(s).replace(/\{/g, "(").replace(/\}/g, ")");
  }
  // "n = 13.896 Videos" with no-break spaces, so it never wraps inside
  function nEq(F, n, unit) {
    return "n" + F.NBSP + "=" + F.NBSP + F.num(n) + (unit ? F.NBSP + unit : "");
  }
  // Titles are data, but emoji in them render as colour glyphs on stage: leave them out.
  function plain(t) {
    return String(t || "").replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim();
  }
  function stand(ctx) {
    return "Stand " + ctx.value("meta.snapshot_label", ctx.fmt.EMPTY) + ".";
  }
  function dashed(C, z) {
    return { color: C.color("muted"), width: 1.5 * z, type: [4 * z, 4 * z] };
  }
  // Does a chart with these rows show blue? Only when it mixes the room with other channels.
  function showsBlue(C, rows, room) {
    var r = C.autoRoom(rows, room);
    return rows.some(function (row) { return C.rowColor(row, r) === "room"; });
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
  // The reveal as HA shows it: an automation row whose switch flips (as on `herzen`).
  function revealRow(K, name) {
    return K.entityRow({ icon: "robot", color: "active", name: name, secondary: "Automation", toggle: false });
  }
  function setRevealRow(row, on) {
    row.toggle.set(on);
    row.setSecondary(on ? "Gerade eben" : "Automation");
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

  // ---------- 9. Kapitel ----------
  // The HA view header itself: chapter name, one line from the data, the speaker and the
  // chapter's key numbers as badges. No card.
  Deck.slide({
    id: "kapitel-videos",
    title: "Kapitel: Videos & Shorts",
    part: "videos",
    speaker: "linus",
    type: "kapitel",
    minutes: 0.25,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var videos = ctx.value("was.values.videos", null);
      var shorts = ctx.value("was.values.shorts", null);
      var hours = ctx.value("was.values.hours", null);
      var channels = ctx.value("meta.channels_visible", null);
      var snap = ctx.value("meta.snapshot_utc", null);
      var title = ((Deck.PART_TITLES && Deck.PART_TITLES.videos) || "Videos & Shorts").replace(/^\d+\s*/, "");
      var badges = [K.personBadge({ name: SPEAKERS[ctx.slide.speaker] || ctx.slide.speaker, stateText: "spricht", size: "l", showState: true })];
      if (videos != null) badges.push(K.badge({ icon: "video-outline", label: "Videos", content: F.short(videos), size: "l" }));
      if (shorts != null) badges.push(K.badge({ icon: "phone-rotate-portrait", label: "davon Shorts", content: F.short(shorts), size: "l" }));
      if (hours != null) badges.push(K.badge({ icon: "timer-outline", label: "Stunden Material", content: F.short(hours), size: "l" }));
      K.view(el, {
        headline: title,
        subtitle: channels != null && snap ? "Alles, was die " + F.num(channels) + " Kanäle bis zum " + F.date(snap) + " hochgeladen haben." : null,
        badges: badges,
      });
    },
  });

  // ---------- 10. Erste Videos (raten) ----------
  // Timeline: one row per creator in the room, a dot at the date of the oldest public video.
  // Step 0: grey dots without names (the positions alone don't say whose). Step 1: names, the
  // oldest dot in orange with its gap to the next video, two more titles.
  function firstVideosChart(ctx, el, rows, oldestKey, noteKeys) {
    var C = ctx.charts;
    var z = zoomOf(el);
    var W = el.clientWidth || 1000, H = el.clientHeight || 600;
    var top = 8 * z, bottom = 30 * z;
    var size = 14 * z;
    var cats = rows.map(function (r) { return r.label; });
    var left = cats.reduce(function (m, s) { return Math.max(m, C.textWidth(s, size, 400)); }, 0) + 12 * z;
    var right = 16 * z;
    var xs = rows.map(function (r) { return decYear(r.date); });
    var minX = Math.floor(Math.min.apply(null, xs) / 2) * 2;
    var maxX = Math.ceil(Math.max.apply(null, xs) / 2) * 2;
    if (maxX - minX < 4) maxX = minX + 4;
    var plotW = W - left - right;
    var text = C.color("text"), muted = C.color("muted");
    var marks = rows.map(function (r, i) {
      var px = left + ((xs[i] - minX) / (maxX - minX)) * plotW;
      var side = px - left < plotW * 0.5 ? "right" : "left";
      var avail = side === "right" ? left + plotW - px - 16 * z : px - left - 16 * z;
      var note = noteKeys[r.key] ? fit(C, r.note, size, avail) : "";
      return { x: xs[i], label: r.label, oldest: r.key === oldestKey, note: note, side: side };
    });
    function data(on) {
      return marks.map(function (m) {
        return {
          value: [m.x, m.label],
          itemStyle: { color: C.color(on && m.oldest ? "point" : "rest"), opacity: 1 },
          label: { show: on && !!m.note, position: m.side, distance: 10 * z, formatter: safeLabel(m.note),
            color: m.oldest ? text : muted, fontSize: size, fontWeight: m.oldest ? 500 : 400 },
        };
      });
    }
    var inst = C.init(el, {
      animationDurationUpdate: 400,
      grid: { left: left, right: right, top: top, bottom: bottom },
      xAxis: { type: "value", min: minX, max: maxX, interval: 2,
        axisLabel: { formatter: function (v) { return String(v); } }, splitLine: { show: false },
        axisLine: { show: true }, axisTick: { show: true, length: 4 * z } },
      yAxis: { type: "category", inverse: true, data: cats, splitLine: { show: true },
        axisLabel: { show: false, interval: 0, fontSize: size, margin: 12 * z, color: text } },
      series: [{ type: "scatter", data: data(false), symbolSize: 14 * z, z: 3,
        itemStyle: { borderColor: C.color("card"), borderWidth: 2 * z, opacity: 1 } }],
    });
    inst._data = data;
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
        // nobody from the room: the oldest first videos of the whole scene
        keys = (fact.rows || []).filter(function (r) { return r.ch !== "fernbedient"; })
          .sort(function (a, b) { return a.first_date < b.first_date ? -1 : a.first_date > b.first_date ? 1 : a.ch < b.ch ? -1 : 1; })
          .slice(0, 12).map(function (r) { return r.ch; });
      }
      var rows = keys.map(function (k) { return byKey[k]; })
        .sort(function (a, b) { return a.first_date < b.first_date ? -1 : a.first_date > b.first_date ? 1 : a.ch < b.ch ? -1 : 1; });
      var oldest = rows[0];
      var gapYears = oldest.days_to_second / 365.25;
      var question = inRoom ? "Wessen erstes Video ist das älteste hier im Raum?" : "Wessen erstes Video ist das älteste der Szene?";
      var answer = "Am Anfang war " + F.quote(plain(oldest.title));
      var v = K.view(el, { headline: question, fill: true, layout: "8+4" });
      var hl = guessHeadline(K, v.headline, question, answer);
      var total = rows.length;
      var contextFor = function (shown) {
        var who = !inRoom ? "die " + F.num(shown) + " ältesten Kanäle der Szene"
          : shown < total ? "die " + F.num(shown) + " ältesten der " + F.num(total) + " Kanäle im Raum"
          : "nur Kanäle im Raum (" + F.num(total) + ")";
        return "Ältestes heute noch öffentliches Video je Kanal, " + who + ", Datum in Berliner Zeit. " + stand(ctx);
      };
      var g = K.graphCard({ context: contextFor(total > 9 ? total - 1 : total) });
      v.add(g, { fill: true });

      // the reveal switch, and the answer as the channel's entity: who, and on which day
      var row = revealRow(K, "Namen zeigen");
      var tile = K.tile({ icon: "youtube", color: "point", name: ctx.title(oldest.ch), state: "Erstes Video am " + F.date(oldest.first_date) });
      v.add(K.stack([K.entitiesCard({ rows: [row] }), tile], { gap: "l" }));

      // as many rows as fit with 28 px names (34 px per row); in a very full room the oldest stay
      var z = zoomOf(g.chartEl);
      var maxRows = Math.max(5, Math.floor(((g.chartEl.clientHeight || 560) - 38 * z) / (17 * z)));
      if (rows.length > maxRows) rows = rows.slice(0, maxRows);
      g.setContext(contextFor(rows.length));
      // titles next to the dot: only the oldest (its gap), the second oldest and the newest
      var noteKeys = {};
      noteKeys[oldest.ch] = true;
      if (rows.length > 2) { noteKeys[rows[1].ch] = true; noteKeys[rows[rows.length - 1].ch] = true; }
      var chartRows = rows.map(function (r) {
        var isOld = r.ch === oldest.ch;
        return {
          key: r.ch, label: ctx.title(r.ch), date: r.first_date,
          note: isOld ? (gapYears >= 1 ? "nächstes Video erst " + ymd(r.second_date).y : "") : plain(r.title),
        };
      });
      el._p = { headline: hl, row: row, tile: tile, chart: firstVideosChart(ctx, g.chartEl, chartRows, oldest.ch, noteKeys) };
    },
    step: function (el, ctx, n) {
      var p = el._p;
      if (!p) return;
      var on = n >= 1;
      p.headline.show(on);
      setRevealRow(p.row, on);
      ctx.kit.reveal(p.tile, on);
      p.chart.setOption({ yAxis: { axisLabel: { show: on } }, series: [{ data: p.chart._data(on) }] });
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
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var fact = ctx.fact();
      var ser = fact.series.slice().sort(function (a, b) { return a.year - b.year; });
      var last = ser[ser.length - 1];
      var snapIso = ctx.value("meta.snapshot_utc", null);
      var snapYear = snapIso ? ymd(snapIso).y : null;
      var cross = ser.filter(function (r) { return r.shorts > r.long && r.year >= 2010; })[0];
      var headline = cross
        ? cross.year + (cross.year >= snapYear ? " wird" : " wurde") + " zum ersten Mal mehr hochkant gefilmt"
        : "Lange Videos liegen noch vorn, aber die Shorts holen auf";
      var partial = last.year === snapYear && snapIso ? "bis " + F.dayMonth(snapIso) : null;
      var v = K.view(el, { headline: headline, fill: true, layout: "8+4" });
      var g = K.graphCard({
        header: "Uploads je Jahr",
        context: "Videos der " + F.num(ctx.value("meta.channels_visible", null)) + " Kanäle je Jahr, nur heute noch öffentliche; " + last.year +
          (partial ? " " + partial : "") + "; " + nEq(F, fact.n, "Videos") + ".",
      });
      v.add(g, { fill: true });

      // Shorts record: the creator in the room with the highest share of Shorts
      var rows = (fact.rows || []).filter(function (r) { return r.ch !== "fernbedient" && r.videos >= 20; });
      var present = rows.filter(function (r) { return ctx.room.has(r.ch); });
      var pool = present.length ? present : rows;
      var rec = pool.slice().sort(function (a, b) { return b.short_share - a.short_share || (a.ch < b.ch ? -1 : 1); })[0];
      if (rec) {
        v.add(K.sensorCard({
          name: present.length ? "Shorts-Rekord im Raum" : "Shorts-Rekord der Szene", icon: "phone-rotate-portrait",
          value: F.share(rec.short_share), unit: "Shorts", size: "xl",
          secondary: ctx.title(rec.ch) + ", " + F.num(rec.shorts) + " von " + F.num(rec.videos) + " Videos",
        }));
      }

      var launch = ctx.value("shorts.values.shorts_launch_de", null);
      var years = ser.map(function (r) { return String(r.year); });
      var labels = { Shorts: "Shorts " + F.num(last.shorts), Lange: "Lange Videos " + F.num(last.long) };
      var inst = C.line(g.chartEl, {
        x: { type: "category", data: years, every: 2, partial: partial },
        y: { unit: "Videos", format: F.short },
        marks: launch && years.indexOf(String(ymd(launch).y)) >= 0 ? [{ x: String(ymd(launch).y), label: "Shorts in Deutschland ab " + F.date(launch) }] : [],
        series: [
          { name: "Shorts", color: "point", data: ser.map(function (r) { return r.shorts; }), endLabelText: "{m|}  " + labels.Shorts },
          { name: "Lange Videos", color: "rest", data: ser.map(function (r) { return r.long; }), endLabelText: "{m|}  " + labels.Lange },
        ],
      });
      // a short swatch in the line's colour in front of each end label, so the two crossing lines
      // keep their names (the text itself stays in text colour)
      var z = zoomOf(g.chartEl);
      var swatch = function (c) { return { m: { width: 14 * z, height: 3 * z, backgroundColor: C.color(c), borderRadius: 1.5 * z } }; };
      var cn = ["point", "rest"];
      var upd = inst.getOption().series.map(function (s) {
        var i = s.name === "Shorts" ? 0 : 1;
        return s.endLabel && s.endLabel.show ? { endLabel: { rich: swatch(cn[i]) } } : {};
      });
      inst.setOption({ series: upd });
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
      var name = ctx.title("jan_poertner");
      var headline = name + " hat an einem einzigen IFA-Tag " + F.num(shorts === uploads ? shorts : uploads) + " " + what + " hochgeladen";
      var v = K.view(el, { headline: headline, fill: true, layout: "12" });
      var monthUploads = days.reduce(function (s, d) { return s + d.uploads; }, 0);
      var monthShorts = days.reduce(function (s, d) { return s + d.shorts; }, 0);
      var g = K.graphCard({
        header: name + " · Uploads je Tag",
        context: "Uploads je Kalendertag in Berliner Zeit, " + F.monthLong(days[0].day) + ": " + nEq(F, monthUploads, "Uploads") + ", " +
          F.num(monthShorts) + " davon Shorts. Gestrichelt: der zweitgrößte Upload-Tag unter den " +
          F.num(ctx.value("meta.channels_visible", null)) + " Kanälen. " + stand(ctx),
      });
      v.add(g, { fill: true });

      var z = zoomOf(g.chartEl);
      var maxV = Math.max.apply(null, days.map(function (d) { return d.uploads; }).concat([val.second_uploads || 0]));
      var sc = C.scale(maxV, 4);
      var cats = days.map(function (d) { return F.dayMonth(d.day); });
      var yLeft = C.textWidth(F.num(sc.max), 12 * z) + 8 * z;
      // ticks a week apart from the first: 1., 8., 15., 22., 29.
      var firstD = ymd(days[0].day).d;
      el._chart = C.init(g.chartEl, {
        grid: { left: yLeft, right: 16 * z, top: 40 * z, bottom: 30 * z },
        xAxis: { type: "category", data: cats,
          axisLabel: { interval: function (i) { return (ymd(days[i].day).d - firstD) % 7 === 0; } } },
        yAxis: { type: "value", min: 0, max: sc.max, interval: sc.step, name: "Uploads", nameGap: 14 * z,
          nameTextStyle: { align: "left", padding: [0, 0, 0, -yLeft] }, axisLabel: { formatter: F.num } },
        series: [{
          type: "bar", barCategoryGap: "20%",
          data: days.map(function (d) {
            var hi = d.day === recDay;
            return { value: d.uploads, itemStyle: { color: C.color(hi ? "point" : "rest"), borderRadius: [2 * z, 2 * z, 0, 0] },
              label: { show: hi, position: "top", distance: 6 * z, formatter: F.num(d.uploads), color: C.color("text"), fontSize: 16 * z, fontWeight: 500 } };
          }),
          markLine: val.second_uploads ? { silent: true, symbol: "none", animation: false, lineStyle: dashed(C, z),
            label: { position: "insideEndTop", formatter: "Platz 2: " + F.num(val.second_uploads) + " an einem Tag (" + ctx.title(val.second_ch) + ")",
              color: C.color("muted"), fontSize: 12 * z, distance: 4 * z },
            data: [{ yAxis: val.second_uploads }] } : undefined,
        }],
      });
    },
  });

  // ---------- 13. Länger ----------
  // The same channels in the base year and now (laenger.values.same_channel). The scene median
  // against 2014 mostly measured which channels came later (2014 = 72 videos of 2 channels).
  // The dumbbells need one row per channel (facts.laenger.same_channel_rows); until the pipeline
  // has them, the slide shows the two numbers it already has.
  Deck.slide({
    id: "laenger",
    title: "Länger",
    part: "videos",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 0.75,
    skip: function (ctx) { var f = ctx.fact(); return !(f.values && f.values.same_channel && f.values.same_channel.median_factor); },
    enter: watchCharts,
    leave: unwatchCharts,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var fact = ctx.fact();
      var sc = fact.values.same_channel;
      var rows = (fact.same_channel_rows || []).filter(function (r) { return r.median_base_min > 0 && r.median_last_min > 0; });
      var snapIso = ctx.value("meta.snapshot_utc", null);
      var lastLabel = String(sc.last_year) + (snapIso && ymd(snapIso).y === sc.last_year ? " bis " + F.dayMonth(snapIso) : "");
      var headline = "Wer " + sc.base_year + " schon dabei war, macht heute " + F.rate(sc.median_factor) + "-mal so lange Videos";
      var allLonger = sc.channels_longer === sc.channels;
      var minVideos = sc.min_videos; // optional, written by the pipeline once it has the per-channel rows
      var who = "Kanäle mit " + (minVideos != null ? "mindestens " + F.num(minVideos) + " langen Videos" : "genug langen Videos") +
        " in beiden Jahren (" + F.num(sc.channels) + ")";
      var factorCard = function (secondary) {
        return K.sensorCard({ name: sc.last_year + " gegen " + sc.base_year, icon: "timer-outline", value: F.factor(sc.median_factor),
          size: "xl", tone: "point", secondary: secondary });
      };
      var longer = allLonger ? "alle " + F.num(sc.channels) + " Kanäle länger" : F.num(sc.channels_longer) + " von " + F.num(sc.channels) + " Kanälen länger";
      if (!rows.length) {
        // until the per-channel rows exist: the factor and how many channels got longer
        var v0 = K.view(el, { headline: headline, layout: "4+4+4" });
        v0.add(factorCard("Median der Faktoren je Kanal, " + sc.base_year + " gegen " + lastLabel));
        v0.add(K.sensorCard({ name: "Kanäle mit längeren Videos", icon: "youtube", value: F.num(sc.channels_longer), unit: "von " + F.num(sc.channels), size: "xl",
          secondary: who }));
        return;
      }
      // one row per channel, sorted by how much longer: a ring for the base year, a dot for now
      var v = K.view(el, { headline: headline, fill: true, layout: "8+4" });
      rows = rows.slice().sort(function (a, b) { return b.median_last_min / b.median_base_min - a.median_last_min / a.median_base_min || (a.ch < b.ch ? -1 : 1); });
      var keyed = rows.map(function (r) { return { key: r.ch }; });
      var room = C.autoRoom(keyed, ctx.room);
      var blue = showsBlue(C, keyed, ctx.room);
      var chartRows = rows.map(function (r) {
        var hi = C.rowColor({ key: r.ch }, room) === "room";
        return { label: ctx.title(r.ch), key: r.ch, values: [
          { value: r.median_base_min, color: "rest", label: null },
          { value: r.median_last_min, label: hi ? F.factor(r.median_last_min / r.median_base_min) : null },
        ] };
      });
      var g = K.graphCard({
        header: "Median-Länge je Kanal, " + sc.base_year + " → " + sc.last_year,
        context: "Median der Länge langer Videos je Kanal, " + sc.base_year + " (Ring) und " + lastLabel + " (Punkt), ohne Shorts und Livestreams über einer Stunde; " +
          who + "." + (blue ? " Blau: heute hier." : ""),
      });
      v.add(g, { fill: true });
      v.add(factorCard(longer + ", Median der Faktoren"));
      var mss = function (min) { return min === 0 ? "0:00" : F.dur(min * 60); };
      var inst = C.dots(g.chartEl, { rows: chartRows, unit: "Länge (Minuten:Sekunden)", format: mss, axisFormat: mss, room: ctx.room, labels: "none" });
      // the base-year value as a ring, so start and end read apart without a legend
      var z = zoomOf(g.chartEl);
      var data = inst.getOption().series[0].data.map(function (d, i) {
        if (i % 2) return d;
        return Object.assign({}, d, { itemStyle: { color: C.color("card"), borderColor: C.color("rest"), borderWidth: 3 * z, opacity: 1 } });
      });
      inst.setOption({ series: [{ data: data }] });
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
      var since = days ? ymd(days[0]).y : null;
      var markWords = mark % 60 === 0 ? F.num(mark / 60) + " Minuten" : F.dur(mark);
      var question = "Was passiert hier bei " + F.dur(mark) + "?";
      var answer = "Knapp über " + markWords + " gibt es " + soViele(F, val.ratio) + " Videos wie knapp darunter";
      var v = K.view(el, { headline: question, fill: true, layout: "8+4" });
      var hl = guessHeadline(K, v.headline, question, answer);
      var g = K.graphCard({
        header: "Videolänge",
        context: "Lange Videos" + (since ? " seit " + since : "") + " zwischen " + F.dur(lo) + " und " + F.dur(hi) + " in " + F.num(w) +
          "-Sekunden-Schritten, mit Premieren und Livestreams; " + nEq(F, fact.n, "Videos") + ". " + stand(ctx),
      });
      v.add(g, { fill: true });

      // right: the reveal switch, then the comparison behind the headline as entity states
      var a0 = mark - 3 * w, a1 = mark - 1, b1 = mark + 3 * w - 1;
      var row = revealRow(K, "Auflösung zeigen");
      var card = K.entitiesCard({
        header: since ? "Seit " + since : "Videos",
        rows: [
          { icon: "timer-outline", name: F.dur(mark) + " bis " + F.dur(b1), state: F.plural(val.from_8_00_to_8_29, "Video", "Videos"), color: "point" },
          { icon: "timer-outline", name: F.dur(a0) + " bis " + F.dur(a1), state: F.plural(val.from_7_30_to_7_59, "Video", "Videos"), color: "rest" },
          { icon: "sigma", name: "Verhältnis", state: F.factor(val.ratio) },
        ],
      });
      v.add(K.stack([K.entitiesCard({ rows: [row] }), card], { gap: "l" }));

      var z = zoomOf(g.chartEl);
      var sc = C.scale(Math.max.apply(null, bins.map(function (b) { return b.ab_2022; })), 4);
      var yLeft = C.textWidth(F.num(sc.max), 12 * z) + 8 * z;
      var W = g.chartEl.clientWidth || 1000;
      var barW = Math.max(2, ((W - yLeft - 16 * z) / bins.length) * 0.86);
      var inst = C.init(g.chartEl, {
        animationDurationUpdate: 400,
        grid: { left: yLeft, right: 16 * z, top: 48 * z, bottom: 60 * z },
        xAxis: { type: "value", min: lo, max: hi, interval: 30, name: "Länge (Minuten:Sekunden)", nameLocation: "middle", nameGap: 36 * z,
          axisLabel: { formatter: function (s) { return F.dur(s); } }, splitLine: { show: false } },
        yAxis: { type: "value", min: 0, max: sc.max, interval: sc.step, name: "Videos", nameGap: 14 * z,
          nameTextStyle: { align: "left", padding: [0, 0, 0, -yLeft] }, axisLabel: { formatter: F.num } },
        series: [{ type: "bar", barWidth: barW, data: [] }],
      });
      el._p = { headline: hl, row: row, card: card, inst: inst, bins: bins, w: w, mark: mark, z: z };
    },
    step: function (el, ctx, n) {
      var p = el._p;
      if (!p) return;
      var C = ctx.charts, F = ctx.fmt, on = n >= 1, z = p.z;
      p.headline.show(on);
      setRevealRow(p.row, on);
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
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var fact = ctx.fact(), val = fact.values || {};
      var all = (fact.rows || []).filter(function (r) { return r.ch !== "fernbedient"; });
      var sorted = all.slice().sort(function (a, b) { return b.gain - a.gain || (a.ch < b.ch ? -1 : 1); });
      var topKey = val.top_ch || sorted[0].ch;
      var topRow = all.filter(function (r) { return r.ch === topKey; })[0] || sorted[0];
      var days = windowDays(fact.window);
      var sw = shareWord(F, val.top_share != null ? val.top_share : topRow.share);
      var headline = "Seit dem " + (days ? F.dayMonth(days[0]) : "Sommer") + (sw.word ? " ging " : " gingen ") + sw.text + " aller neuen Abos an " + ctx.title(topKey);
      var v = K.view(el, { headline: headline, fill: true, layout: "12" });
      // the biggest gains, at most 12 rows (and fewer if the card is short)
      var MAX_ROWS = 12; // readability rule of the deck, not a data value
      var contextFor = function (shown, blue) {
        return "Zuwachs der angezeigten Abozahl vom " + (days ? F.date(days[0]) + " bis " + F.date(days[1]) : "") +
          ", die " + F.num(shown) + " größten der " + F.num(ctx.value("meta.channels_visible", all.length)) +
          " Kanäle; YouTube rundet große Kanäle auf drei Stellen." + (blue ? " Blau: heute hier." : "");
      };
      var g = K.graphCard({ context: contextFor(MAX_ROWS, true) }); // the longest line, so the chart is measured with it
      v.add(g, { fill: true });
      var z = zoomOf(g.chartEl);
      var fitRows = Math.max(6, Math.min(MAX_ROWS, Math.floor(((g.chartEl.clientHeight || 500) - 60 * z) / (19 * z))));
      var rows = sorted.filter(function (r) { return r.gain > 0; }).slice(0, fitRows).map(function (r) {
        var isTop = r.ch === topKey;
        return { label: ctx.title(r.ch), key: r.ch, value: r.gain, color: isTop ? "point" : undefined,
          labelText: isTop ? F.short(r.gain) + " von " + F.short(val.gain_total) : undefined };
      });
      g.setContext(contextFor(rows.length, showsBlue(C, rows, ctx.room)));
      C.bars(g.chartEl, { unit: "Neue Abos", room: ctx.room, format: F.short, axisFormat: F.short, rows: rows });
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
      var ser = fact.series;
      var before = ser.filter(function (d) { return d.day < val.published; });
      var dayBefore = before.length ? before[before.length - 1].day : ser[0].day;
      // the day the last value was first reached, counted from the upload
      var reached = ser.filter(function (d) { return d.day >= val.published && d.subs >= val.subs_last; })[0];
      var daysToGain = reached ? daysBetween(val.published, reached.day) : null;
      var headline = name + " gewann von " + F.MONTHS_LONG[ymd(val.first_day).m - 1] + " bis " + F.MONTHS_LONG[ymd(dayBefore).m - 1] + " " +
        F.plural(val.gain_before, "Abo", "Abos") + " – dann kam der Serverschrank";
      // the video in the view's badge row, as HA shows entity states above the cards
      var views = fact.views || [];
      var lastViews = views.length ? views[views.length - 1] : null;
      var badges = [K.badge({ icon: "youtube", label: "Video vom " + F.date(val.published), content: plain(val.title), size: "l" })];
      if (lastViews) badges.push(K.badge({ icon: "eye-outline", label: "Aufrufe bis " + F.dayMonth(lastViews.day), content: F.short(lastViews.views), size: "l" }));
      var v = K.view(el, { headline: headline, badges: badges, fill: true, layout: "12" });
      var g = K.graphCard({
        header: name + " · Abonnenten",
        context: "Angezeigte Abozahl, höchster Wert je Tag, " + F.date(val.first_day) + " bis " + F.date(val.last_day) +
          "; unter 1.000 zeigt YouTube die genaue Zahl.",
      });
      v.add(g, { fill: true });

      var subs = ser.map(function (d) { return d.subs; });
      var lo = Math.floor((Math.min.apply(null, subs) - 10) / 50) * 50;
      var hi = Math.ceil(Math.max.apply(null, subs) / 50) * 50;
      var after = ser.filter(function (d) { return d.day >= dayBefore; });
      var inst = C.line(g.chartEl, {
        x: { type: "time", min: dayMs(ser[0].day), max: dayMs(ser[ser.length - 1].day), minInterval: 28 * 86400000,
          format: function (t) { return F.monthShort(new Date(t)).replace(/\s*\d{4}$/, ""); } },
        y: { unit: "Abos", min: lo, max: hi, interval: 50, format: F.num },
        marks: [{ x: dayMs(val.published), label: "Video vom " + F.dayMonth(val.published) }],
        series: [
          { name: "Abos", color: "rest", step: "end", endLabel: false, data: before.map(function (d) { return [dayMs(d.day), d.subs]; }) },
          { name: "Abos danach", color: "point", step: "end", data: after.map(function (d) { return [dayMs(d.day), d.subs]; }),
            endLabelText: F.signed(val.gain_after, true) + (daysToGain != null ? " in " + F.plural(daysToGain, "Tag", "Tagen") : "") },
        ],
      });
      // HA history graphs have no vertical grid
      inst.setOption({ xAxis: { splitLine: { show: false }, axisLine: { show: true } } });
    },
  });
})();
