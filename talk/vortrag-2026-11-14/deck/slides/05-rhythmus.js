/* 05-rhythmus: chapter 04 „Rhythmus“ (Jan), see GLIEDERUNG.md.
 * Every number comes from deck-data.json (facts.sonntag, uhrzeit, rennen, serie, gleichzeitig,
 * saison, was). Everything that names or counts creators in the room is computed from ctx.room
 * at render time; FERNBEDIENT never counts as a creator in the room.
 * Colour rule (CONTRACT.md): a chart with only creators in the room is grey with the answer in
 * orange; a chart that mixes room and scene uses blue for the room and says „Blau: heute hier.“ */
(function () {
  "use strict";

  var PART = "rhythmus";
  var SELF = "fernbedient";
  var MAX_ROWS = 12; // readability rule: at most 12 rows per ranking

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
  // A date written "01.01.2025" after `word` in a method sentence → "2025-01-01"
  function methodDate(fact, word) {
    var m = new RegExp(word + " (\\d{2})\\.(\\d{2})\\.(\\d{4})").exec((fact && fact.method) || "");
    return m ? m[3] + "-" + m[2] + "-" + m[1] : null;
  }
  // A threshold "ab 10 Uploads" in a method sentence → 10
  function methodMin(fact, unit) {
    var m = new RegExp("ab (\\d+) " + unit).exec((fact && fact.method) || "");
    return m ? Number(m[1]) : null;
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
  function secOfDay(t) {
    var p = String(t || "").split(":").map(Number);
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
  // The automation row that flips on a reveal (same idiom as `herzen`).
  function revealRow(K, name) {
    return K.entityRow({ icon: "robot", color: "active", name: name, secondary: "Automation", toggle: false });
  }
  function setRevealRow(row, on) {
    if (row.toggle) row.toggle.set(on);
    row.setSecondary(on ? "Gerade eben" : "Automation");
  }

  // ---------- 33 kapitel-rhythmus ----------
  // Chapter slides use the HA view header: chapter name, one line, speaker and number badges.
  Deck.slide({
    id: "kapitel-rhythmus",
    title: "Kapitel: Rhythmus",
    part: PART,
    speaker: "jan",
    type: "kapitel",
    minutes: 0.25,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var name = ((Deck.PART_TITLES && Deck.PART_TITLES[PART]) || "Rhythmus").replace(/^\d+\s+/, "");
      var videos = ctx.value("was.values.videos", null);
      var releaseVideos = ctx.value("rennen.n", null);
      var christmas = ctx.value("saison.n", null);
      var badges = [K.personBadge({ name: "Jan", stateText: "spricht", size: "l", showState: true })];
      if (videos != null) badges.push(K.badge({ icon: "play-box-multiple", label: "Videos", content: F.short(videos), size: "l" }));
      if (releaseVideos != null) badges.push(K.badge({ icon: "home-assistant", label: "Videos zum HA-Update", content: F.short(releaseVideos), size: "l" }));
      if (christmas != null) badges.push(K.badge({ icon: "gift-outline", label: "Weihnachtstitel", content: F.short(christmas), size: "l" }));
      K.view(el, { headline: name, subtitle: "Wann die Szene hochlädt, jedes Video mit Zeitstempel auf die Sekunde.", badges: badges });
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

      // The creator in the room who publishes most reliably on the record day (one fact, same message).
      var since = methodDate(f, "seit");
      var fan = inRoom(ctx, f.rows).filter(function (r) { return top && r.top_dow === top.dow && r.top_share > 0.5; })
        .sort(function (a, b) { return b.top_share - a.top_share; })[0] || null;

      var v = K.view(el, { headline: "–", fill: true, layout: fan ? "8+4" : "12" });
      setHeadline(v.headline, headline);
      var win = windowOf(f);
      var n39 = channelsVisible(ctx);
      var g = K.graphCard({
        header: "Lange Videos je Wochentag",
        context: "Lange Videos ohne Shorts" + (n39 != null ? " der " + F.num(n39) + " Kanäle" : "") +
          " nach Wochentag der Veröffentlichung (Berliner Zeit), n = " + F.num(f.n) +
          (win ? ", " + F.monthShort(win[0]) + " bis " + F.date(win[1]) : "") + ".",
      });
      v.add(g, { fill: true });
      if (fan) {
        v.add(K.sensorCard({
          name: ctx.title(fan.ch) + " am " + DAY[fan.top_dow], icon: "calendar-week", size: "xl",
          value: F.share(fan.top_share),
          secondary: "von " + F.plural(fan.videos, "langem Video", "langen Videos") + (since ? " seit " + F.date(since) : ""),
        }));
      }

      var z = zoomOf(el);
      var bins = series.map(function (r) {
        return { x0: r.dow, x1: r.dow + 1, count: r.videos, label: r.label, color: top && r.dow === top.dow ? "point" : "rest" };
      });
      var inst = C.histogram(g.chartEl, { bins: bins, binLabel: function (b) { return b.label; }, yUnit: "Lange Videos", gap: "28%" });
      // Direct labels on the record day and the quietest day only.
      var labelled = {};
      if (top) labelled[top.dow] = true;
      if (low) labelled[low.dow] = true;
      inst.setOption({
        series: [{
          label: {
            show: true, position: "top", distance: 6 * z, color: C.color("text"), fontSize: 16 * z, fontWeight: 500,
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
      var byUploads = function (a, b) { return b.uploads - a.uploads; };
      var minUploads = methodMin(f, "Uploads");
      var win = windowOf(f);
      var year = win ? win[0].slice(0, 4) : "";
      var here = inRoom(ctx, f.rows);
      var scene = here.length < 2;
      var pool = scene ? notSelf(f.rows) : here;
      // Earliest first; more than 12 rows: the 12 with the most uploads, the earliest always included.
      var earliest = pool.slice().sort(byHour)[0] || null;
      var rows = pool.slice().sort(byUploads).slice(0, MAX_ROWS);
      if (earliest && rows.indexOf(earliest) < 0) rows[rows.length - 1] = earliest;
      rows.sort(byHour);
      var cut = rows.length < pool.length;

      // One line on purpose: twelve rows need the height. The earliest row is the orange one.
      var headline = !earliest ? "Wann die Szene hochlädt"
        : [ctx.title(earliest.ch) + " lädt im Schnitt ", { keep: "um " + F.clock(earliest.mean_hour) + " hoch" }];
      var v = K.view(el, { headline: "–", fill: true, layout: "12" });
      setHeadline(v.headline, headline);

      var uploads = rows.reduce(function (s, r) { return s + (r.uploads || 0); }, 0);
      var who = scene ? "die aktivsten Kanäle der Szene" : "nur Kanäle im Raum";
      var g = K.graphCard({
        context: "Mittlere Upload-Uhrzeit aller Uploads " + year + " samt Shorts, Berliner Zeit; " + who +
          (minUploads != null ? " mit mindestens " + F.plural(minUploads, "Upload", "Uploads") + " " + year : "") +
          (!scene ? " (" + F.num(pool.length) + " von " + F.num(ctx.room.count()) + ")" : "") +
          (cut ? ", davon die " + F.num(rows.length) + " mit den meisten" : "") +
          "; n = " + F.plural(uploads, "Upload", "Uploads") + ", Stand " + stand(ctx) + "." +
          (scene && rows.some(function (r) { return ctx.room.has(r.ch); }) ? " Blau: heute hier." : ""),
      });
      v.add(g, { fill: true });

      // The share of uploads at minute 0 (on_hour_share) is a second message: it stays in the notes.

      el._chart = C.clock(g.chartEl, {
        room: ctx.room, unit: " ", every: 3,
        rows: rows.map(function (r) {
          return { label: ctx.title(r.ch), key: r.ch, mark: r.mean_hour, markLabel: F.clock(r.mean_hour, false),
            color: r === earliest ? "point" : undefined };
        }),
      });
      // Clock times on the axis ("06:00") say what the axis is; no axis name below it.
      var z = zoomOf(el);
      el._chart.setOption({ grid: { bottom: 30 * z }, xAxis: { name: "", axisLabel: { formatter: function (h) { return F.clock(h, false); } } } });
    },
  });

  // ---------- 36 rennen (guess first) ----------
  // Per release the first video among the compared channels. A release counts when at least
  // two of them have a video with the version number in the title. Beta videos count.
  function releaseDay(y, m) {
    // Home Assistant's public schedule: the release comes out on the first Wednesday of its
    // month, the beta a week earlier. Used only to say how many first videos came before it.
    var d = new Date(Date.UTC(y, m - 1, 1));
    var wed = 3;
    return Date.UTC(y, m - 1, 1 + ((wed - d.getUTCDay() + 7) % 7));
  }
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
        var rel = releaseDay(vp[0], vp[1]);
        races.push({ version: ver, x: vp[0] * 12 + vp[1] - 1, winner: rs[0].ch, second: rs[1].ch, gap: (t1 - t0) / 1000,
          beta: t0 < rel, bothBeta: t1 < rel, release: rel, entrants: rs.map(function (r) { return r.ch; }) });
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
    var wins = {}, betaWins = {}, part = {};
    races.forEach(function (r) {
      wins[r.winner] = (wins[r.winner] || 0) + 1;
      if (r.beta) betaWins[r.winner] = (betaWins[r.winner] || 0) + 1;
      r.entrants.forEach(function (c) { part[c] = (part[c] || 0) + 1; });
    });
    var ranked = Object.keys(part).sort(function (a, b) { return (wins[b] || 0) - (wins[a] || 0) || part[b] - part[a]; });
    var top = ranked[0] || null;
    // Without the room the chart shows the six busiest channels; the counts still cover all.
    var contenders = (scene ? Object.keys(part).sort(function (a, b) { return part[b] - part[a]; }).slice(0, 6) : ranked)
      .sort(byTitle(ctx));
    var closest = races.slice().sort(function (a, b) { return a.gap - b.gap; })[0] || null;
    var snap = Date.parse(ctx.value("meta.snapshot_utc", "") || "") || ctx.now().getTime();
    var unreleased = races.filter(function (r) { return r.release > snap; }).map(function (r) { return r.version; });
    return { races: races, wins: wins, betaWins: betaWins, part: part, contenders: contenders, top: top, closest: closest,
      scene: scene, unreleased: unreleased };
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
      var v = K.view(el, { headline: RENNEN_Q, fill: true, layout: "8+4" });
      setHeadline(v.headline, RENNEN_Q);
      var first = d.races[0], last = d.races[d.races.length - 1];
      var g = K.graphCard({
        header: "Release-Videos je Monat",
        context: "Erstes Video mit Versionsnummer im Titel, Beta zählt mit; " +
          (d.scene ? "alle Kanäle (gezeigt die " + F.num(d.contenders.length) + " mit den meisten), Blau: heute hier" : "nur Kanäle im Raum") +
          ", ab zwei je Release: " + F.plural(d.races.length, "Release", "Releases") + (first ? ", " + first.version + " bis " + last.version : "") +
          (d.unreleased.length ? " (" + d.unreleased.join(", ") + " am " + stand(ctx) + " noch Beta)" : "") + ".",
      });
      v.add(g, { fill: true });

      var row = revealRow(K, "Erste markieren");
      var c = d.closest;
      var close = c ? K.sensorCard({
        name: "Knappstes Rennen: " + c.version, icon: "timer-outline", size: "xl",
        value: c.gap < 3600 ? F.dur(c.gap) : F.rate(c.gap / 3600), unit: c.gap < 3600 ? "Minuten" : "Stunden",
        secondary: ctx.title(c.winner) + " vor " + ctx.title(c.second) + (c.bothBeta ? ", beide vor dem Release" : ""),
      }) : null;
      v.add(K.stack([K.entitiesCard({ rows: [row] }), close].filter(Boolean), { gap: "l" }));

      // Timeline like HA's history graph: one row per contender, one segment per release with a
      // video. Step 0: grey, no names. Reveal: names, and the first video of each release stays
      // tall (orange for the headline's winner), the others shrink to short ticks.
      var z = zoomOf(el);
      var cats = d.contenders.map(function (ch) { return ctx.title(ch); });
      var right = d.contenders.map(function (ch) { return F.num(d.wins[ch] || 0); });
      var xs = d.races.map(function (r) { return r.x; });
      var mFirst = xs.length ? Math.min.apply(null, xs) : 0, mLast = xs.length ? Math.max.apply(null, xs) : 0;
      var monthStart = function (mi) { return new Date(Math.floor(mi / 12), mi % 12, 1).getTime(); };
      var x0 = monthStart(mFirst), x1 = monthStart(mLast + 1);
      var text = C.color("text"), muted = C.color("muted");
      var rightName = "Mal zuerst";
      var left = Math.max.apply(null, cats.map(function (s) { return C.textWidth(s, 14 * z); }).concat([0])) + 12 * z;
      var rightW = Math.max.apply(null, right.map(function (s) { return C.textWidth(s, 16 * z, 500); })
        .concat([C.textWidth(rightName, 12 * z)])) + 20 * z;
      var plotW = Math.max(100, (g.chartEl.clientWidth || 800) - left - rightW);
      var segW = Math.max(3 * z, plotW / Math.max(1, mLast - mFirst + 1) - 1.5 * z);
      function option(revealed) {
        var pts = [];
        d.races.forEach(function (r) {
          r.entrants.forEach(function (ch) {
            if (d.contenders.indexOf(ch) < 0) return;
            var win = revealed && ch === r.winner;
            var col = win && ch === d.top ? "point" : win && d.scene && ctx.room.has(ch) ? "room" : "rest";
            pts.push({
              value: [(monthStart(r.x) + monthStart(r.x + 1)) / 2, ctx.title(ch)],
              symbolSize: [segW, !revealed || win ? 18 * z : 6 * z],
              itemStyle: { color: C.color(col) },
              z: win ? 3 : 2,
            });
          });
        });
        return {
          grid: { left: left, right: rightW, top: 28 * z, bottom: 30 * z },
          xAxis: {
            type: "time", min: x0, max: x1, minInterval: 365 * 86400000,
            axisLabel: { formatter: function (t) { var dt = new Date(t); return dt.getMonth() === 0 ? String(dt.getFullYear()) : ""; }, showMinLabel: false, showMaxLabel: false },
            splitLine: { show: true },
          },
          yAxis: [
            { type: "category", inverse: true, data: cats, splitLine: { show: false },
              axisLabel: { interval: 0, fontSize: 14 * z, margin: 12 * z,
                color: revealed ? function (s) { return d.contenders[cats.indexOf(s)] === d.top ? text : muted; } : "transparent" } },
            { type: "category", inverse: true, data: right, position: "right", splitLine: { show: false },
              name: revealed ? rightName : "", nameLocation: "start", nameGap: 12 * z,
              nameTextStyle: { color: muted, fontSize: 12 * z, align: "left", padding: [0, 0, 0, 14 * z] },
              axisLabel: { show: revealed, interval: 0, fontSize: 16 * z, fontWeight: 500, color: text, margin: 14 * z } },
          ],
          series: [{ type: "scatter", data: pts, symbol: "rect", silent: true }],
        };
      }
      el._chart = C.init(g.chartEl, option(false));
      el._parts = { option: option, close: close, row: row, headline: v.headline, d: d };
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      if (!p) return;
      var F = ctx.fmt, d = p.d;
      var on = n >= 1;
      var w = d.top ? d.wins[d.top] || 0 : 0;
      var beta = d.top ? d.betaWins[d.top] || 0 : 0;
      // Two lines like the question, so nothing below moves on the reveal.
      setHeadline(p.headline, on && d.top
        ? [ctx.title(d.top) + " ist beim Update ",
          { keep: "in " + (w === d.races.length ? "allen " + F.num(w) : F.num(w) + " von " + F.num(d.races.length)) + " Monaten" },
          " zuerst online" + (w > 0 && beta / w > 0.5 ? ", meist schon vor dem Release" : "")]
        : RENNEN_Q);
      if (p.close) ctx.kit.reveal(p.close, on);
      setRevealRow(p.row, on);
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
      var named = {}; // the one or two names the headline is about: orange, with a number
      var headline = "Keine Woche ohne Video";
      if (scene && rec) {
        named[rec.ch] = true;
        headline = ctx.title(rec.ch) + " hält den Rekord der Szene: " + F.num(rec.longest_weeks) + " Wochen am Stück mit Upload";
      } else if (rec && rec.running_weeks > 0 && rec.running_weeks === rec.longest_weeks) {
        named[rec.ch] = true;
        headline = ctx.title(rec.ch) + " hat seit " + F.num(rec.running_weeks) + " Wochen keine Woche ohne Upload, länger als alle anderen " + where;
      } else if (rec && run && rec.longest_weeks - run.running_weeks <= 26 && run.running_since) {
        // A running streak close to the record. The headline states both; when it would pass
        // the record is a projection and belongs in the notes, not on the slide.
        named[rec.ch] = true;
        named[run.ch] = true;
        headline = ctx.title(run.ch) + " lädt seit " + F.num(run.running_weeks) + " Wochen jede Woche hoch, den Rekord " +
          where + " hält " + ctx.title(rec.ch) + " mit " + F.num(rec.longest_weeks);
      } else if (rec) {
        named[rec.ch] = true;
        headline = ctx.title(rec.ch) + " hält den Rekord " + where + ": " + F.num(rec.longest_weeks) + " Wochen am Stück mit Upload";
      }
      var v = K.view(el, { headline: headline, fill: true, layout: "12" });
      setHeadline(v.headline, headline);

      var g = K.graphCard({
        context: "Wochen (Montag bis Sonntag, Berliner Zeit) mit mindestens einem heute öffentlichen Upload, Shorts zählen mit; " +
          (scene ? "die " + F.num(rows.length) + " längsten Serien der Szene, Blau: heute hier" : "nur Kanäle im Raum, die " + F.num(rows.length) + " längsten Serien") +
          ", Stand " + stand(ctx) + ".",
      });
      v.add(g, { fill: true });

      el._chart = C.bars(g.chartEl, {
        unit: "Wochen am Stück mit Upload", room: ctx.room, labels: "highlight",
        rows: rows.map(function (r) {
          var isRunning = r.running_weeks > 0 && r.running_weeks === r.longest_weeks;
          var label = F.num(r.longest_weeks) + (isRunning ? " · läuft" : "");
          if (!isRunning && r.longest_from && r.longest_to) {
            label += " · " + r.longest_from.slice(0, 4) + " bis " + r.longest_to.slice(0, 4);
          }
          return { label: ctx.title(r.ch), key: r.ch, value: r.longest_weeks, labelText: label, color: named[r.ch] ? "point" : undefined };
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
      var lastIn = inside[inside.length - 1];
      var here = inside.filter(function (r) { return ctx.room.has(r.ch); }).length;
      var headline = ["Am " + (win ? F.dateLong(win[0]) : F.EMPTY) + " gingen " + F.num(nCh != null ? nCh : inside.length) + " Kanäle ",
        { keep: "in " + F.plural(span, "Sekunde", "Sekunden") + " online" }];
      if (here === inside.length && here > 1) headline.push(", alle sind heute hier");
      else if (here > 0) headline.push(", " + F.num(here) + " davon " + (here === 1 ? "ist" : "sind") + " heute hier");

      // Why: the title most of them share (emoji and punctuation left out).
      var norm = function (t) { return String(t || "").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim(); };
      var counts = {};
      inside.forEach(function (r) { var k = norm(r.title); if (k) counts[k] = (counts[k] || 0) + 1; });
      var common = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
      var subtitle = common && counts[common] > 1
        ? F.num(counts[common]) + " von " + F.num(inside.length) + " Videos heißen " + F.quote(common) + "."
        : null;
      var v = K.view(el, { headline: "–", subtitle: subtitle, fill: true, layout: "12" });
      setHeadline(v.headline, headline);

      var base = rows.length ? secOfDay(rows[0].time_local) - rows[0].seconds_after_17 : 0;
      var g = K.graphCard({
        context: "Lange Videos der " + (channelsVisible(ctx) != null ? F.num(channelsVisible(ctx)) + " " : "") +
          "Kanäle am " + (win ? F.date(win[0]) : F.EMPTY) + " ab " + hms(base) + F.NBSP + "Uhr (Berliner Zeit), auf die Sekunde genau, n = " +
          F.plural(rows.length, "Video", "Videos") + ". Blau: heute hier.",
      });
      v.add(g, { fill: true });

      var z = zoomOf(el);
      var text = C.color("text"), muted = C.color("muted");
      var cats = rows.map(function (r) { return ctx.title(r.ch); });
      var maxS = rows.length ? rows[rows.length - 1].seconds_after_17 : 60;
      var step = 15;
      var xMax = Math.ceil((maxS + 10) / step) * step;
      el._chart = C.init(g.chartEl, {
        grid: { left: Math.max.apply(null, cats.map(function (c) { return C.textWidth(c, 14 * z); }).concat([0])) + 12 * z,
          right: 16 * z, top: 28 * z, bottom: 30 * z },
        xAxis: { type: "value", min: 0, max: xMax, interval: step,
          axisLabel: { formatter: function (s) { return hms(base + s); } } },
        yAxis: { type: "category", inverse: true, data: cats, splitLine: { show: false },
          axisLabel: { interval: 0, fontSize: 14 * z, margin: 12 * z,
            color: function (c) { var r = rows[cats.indexOf(c)]; return r && ctx.room.has(r.ch) ? text : muted; } } },
        series: [{
          type: "scatter", symbolSize: 12 * z, silent: true,
          itemStyle: { borderColor: C.color("card"), borderWidth: 2 * z, opacity: 1 },
          data: rows.map(function (r) {
            var edge = r === rows[0] || r === lastIn; // time labels only at the first and last upload of the span
            return {
              value: [r.seconds_after_17, ctx.title(r.ch)],
              itemStyle: { color: C.color(ctx.room.has(r.ch) ? "room" : "rest") },
              label: { show: edge, position: "right", distance: 10 * z, fontSize: 14 * z, fontWeight: 500, color: text, formatter: r.time_local },
            };
          }),
          markArea: span != null && rows.length ? {
            silent: true,
            itemStyle: { color: C.color("muted"), opacity: 0.12 },
            label: { show: true, position: "top", distance: 6 * z, color: text, fontSize: 14 * z, fontWeight: 500,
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
      var firstSeason = rows.length ? Math.min.apply(null, rows.map(function (r) { return r.season; })) : current;
      var seasons = [];
      for (var s = firstSeason; s <= current; s++) seasons.push(s);
      var medianOf = {};
      series.forEach(function (r) { medianOf[r.season] = r.median_day; });

      // Headline: the middle of the season medians of all finished seasons on the chart. One season
      // with a daily advent calendar of Shorts would otherwise weigh more than all the others.
      var done = seasons.filter(function (x) { return x < current && medianOf[x]; })
        .map(function (x) { return medianOf[x]; });
      var key = function (iso) { var m = iso.slice(5); return (m < "08" ? "1" : "0") + m; }; // order within a season
      done.sort(function (a, b) { return key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0; });
      var mid = done.length ? done[Math.floor((done.length - 1) / 2)] : null;
      var headline = mid ? "Das typische Weihnachtsvideo der Szene kommt um den " + dayMonthLong(F, mid) : "Wann in der Szene Weihnachten ist";
      var v = K.view(el, { headline: headline, fill: true, layout: "12" });
      setHeadline(v.headline, headline);

      var g = K.graphCard({
        context: "Titel mit „Weihnacht“, „Christmas“, „Advent“ oder „Nikolaus“ (jede gesehene Version), " +
          (channelsVisible(ctx) != null ? F.num(channelsVisible(ctx)) + " Kanäle, " : "") + "n = " + F.plural(rows.length, "Video", "Videos") +
          ". Orange: Median je Saison; die Überschrift nimmt den mittleren dieser " + F.num(done.length) +
          ", weil Adventskalender aus Shorts sonst einzelne Saisons überwiegen. Blau: heute hier.",
      });
      v.add(g, { fill: true });

      // Every season on one reference season (2001/02, no leap day), local midnight like ECharts' time axis.
      var refDate = function (iso) {
        var p = iso.split("-").map(Number);
        return new Date(p[1] >= 8 ? 2001 : 2002, p[1] - 1, p[2]).getTime();
      };
      var label = function (x) { var b = String((x + 1) % 100); return x + "/" + (b.length < 2 ? "0" + b : b); };
      var cats = seasons.map(label);
      var thisSeason = ctx.value("saison.values.this_season_so_far", null);
      var right = seasons.map(function (x) {
        if (x >= current) return thisSeason === 0 ? "noch keiner" : thisSeason != null ? F.plural(thisSeason, "Titel", "Titel") : F.EMPTY;
        return medianOf[x] ? F.dayMonth(medianOf[x]) : F.EMPTY;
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
          // two lines, so the label stays clear of the next stroke in its row
          label: isFirst || isLast ? { show: true, position: "right", distance: 6 * z, color: text, fontSize: 14 * z, fontWeight: 500,
            lineHeight: 16 * z, formatter: ctx.title(r.ch) + "\n" + F.dayMonth(r.day) } : { show: false },
        };
      });
      var medians = seasons.filter(function (x) { return x < current && medianOf[x]; }).map(function (x) {
        return { value: [refDate(medianOf[x]), label(x)] };
      });
      el._chart = C.init(g.chartEl, {
        grid: { left: Math.max.apply(null, cats.map(function (c) { return C.textWidth(c, 14 * z); })) + 12 * z,
          right: Math.max.apply(null, right.map(function (c) { return C.textWidth(c, 14 * z, 500); })) + 28 * z, top: 30 * z, bottom: 30 * z },
        xAxis: { type: "time", min: new Date(2001, 8, 1).getTime(), max: new Date(2002, 2, 1).getTime(),
          minInterval: 28 * 86400000, maxInterval: 31 * 86400000,
          axisLabel: { formatter: function (t) { var dt = new Date(t); return dt.getDate() === 1 ? F.MONTHS_SHORT[dt.getMonth()] : ""; }, hideOverlap: true },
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
          // thin strokes like the upload-time strip, so the daily advent Shorts read as a band
          { type: "scatter", data: pts, symbol: "rect", symbolSize: [1.5 * z, 16 * z], silent: true, itemStyle: { opacity: 1 } },
          { type: "scatter", data: medians, symbol: "rect", symbolSize: [3 * z, 22 * z], silent: true, z: 4,
            itemStyle: { color: C.color("point"), opacity: 1 } },
        ],
      });
    },
  });
})();
