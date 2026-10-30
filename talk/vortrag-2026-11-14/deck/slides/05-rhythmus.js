/* 05-rhythmus: chapter 04 „Rhythmus“ (Jan), see GLIEDERUNG.md.
 * Every number comes from deck-data.json (facts.sonntag, uhrzeit, rennen, serie, gleichzeitig,
 * saison, was). Everything that names or counts creators in the room is computed from ctx.room
 * at render time; FERNBEDIENT never counts as a creator in the room. */
(function () {
  "use strict";

  var PART = "rhythmus";
  var SELF = "fernbedient";

  // Weekday names by ISO day of week (1 = Monday), as the pipeline writes them (dow).
  var DAY = { 1: "Montag", 2: "Dienstag", 3: "Mittwoch", 4: "Donnerstag", 5: "Freitag", 6: "Samstag", 7: "Sonntag" };

  // ---------- small helpers ----------
  function zoomOf(el) {
    var z = parseFloat(getComputedStyle(el).getPropertyValue("--deck-zoom"));
    return isFinite(z) && z > 0 ? z : 2;
  }
  function stand(ctx) { return ctx.value("meta.snapshot_label", ctx.fmt.EMPTY); }
  function channelsVisible(ctx) { return ctx.value("meta.channels_visible", null); }
  // "2008-02-21 – 2026-10-30" → ["2008-02-21", "2026-10-30"]
  function windowOf(fact) {
    var m = /(\d{4}-\d{2}-\d{2})\D+(\d{4}-\d{2}-\d{2})/.exec((fact && fact.window) || "");
    return m ? [m[1], m[2]] : null;
  }
  function byTitle(ctx) {
    var coll = typeof Intl !== "undefined" ? new Intl.Collator("de", { sensitivity: "base" }) : null;
    return function (a, b) {
      var x = ctx.title(a), y = ctx.title(b);
      return coll ? coll.compare(x, y) : x < y ? -1 : 1;
    };
  }
  // Rows of creators in the room (FERNBEDIENT excluded).
  function inRoom(ctx, rows) {
    return (rows || []).filter(function (r) { return r.ch !== SELF && ctx.room.has(r.ch); });
  }
  function notSelf(rows) {
    return (rows || []).filter(function (r) { return r.ch !== SELF; });
  }
  // "09:00:27" → seconds of the day
  function secOfDay(hms) {
    var p = String(hms || "").split(":").map(Number);
    return p.length === 3 && p.every(isFinite) ? p[0] * 3600 + p[1] * 60 + p[2] : null;
  }
  function hms(sec) {
    var pad = function (x) { return (x < 10 ? "0" : "") + x; };
    sec = ((Math.round(sec) % 86400) + 86400) % 86400;
    return pad(Math.floor(sec / 3600)) + ":" + pad(Math.floor((sec % 3600) / 60)) + ":" + pad(sec % 60);
  }
  // "8. Dezember" from a date string
  function dayMonthLong(F, iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    return m ? Number(m[3]) + "." + F.NBSP + F.MONTHS_LONG[Number(m[2]) - 1] : F.EMPTY;
  }
  // Headline text where hyphenated words ("Home-Assistant-Update") never break at the hyphen.
  // `s` is a string or a list of strings and { keep: "…" } parts that stay on one line.
  function nowrap(text) {
    var sp = document.createElement("span");
    sp.style.whiteSpace = "nowrap";
    sp.textContent = text;
    return sp;
  }
  function setHeadline(h, s) {
    if (!h) return;
    while (h.firstChild) h.removeChild(h.firstChild);
    [].concat(s).forEach(function (seg) {
      if (seg && seg.keep != null) { h.appendChild(nowrap(seg.keep)); return; }
      String(seg).split(/(\S+-\S+)/).forEach(function (part) {
        if (!part) return;
        h.appendChild(/\S-\S/.test(part) ? nowrap(part) : document.createTextNode(part));
      });
    });
  }

  // ---------- 33 kapitel-rhythmus ----------
  Deck.slide({
    id: "kapitel-rhythmus",
    title: "Kapitel: Rhythmus",
    part: PART,
    speaker: "jan",
    type: "kapitel",
    minutes: 0.25,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var videos = ctx.value("was.values.videos", null);
      var line = videos != null
        ? "Wann die Szene hochlädt: " + F.num(videos) + " Videos, jedes mit Zeitstempel auf die Sekunde."
        : "Wann die Szene hochlädt, auf die Sekunde genau.";
      var v = K.view(el, {});
      v.add(K.markdownCard({
        content: [K.h("h1", null, (Deck.PART_TITLES && Deck.PART_TITLES.rhythmus) || "04 Rhythmus"), K.h("p", { class: "muted" }, line)],
      }), { span: 7 });
    },
  });

  // ---------- 34 sonntag ----------
  Deck.slide({
    id: "sonntag",
    title: "Sonntag",
    part: PART,
    speaker: "jan",
    type: "zusammenhang",
    minutes: 0.5,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var f = ctx.fact();
      var series = (f.series || []).slice().sort(function (a, b) { return a.dow - b.dow; });
      var top = null, low = null;
      series.forEach(function (r) {
        if (!top || r.videos > top.videos) top = r;
        if (!low || r.videos < low.videos) low = r;
      });
      var headline = top && low && low.videos > 0
        ? [DAY[top.dow] + " ist Smart-Home-Tag: ", { keep: F.factor(top.videos / low.videos) + " so viele lange Videos wie am " + DAY[low.dow] }]
        : ["Sonntag ist Smart-Home-Tag"];
      var v = K.view(el, { headline: "–", fill: true });
      setHeadline(v.headline, headline);

      var win = windowOf(f);
      var n39 = channelsVisible(ctx);
      var g = K.graphCard({
        header: "Lange Videos je Wochentag", icon: "calendar-week",
        context: "Lange Videos ohne Shorts" + (n39 != null ? " der " + F.num(n39) + " Kanäle" : "") +
          " nach Wochentag der Veröffentlichung (Berliner Zeit), n = " + F.num(f.n) +
          (win ? ", " + F.monthShort(win[0]) + " bis " + F.monthShort(win[1]) : "") + ".",
      });
      v.add(g, { span: 7, fill: true });

      // Who has a fixed day: creators in the room with the highest share on their favourite weekday.
      var since = /seit (\d{2}\.\d{2}\.(\d{4}))/.exec(f.method || "");
      var byShare = function (a, b) { return b.top_share - a.top_share; };
      var fixed = inRoom(ctx, f.rows).sort(byShare).slice(0, 4);
      if (!fixed.length) fixed = notSelf(f.rows).sort(byShare).slice(0, 4); // nobody from the list here: the scene
      if (fixed.length) {
        v.add(K.entitiesCard({
          header: "Fester Upload-Tag" + (since ? " seit " + since[2] : ""),
          rows: fixed.map(function (r) {
            return {
              icon: "calendar-week", color: ctx.tone(r.ch), name: ctx.title(r.ch),
              secondary: DAY[r.top_dow] + " · " + F.plural(r.videos, "langes Video", "lange Videos"),
              state: F.share(r.top_share),
            };
          }),
        }), { span: 5 });
      }

      var z = zoomOf(el);
      var bins = series.map(function (r) {
        return { x0: r.dow, x1: r.dow + 1, count: r.videos, label: r.label, color: top && r.dow === top.dow ? "point" : "rest" };
      });
      var inst = C.histogram(g.chartEl, {
        bins: bins, binLabel: function (b) { return b.label; }, unit: "Wochentag", yUnit: "Lange Videos", gap: "28%",
      });
      // Direct labels on the record day and the quietest day only.
      var labelled = {};
      if (top) labelled[top.dow] = true;
      if (low) labelled[low.dow] = true;
      inst.setOption({
        series: [{
          label: {
            show: true, position: "top", distance: 6 * z, color: C.color("text"), fontSize: 14 * z, fontWeight: 500,
            formatter: function (p) { return labelled[series[p.dataIndex].dow] ? F.num(p.value) : ""; },
          },
        }],
      });
      el._chart = inst;
    },
  });

  // ---------- 35 uhrzeit ----------
  Deck.slide({
    id: "uhrzeit",
    title: "Uhrzeit",
    part: PART,
    speaker: "jan",
    type: "schaufenster",
    minutes: 0.75,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var f = ctx.fact();
      var byHour = function (a, b) { return a.mean_hour - b.mean_hour; };
      var rows = inRoom(ctx, f.rows).sort(byHour);
      var scene = rows.length < 2;
      if (scene) {
        // Fallback when (almost) nobody from the list is here: the busiest channels plus the earliest.
        var all = notSelf(f.rows).sort(byHour);
        rows = all.slice().sort(function (a, b) { return b.uploads - a.uploads; }).slice(0, 12);
        if (all[0] && rows.indexOf(all[0]) < 0) rows.push(all[0]);
        rows.sort(byHour);
      }
      var early = rows[0];
      var win = windowOf(f);
      var year = win ? win[0].slice(0, 4) : "";
      // One line on purpose: up to 15 rows need the height. The time stands at the orange dot.
      var headline = !early ? "Wann die Szene hochlädt"
        : early.mean_hour < 9
          ? ctx.title(early.ch) + " ist vor dem ersten Kaffee online"
          : ctx.title(early.ch) + " lädt " + (scene ? "in der Szene" : "im Raum") + " am frühesten hoch";
      var v = K.view(el, { headline: headline, fill: true });
      setHeadline(v.headline, headline);

      var uploads = rows.reduce(function (s, r) { return s + (r.uploads || 0); }, 0);
      var g = K.graphCard({
        context: "Mittlere Uhrzeit (Kreismittel) aller Uploads " + year + " samt Shorts, Berliner Zeit, " +
          (scene ? "die aktivsten Kanäle" : "Kanäle im Raum") + ", n = " + F.plural(uploads, "Upload", "Uploads") + ".",
      });
      v.add(g, { span: 7, fill: true });

      // Published exactly on the hour (minute zero): a hint at scheduled uploads.
      var onHour = rows.slice().sort(function (a, b) { return b.on_hour_share - a.on_hour_share; });
      var pick = onHour.length > 4 ? onHour.slice(0, 3).concat([onHour[onHour.length - 1]]) : onHour;
      if (pick.length) {
        v.add(K.entitiesCard({
          header: "Exakt zur vollen Stunde",
          rows: pick.map(function (r) {
            return {
              icon: "clock-time-eight-outline", color: ctx.tone(r.ch), name: ctx.title(r.ch),
              secondary: F.plural(r.uploads, "Upload", "Uploads") + " " + year,
              state: F.share(r.on_hour_share),
            };
          }),
        }), { span: 5 });
      }

      el._chart = C.clock(g.chartEl, {
        room: ctx.room, unit: "Mittlere Upload-Uhrzeit " + year, every: 3,
        rows: rows.map(function (r) {
          return { label: ctx.title(r.ch), key: r.ch, mark: r.mean_hour, markLabel: F.clock(r.mean_hour, false),
            color: r === early ? "point" : undefined };
        }),
      });
    },
  });

  // ---------- 36 rennen (guess first) ----------
  // Per release the first video among the compared channels. A release counts when at least
  // two of them have a video with the version number in the title.
  function raceData(ctx) {
    var all = ctx.fact("rennen").rows || [];
    function compute(keys) {
      var byV = {}, order = [];
      all.forEach(function (r) {
        if (!keys[r.ch]) return;
        if (!byV[r.version]) { byV[r.version] = []; order.push(r.version); }
        byV[r.version].push(r);
      });
      var races = [];
      order.forEach(function (ver) {
        var rs = byV[ver].slice().sort(function (a, b) { return a.published_utc < b.published_utc ? -1 : a.published_utc > b.published_utc ? 1 : 0; });
        if (rs.length < 2) return;
        var t0 = Date.parse(rs[0].published_utc + "Z"), t1 = Date.parse(rs[1].published_utc + "Z");
        var vp = ver.split(".").map(Number);
        races.push({ version: ver, y: vp[0], m: vp[1], x: vp[0] * 12 + vp[1] - 1, winner: rs[0].ch, second: rs[1].ch, gap: (t1 - t0) / 1000, entrants: rs.map(function (r) { return r.ch; }) });
      });
      return races;
    }
    var keys = {};
    ctx.room.keys().forEach(function (k) { keys[k] = true; });
    var races = compute(keys), scene = false;
    if (!races.length) {
      keys = {};
      all.forEach(function (r) { keys[r.ch] = true; });
      races = compute(keys);
      scene = true;
    }
    var wins = {}, part = {};
    races.forEach(function (r) {
      wins[r.winner] = (wins[r.winner] || 0) + 1;
      r.entrants.forEach(function (c) { part[c] = (part[c] || 0) + 1; });
    });
    var ranked = Object.keys(part).sort(function (a, b) { return (wins[b] || 0) - (wins[a] || 0) || part[b] - part[a]; });
    var top = ranked[0] || null;
    // Without the room the chart shows the six busiest channels; the counts still cover all.
    var contenders = (scene ? Object.keys(part).sort(function (a, b) { return part[b] - part[a]; }).slice(0, 6) : ranked)
      .sort(byTitle(ctx));
    var closest = races.slice().sort(function (a, b) { return a.gap - b.gap; }).slice(0, 2)
      .sort(function (a, b) { return a.x - b.x; });
    return { races: races, wins: wins, part: part, contenders: contenders, top: top, closest: closest, scene: scene };
  }

  var RENNEN_Q = "Wer ist beim monatlichen Home-Assistant-Update als Erster online?";

  Deck.slide({
    id: "rennen",
    title: "Update-Rennen",
    part: PART,
    speaker: "jan",
    type: "zusammenhang",
    minutes: 1,
    steps: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var d = raceData(ctx);
      var v = K.view(el, { headline: RENNEN_Q, fill: true });
      setHeadline(v.headline, RENNEN_Q);
      var first = d.races[0], last = d.races[d.races.length - 1];
      var g = K.graphCard({
        header: "Release-Videos je Monat", icon: "home-assistant",
        context: "Erstes Video je Release und Kanal mit der Versionsnummer im Titel, " +
          (d.scene ? "alle Kanäle (gezeigt: die " + F.num(d.contenders.length) + " mit den meisten)" : "Kanäle im Raum") + ", wenn mindestens zwei eins haben: " +
          F.plural(d.races.length, "Release", "Releases") + (first ? ", " + first.version + " bis " + last.version : "") + ".",
      });
      v.add(g, { span: 7, fill: true });

      var gapText = function (s) { return s < 3600 ? F.dur(s) + F.NBSP + "Min." : F.hours(s / 3600); };
      var callout = K.entitiesCard({
        header: "Knappste Rennen",
        rows: d.closest.map(function (r) {
          return {
            icon: "timer-outline", color: ctx.tone(r.winner), name: ctx.title(r.winner) + " vor " + ctx.title(r.second),
            secondary: "Release " + r.version, state: gapText(r.gap),
          };
        }),
      });
      // Long channel names wrap instead of being cut off ("smartrev vor T-Flow Smart Home").
      callout.rows.forEach(function (row) {
        var nm = row.querySelector(".name");
        if (nm) { nm.style.whiteSpace = "normal"; nm.style.overflow = "visible"; }
      });
      if (d.closest.length) v.add(callout, { span: 5 });

      // Timeline like HA's history graph: one row per contender (alphabetical, so the order gives
      // nothing away), one segment per release with a video. Reveal: the first video of each
      // release lights up.
      var z = zoomOf(el);
      var cats = d.contenders.map(function (c) { return ctx.title(c); });
      var right = d.contenders.map(function (c) { return F.num(d.wins[c] || 0); });
      // Time axis in local time like HA's history graph; each release a segment over its month.
      var xs = d.races.map(function (r) { return r.x; });
      var mFirst = xs.length ? Math.min.apply(null, xs) : 0, mLast = xs.length ? Math.max.apply(null, xs) : 0;
      var monthStart = function (mi) { return new Date(Math.floor(mi / 12), mi % 12, 1).getTime(); };
      var x0 = monthStart(mFirst), x1 = monthStart(mLast + 1);
      var text = C.color("text"), muted = C.color("muted");
      var rightName = "Mal zuerst";
      var left = Math.max.apply(null, cats.map(function (c) { return C.textWidth(c, 14 * z); }).concat([0])) + 12 * z;
      var rightW = Math.max.apply(null, right.map(function (c) { return C.textWidth(c, 14 * z, 500); })
        .concat([C.textWidth(rightName, 12 * z)])) + 20 * z;
      var plotW = Math.max(100, (g.chartEl.clientWidth || 800) - left - rightW);
      var segW = Math.max(2, plotW / Math.max(1, mLast - mFirst + 1) - 1.5 * z);
      function option(revealed) {
        var pts = [];
        d.races.forEach(function (r) {
          r.entrants.forEach(function (c) {
            if (d.contenders.indexOf(c) < 0) return;
            var win = revealed && c === r.winner;
            var col = !win ? "rest" : c === d.top ? "point" : ctx.room.has(c) ? "room" : "rest";
            pts.push({
              value: [(monthStart(r.x) + monthStart(r.x + 1)) / 2, ctx.title(c)],
              itemStyle: { color: C.color(col), opacity: win ? 1 : revealed ? 0.3 : 0.55 },
              z: win ? 3 : 2,
            });
          });
        });
        return {
          grid: { left: left, right: rightW, top: 28 * z, bottom: 56 * z },
          xAxis: {
            type: "time", min: x0, max: x1, minInterval: 365 * 86400000, name: "Release-Monat", nameLocation: "middle", nameGap: 36 * z,
            axisLabel: { formatter: function (t) { var dt = new Date(t); return dt.getMonth() === 0 ? String(dt.getFullYear()) : ""; }, showMinLabel: false, showMaxLabel: false },
            splitLine: { show: true },
          },
          yAxis: [
            { type: "category", inverse: true, data: cats, splitLine: { show: false },
              axisLabel: { interval: 0, fontSize: 14 * z, color: function (c) {
                var k = d.contenders[cats.indexOf(c)];
                return ctx.room.has(k) ? text : muted;
              }, margin: 12 * z } },
            { type: "category", inverse: true, data: right, position: "right", splitLine: { show: false },
              name: revealed ? rightName : "", nameLocation: "start", nameGap: 12 * z,
              nameTextStyle: { color: muted, fontSize: 12 * z, align: "left", padding: [0, 0, 0, 14 * z] },
              axisLabel: { show: revealed, interval: 0, fontSize: 14 * z, fontWeight: 500, color: text, margin: 14 * z } },
          ],
          series: [{
            type: "scatter", data: pts, symbol: "rect", symbolSize: [segW, 18 * z], silent: true,
          }],
        };
      }
      el._chart = C.init(g.chartEl, option(false));
      el._parts = { option: option, callout: callout, headline: v.headline, d: d };
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      if (!p) return;
      var F = ctx.fmt, d = p.d;
      var on = n >= 1;
      var w = d.top ? d.wins[d.top] || 0 : 0;
      setHeadline(p.headline, on && d.top
        ? "Kommt ein Home-Assistant-Update, ist " + ctx.title(d.top) + " in " +
          (w === d.races.length ? "allen " + F.num(w) : F.num(w) + " von " + F.num(d.races.length)) + " Monaten zuerst online"
        : RENNEN_Q);
      ctx.kit.reveal(p.callout, on);
      if (el._chart) el._chart.setOption(p.option(on));
    },
  });

  // ---------- 37 serie ----------
  Deck.slide({
    id: "serie",
    title: "Wochenserie",
    part: PART,
    speaker: "jan",
    type: "schaufenster",
    minutes: 0.5,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var f = ctx.fact();
      var byLongest = function (a, b) { return b.longest_weeks - a.longest_weeks; };
      var rows = inRoom(ctx, f.rows).filter(function (r) { return r.longest_weeks > 0; }).sort(byLongest);
      var scene = rows.length < 2;
      if (scene) rows = notSelf(f.rows).sort(byLongest);
      // The longest running streak always gets a row; the chart keeps the eight longest.
      var running = rows.filter(function (r) { return r.running_weeks > 0; })
        .sort(function (a, b) { return b.running_weeks - a.running_weeks; })[0];
      var TOP = 8;
      var shown = rows.slice(0, TOP);
      if (running && shown.indexOf(running) < 0) shown[shown.length - 1] = running;
      rows = shown;
      var rec = null, run = null;
      rows.forEach(function (r) {
        if (!rec || r.longest_weeks > rec.longest_weeks) rec = r;
        if (r.running_weeks > 0 && (!run || r.running_weeks > run.running_weeks)) run = r;
      });
      var where = scene ? "in der Szene" : "im Raum";
      var point = rec, headline = "Keine Woche ohne Video";
      if (scene && rec) {
        headline = ctx.title(rec.ch) + " hält den Rekord der Szene: " + F.num(rec.longest_weeks) + " Wochen am Stück mit Upload";
      } else if (rec && rec.running_weeks > 0 && rec.running_weeks === rec.longest_weeks) {
        headline = ctx.title(rec.ch) + " hat seit " + F.num(rec.running_weeks) + " Wochen keine Woche ohne Upload, länger als alle anderen " + where;
      } else if (rec && run && rec.longest_weeks - run.running_weeks <= 26 && run.running_since) {
        // The week in which the running streak passes the record, if it holds.
        var pass = new Date(Date.parse(run.running_since + "T00:00:00Z") + rec.longest_weeks * 7 * 86400000);
        var month = F.MONTHS_LONG[pass.getUTCMonth()];
        point = run;
        headline = ctx.title(run.ch) + " hat seit " + F.num(run.running_weeks) + " Wochen keine Woche ohne Upload und knackt im " +
          month + " den Rekord von " + ctx.title(rec.ch);
      } else if (rec) {
        headline = ctx.title(rec.ch) + " hält den Rekord " + where + ": " + F.num(rec.longest_weeks) + " Wochen am Stück mit Upload";
      }
      var v = K.view(el, { headline: headline, fill: true });
      setHeadline(v.headline, headline);

      var sat = ctx.value("serie.values.spiel_und_zeug_saturdays", null);
      var showSat = !scene && sat && ctx.room.has("spiel_und_zeug");
      var g = K.graphCard({
        header: "Längste Serie, Wochen am Stück", icon: "calendar-week",
        context: "Wochen (Montag bis Sonntag, Berliner Zeit) mit mindestens einem heute öffentlichen Upload, Shorts zählen mit; " +
          "die " + F.num(rows.length) + " längsten Serien " + (scene ? "der Szene" : "im Raum") + ", Stand " + stand(ctx) + ".",
      });
      v.add(g, { span: showSat ? 8 : 12, fill: true });
      if (showSat) {
        var gast = sat.gastspiel_2025_upload_time;
        v.add(K.sensorCard({
          name: "Samstage mit neuem Video", icon: "calendar-today", size: "xl", tone: "room",
          value: F.num(sat.with_longform), unit: "von " + F.num(sat.saturdays),
          secondary: ctx.title("spiel_und_zeug") + " seit " + F.date(sat.first_sat) +
            (gast ? ", auch am Tag des ersten Gastspiels um " + gast + F.NBSP + "Uhr" : ""),
        }), { span: 4 });
      }

      el._chart = C.bars(g.chartEl, {
        unit: "Wochen am Stück mit Upload", room: ctx.room, labels: scene ? "all" : "highlight",
        rows: rows.map(function (r) {
          var isRunning = r.running_weeks > 0 && r.running_weeks === r.longest_weeks;
          var label = F.num(r.longest_weeks) + (isRunning ? " · läuft" : "");
          if (r === rec && !isRunning && r.longest_from && r.longest_to) {
            label += " · " + r.longest_from.slice(0, 4) + " bis " + r.longest_to.slice(0, 4);
          }
          return { label: ctx.title(r.ch), key: r.ch, value: r.longest_weeks, labelText: label, color: r === point ? "point" : undefined };
        }),
      });
    },
  });

  // ---------- 38 gleichzeitig ----------
  Deck.slide({
    id: "gleichzeitig",
    title: "Gleichzeitig",
    part: PART,
    speaker: "jan",
    type: "schaufenster",
    minutes: 0.5,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var f = ctx.fact();
      var rows = notSelf(f.rows).slice().sort(function (a, b) { return a.seconds_after_17 - b.seconds_after_17; });
      var win = windowOf(f);
      var nCh = ctx.value("gleichzeitig.values.channels", null);
      var span = ctx.value("gleichzeitig.values.span_seconds", null);
      var firstS = rows.length ? rows[0].seconds_after_17 : 0;
      // the channels inside the span (the values the headline names)
      var inside = rows.filter(function (r) { return span == null || r.seconds_after_17 <= firstS + span; });
      var here = inside.filter(function (r) { return ctx.room.has(r.ch); }).length;
      var headline = "Am " + (win ? F.dateLong(win[0]) : F.EMPTY) + " gingen " + F.num(nCh != null ? nCh : inside.length) +
        " Kanäle in " + F.num(span) + " Sekunden online";
      if (here === inside.length && here > 1) headline += ", alle sind heute hier";
      else if (here > 0) headline += ", " + F.num(here) + " davon " + (here === 1 ? "ist" : "sind") + " heute hier";
      var v = K.view(el, { headline: headline, fill: true });
      setHeadline(v.headline, headline);

      var base = rows.length ? secOfDay(rows[0].time_local) - rows[0].seconds_after_17 : 0;
      var g = K.graphCard({
        context: "Lange Videos der " + (channelsVisible(ctx) != null ? F.num(channelsVisible(ctx)) + " " : "") +
          "Kanäle, veröffentlicht ab " + hms(base) + F.NBSP + "Uhr (Berliner Zeit), auf die Sekunde genau, n = " +
          F.plural(rows.length, "Video", "Videos") + ".",
      });
      v.add(g, { span: 12, fill: true });

      var z = zoomOf(el);
      var text = C.color("text"), muted = C.color("muted");
      var cats = rows.map(function (r) { return ctx.title(r.ch); });
      var maxS = rows.length ? rows[rows.length - 1].seconds_after_17 : 60;
      var step = 15;
      var xMax = Math.ceil((maxS + 10) / step) * step;
      el._chart = C.init(g.chartEl, {
        grid: { left: Math.max.apply(null, cats.map(function (c) { return C.textWidth(c, 14 * z); }).concat([0])) + 12 * z,
          right: 16 * z, top: 28 * z, bottom: 56 * z },
        xAxis: { type: "value", min: 0, max: xMax, interval: step, name: "Uhrzeit am " + (win ? F.date(win[0]) : F.EMPTY) + " (Berliner Zeit)", nameLocation: "middle", nameGap: 36 * z,
          axisLabel: { formatter: function (s) { return hms(base + s); } } },
        yAxis: { type: "category", inverse: true, data: cats, splitLine: { show: false },
          axisLabel: { interval: 0, fontSize: 14 * z, margin: 12 * z,
            color: function (c) { var r = rows[cats.indexOf(c)]; return r && ctx.room.has(r.ch) ? text : muted; } } },
        series: [{
          type: "scatter", symbolSize: 12 * z, silent: true,
          itemStyle: { borderColor: C.color("card"), borderWidth: 2 * z },
          data: rows.map(function (r) {
            return {
              value: [r.seconds_after_17, ctx.title(r.ch)],
              itemStyle: { color: C.color(ctx.room.has(r.ch) ? "room" : "rest") },
              label: { show: true, position: "right", distance: 10 * z, fontSize: 12 * z, color: ctx.room.has(r.ch) ? text : muted, formatter: r.time_local },
            };
          }),
          markArea: span != null && rows.length ? {
            silent: true,
            itemStyle: { color: C.color("muted"), opacity: 0.12 },
            label: { show: true, position: "top", distance: 6 * z, color: muted, fontSize: 12 * z,
              formatter: F.plural(span, "Sekunde", "Sekunden") },
            data: [[{ xAxis: firstS }, { xAxis: firstS + span }]],
          } : undefined,
        }],
      });
    },
  });

  // ---------- 39 saison ----------
  Deck.slide({
    id: "saison",
    title: "Weihnachten",
    part: PART,
    speaker: "jan",
    type: "schaufenster",
    minutes: 0.5,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var f = ctx.fact();
      var rows = f.rows || [];
      var series = f.series || [];
      var snap = ctx.value("meta.snapshot_utc", null);
      var snapD = snap ? new Date(snap) : ctx.now();
      // Season = August to February; the running season is the one the snapshot falls in.
      var current = snapD.getUTCMonth() >= 7 ? snapD.getUTCFullYear() : snapD.getUTCFullYear() - 1;
      var firstSeason = rows.length ? Math.min.apply(null, rows.map(function (r) { return r.season; })) : current - 6;
      var seasons = [];
      for (var s = firstSeason; s <= current; s++) seasons.push(s);
      var medianOf = {};
      series.forEach(function (r) { medianOf[r.season] = r.median_day; });

      // Headline: the middle of the season medians of all finished seasons on the chart.
      var done = seasons.filter(function (s) { return s < current && medianOf[s]; })
        .map(function (s) { return medianOf[s]; });
      var key = function (iso) { var m = iso.slice(5); return (m < "08" ? "1" : "0") + m; }; // order within a season
      done.sort(function (a, b) { return key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0; });
      var mid = done.length ? done[Math.floor((done.length - 1) / 2)] : null;
      var headline = mid ? "Das typische Weihnachtsvideo der Szene kommt um den " + dayMonthLong(F, mid) : "Wann in der Szene Weihnachten ist";
      var v = K.view(el, { headline: headline, fill: true });
      setHeadline(v.headline, headline);

      var g = K.graphCard({
        context: "Titel mit „Weihnacht“, „Christmas“, „Advent“ oder „Nikolaus“ (jede gesehene Version), " +
          (channelsVisible(ctx) != null ? F.num(channelsVisible(ctx)) + " Kanäle, " : "") + "n = " + F.plural(rows.length, "Video", "Videos") +
          "; Strich = Median der Saison.",
      });
      v.add(g, { span: 12, fill: true });

      // Every season on one reference season (2001/02, no leap day), local midnight like ECharts' time axis.
      var refDate = function (iso) {
        var p = iso.split("-").map(Number);
        return new Date(p[1] >= 8 ? 2001 : 2002, p[1] - 1, p[2]).getTime();
      };
      var label = function (s) { var b = String((s + 1) % 100); return s + "/" + (b.length < 2 ? "0" + b : b); };
      var cats = seasons.map(label);
      var thisSeason = ctx.value("saison.values.this_season_so_far", null);
      var right = seasons.map(function (s) {
        if (s >= current) return thisSeason === 0 ? "noch keiner" : thisSeason != null ? F.plural(thisSeason, "Titel", "Titel") : F.EMPTY;
        return medianOf[s] ? F.dayMonth(medianOf[s]) : F.EMPTY;
      });
      var earliest = ctx.value("saison.values.earliest", null);
      var latest = ctx.value("saison.values.latest_greeting", null);
      var z = zoomOf(el);
      var text = C.color("text"), muted = C.color("muted");
      var pts = rows.filter(function (r) { return r.season >= firstSeason && r.season <= current; }).map(function (r) {
        var here = r.ch !== SELF && ctx.room.has(r.ch);
        // The earliest and the latest Christmas title get a label, but only when their creator is here.
        var isFirst = here && earliest && r.day === earliest.day && r.ch === earliest.ch;
        var isLast = here && latest && r.day === latest.day && r.ch === latest.ch;
        return {
          value: [refDate(r.day), label(r.season)],
          itemStyle: { color: C.color(here ? "room" : "rest") },
          z: here ? 3 : 2,
          label: isFirst || isLast ? { show: true, position: "right", distance: 8 * z, color: text, fontSize: 12 * z, fontWeight: 500,
            formatter: ctx.title(r.ch) + ", " + F.dayMonth(r.day) } : { show: false },
        };
      });
      var medians = seasons.filter(function (s) { return s < current && medianOf[s]; }).map(function (s) {
        return { value: [refDate(medianOf[s]), label(s)] };
      });
      el._chart = C.init(g.chartEl, {
        grid: { left: Math.max.apply(null, cats.map(function (c) { return C.textWidth(c, 14 * z); })) + 12 * z,
          right: Math.max.apply(null, right.map(function (c) { return C.textWidth(c, 14 * z, 500); })) + 28 * z, top: 30 * z, bottom: 56 * z },
        xAxis: { type: "time", min: new Date(2001, 8, 1).getTime(), max: new Date(2002, 2, 1).getTime(),
          minInterval: 28 * 86400000, maxInterval: 31 * 86400000,
          name: "Tag der Veröffentlichung", nameLocation: "middle", nameGap: 36 * z,
          axisLabel: { formatter: function (t) { return F.MONTHS_SHORT[new Date(t).getMonth()]; }, hideOverlap: true },
          splitLine: { show: true } },
        yAxis: [
          { type: "category", inverse: true, data: cats, splitLine: { show: false },
            axisLabel: { interval: 0, fontSize: 14 * z, color: text, margin: 12 * z } },
          { type: "category", inverse: true, data: right, position: "right", splitLine: { show: false },
            name: "Median", nameLocation: "start", nameGap: 10 * z,
            nameTextStyle: { color: muted, fontSize: 12 * z, align: "left", padding: [0, 0, 0, 14 * z] },
            axisLabel: { interval: 0, fontSize: 14 * z, fontWeight: 500, margin: 14 * z,
              color: function (c) { return c === "noch keiner" ? muted : text; } } },
        ],
        series: [
          { type: "scatter", data: pts, symbolSize: 11 * z, silent: true,
            itemStyle: { borderColor: C.color("card"), borderWidth: 1.5 * z } },
          { type: "scatter", data: medians, symbol: "rect", symbolSize: [3 * z, 18 * z], silent: true, z: 4,
            itemStyle: { color: C.color("point") } },
        ],
      });
    },
  });
})();
