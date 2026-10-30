/* Start: titel, wer, was, warum (Jan), wie, abfragen (Linus). See GLIEDERUNG.md.
 * Every number comes from deck-data.json (facts.<slide id>, meta); nothing is typed in.
 * The only constant is the date of the talk itself (TALK_DAY), which is the event, not data. */
(function () {
  "use strict";

  // The evening of the Gastspiel. Used for the date badge and the version of the update easter egg.
  var TALK_DAY = "2026-11-14";

  function daysBetween(fromIso, to) {
    var a = new Date(fromIso.slice(0, 10) + "T00:00:00Z").getTime();
    var b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((b - a) / 86400000);
  }
  // "Mai" from "2026-05-25"
  function monthName(F, iso) { return iso ? F.MONTHS_LONG[Number(String(iso).slice(5, 7)) - 1] : F.EMPTY; }

  // ---------- 0. regentage: the wrong dashboard (fake title), then a toast sends us to the right one ----------
  // A joke opening: Jan starts "his" talk, the toast says this is the wrong dashboard. No data on
  // this slide; "100" belongs to the made-up talk title.
  Deck.slide({
    id: "regentage",
    title: "Jans Top 100",
    part: "start",
    speaker: "jan",
    type: "titel",
    minutes: 0.5,
    steps: 1,
    sidebar: true,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, h = K.h;
      var v = K.view(el, {
        headline: "Jans Top 100 Home-Assistant-Karten für Regentage",
        subtitle: "Gastspiel " + TALK_DAY.slice(0, 4) + ", Abendprogramm",
        wide: true,
        layout: "8+4",
        badges: [
          K.badge({ icon: "calendar", content: F.date(TALK_DAY), size: "l" }),
          K.badge({ icon: "account-voice", content: "Jan", size: "l" }),
          K.badge({ icon: "cards-outline", content: "1 von 100", size: "l" }),
        ],
      });
      // Karte 1: a weather forecast card, as HA draws it (state, then the hours as a row of icons)
      var hours = ["18 Uhr", "19 Uhr", "20 Uhr", "21 Uhr", "22 Uhr", "23 Uhr"];
      var forecast = h("div", { class: "deck-forecast" }, hours.map(function (t) {
        return h("div", { class: "hour" }, h("span", { class: "time" }, t), K.icon("weather-rainy"));
      }));
      v.add(K.card({ class: "deck-weather", content: [
        h("div", { class: "now" }, K.icon("weather-pouring", { class: "big" }),
          h("div", null, h("div", { class: "state" }, "Regen"), h("div", { class: "where" }, "Auf dem Hof, den ganzen Abend"))),
        forecast,
      ] }));
      v.add(K.entitiesCard({ header: "Regentag-Modus", icon: "sofa", rows: [
        { icon: "fireplace", name: "Kamin", toggle: true },
        { icon: "tea", name: "Tee", toggle: true },
        { icon: "lamp", name: "Leselampe", toggle: true },
        { icon: "umbrella", name: "Rausgehen", toggle: false },
      ] }));
      el._toast = K.toast({ text: "Falsches Dashboard geladen.", action: "Zur Datenkrake" });
      ctx.overlay.appendChild(el._toast);
    },
    step: function (el, ctx, n) {
      if (el._toast) el._toast.classList.toggle("open", n >= 1);
    },
  });

  // ---------- 1. titel: the dashboard "Datenkrake", view "Start" ----------
  Deck.slide({
    id: "titel",
    title: "Titel",
    part: "start",
    speaker: "jan",
    type: "titel",
    minutes: 0.5,
    sidebar: true,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var start = ctx.value("titel.values.start_date", null);
      var v = K.view(el, {
        headline: "YouTube Mining",
        subtitle: "Die deutschsprachige Smart-Home-YouTube-Landschaft im Detail",
        wide: true,
        layout: "4+4+4",
        badges: [
          K.badge({ icon: "calendar", content: F.date(TALK_DAY), size: "l" }),
          K.badge({ icon: "account-voice", content: "Linus & Jan", size: "l" }),
        ],
      });
      // One row of tiles, configured for this evening. The day count runs up to the day the deck
      // is shown (snapshot day in the PDF, the talk day on stage).
      v.add(K.tile({ icon: "database", name: "Erfassung", color: "primary", vertical: true,
        state: start ? "Läuft seit " + F.plural(daysBetween(start, ctx.now()), "Tag", "Tagen") : F.EMPTY }));
      v.add(K.tile({ icon: "youtube", name: "Kanäle", color: "primary", vertical: true,
        state: F.num(ctx.value("meta.channels_visible", null)) + " im Kiosk am Stand" }));
      // easter egg: an update for the integration, versioned like HA with the date of the talk
      var upd = K.updateTile({ name: "Datenkrake", latest: TALK_DAY.split("-").join(".") });
      upd.classList.add("vertical");
      v.add(upd);
    },
  });

  // ---------- 2. wer: two person tiles ----------
  Deck.slide({
    id: "wer",
    title: "Wer?",
    part: "start",
    speaker: "jan",
    type: "titel",
    minutes: 0.5,
    render: function (el, ctx) {
      var K = ctx.kit;
      var v = K.view(el, { headline: "Wer?", layout: "4+4+4" });
      v.add(K.heading({ text: "Personen", icon: "account-group" }), { span: 12 });
      v.add(K.personTile({ name: "Linus", state: "home", stateText: "Zuhause · @linusrath", vertical: true }));
      // Jan is in a zone, not at home: HA shows the zone's name as the state and a map marker as badge.
      v.add(K.tile({ person: "Jan", name: "Jan", state: "Im Discord von Andreas · @Subnet_Zero", vertical: true,
        color: K.PERSON_COLOR.unsure, class: "ha-person state-unsure", badge: { icon: "map-marker", color: K.PERSON_COLOR.unsure } }));
    },
  });

  // ---------- 3. was: one entities card with six sensors, and since when ----------
  Deck.slide({
    id: "was",
    title: "Was?",
    part: "start",
    speaker: "jan",
    type: "schaufenster",
    minutes: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var val = ctx.fact().values || {};
      var start = ctx.value("titel.values.start_date", null);
      var snap = ctx.value("meta.snapshot_utc", null);
      var v = K.view(el, {
        headline: F.num(val.channels) + " Kanäle, alles Öffentliche, seit " + monthName(F, start) + " gespeichert",
        subtitle: "Die deutschsprachige Smart-Home-YouTube-Landschaft, gevorratsdatenspeichert.",
        layout: "8+4",
      });
      v.add(K.entitiesCard({ rows: [
        { icon: "youtube", name: "Kanäle", secondary: "dieselben wie im Kiosk am Stand", state: F.num(val.channels) },
        { icon: "account-multiple", name: "Abonnements", secondary: "nicht bereinigt, wer mehrere abonniert, zählt mehrfach", state: F.short(val.subs) },
        { icon: "video-outline", name: "Videos", secondary: "davon " + F.short(val.shorts) + " Shorts", state: F.short(val.videos) },
        // a lower bound: most older videos were last measured in summer (was.method)
        { icon: "eye", name: "Aufrufe", secondary: "mindestens, ältere Videos zuletzt im Sommer gemessen", state: F.short(val.views) },
        { icon: "comment-text-multiple-outline", name: "Kommentare", secondary: "samt Antworten", state: F.short(val.comments) },
        { icon: "timer-sand", name: "Videomaterial", state: F.short(val.hours) + F.NBSP + "Std." },
      ] }));
      // the "seit Mai" of the headline as a date sensor
      v.add(K.sensorCard({ name: "Gespeichert seit", icon: "calendar", value: F.date(start), size: "xl",
        secondary: snap ? F.stand(snap) : "" }));
    },
  });

  // ---------- 4. warum: the project history as a logbook, piling up ----------
  // Every entry is dated from the repo or the database (facts.warum.repo.at, facts.warum.rows);
  // the texts are here. Steps 0–3 add one entry per click, step 4 lets the rest pile in by
  // itself, faster and faster, up to the joke automation on top; step 5 swaps the subtitle.
  var SINGLE = 4;          // entries shown one per click (steps 0–3)
  var PILE_STEP = 4;       // the step that lets the rest pile in
  // [repo key, icon, name, message]; "name" is the bold part of the logbook line
  var MILESTONES = [
    ["python_jp", "language-python", "Ein Python-Skript", "holt die Transkripte von {jan_poertner}"],
    ["phrases", "format-quote-open", "Erste Auswertung", "sucht wiederkehrende Sätze, Begrüßungen und Verabschiedungen"],
    ["find_funny", "emoticon-confused-outline", "Ein Skript", "sucht Füllwörter und verhaspelte Sätze"],
    ["thumbs", "image-multiple", "Thumbnails", "werden zum ersten Mal gesammelt und verglichen"],
    ["python_floto", "language-python", "Dasselbe Python-Skript", "holt die Transkripte von {flotomation}"],
    ["python_smartrev", "language-python", "Dasselbe Python-Skript", "holt die von {smartrev}"],
    ["python_suz", "language-python", "Dasselbe Python-Skript", "holt die von {spiel_und_zeug}"],
    ["db", "database", "Datenkrake", "bekommt eine Datenbank"],
    ["analysis", "chart-box-outline", "Auswertung", "je Video und je Kanal kommt dazu"],
    ["comments", "comment-text-multiple-outline", "Kommentare", "werden mitgeschrieben"],
    ["comment_analysis", "comment-search-outline", "Kommentare", "werden ausgewertet"],
    ["upload_time", "clock-outline", "Upload-Zeit", "bekommt eine eigene Spalte"],
    ["replies", "message-reply-text", "Antworten", "auf Kommentare kommen dazu"],
    ["network", "graph-outline", "Netzwerk der Kanäle", "wird berechnet"],
    ["thumb_colors", "palette", "Thumbnails", "werden nach Farben vermessen"],
    ["repo", "source-branch", "Linus", "legt nach {days_repo} ein Git-Repo an"],
    ["avatars", "account-box-outline", "Kanalbilder und Banner", "werden gespeichert"],
    ["llm_sponsor", "robot-outline", "KI-Auswertung", "sucht jetzt auch Sponsoren"],
    ["quiz", "gamepad-variant-outline", "Kiosk", "bekommt ein Sponsoren-Quiz"],
    ["heatmap", "fire", "Meistgesehene Stellen", "kommen dazu"],
    ["storyboard", "filmstrip", "Vorschaubilder", "kommen dazu"],
    ["music", "music", "Musik in Videos", "kommt dazu"],
    ["posts", "post-outline", "Community-Posts", "kommen dazu"],
    ["ads", "advertisements", "Werbeblöcke", "kommen dazu"],
    ["games", "trophy-outline", "Kiosk-Spiele", "bekommen eine Bestenliste"],
    ["kiosk_app", "television", "Kiosk-App", "für den Fernseher, lässt sich nicht schließen"],
    ["kiosk_app_104", "television", "Kiosk-App 1.0.4", "kommt {minutes_kiosk} nach der ersten Version"],
    ["grafana", "chart-line", "Grafana", "merkt, wenn YouTube anders zählt"],
    ["audit", "magnify", "Datenbank", "wird einmal komplett geprüft"],
    ["woerter", "map-outline", "Wörter-Karte", "kommt dazu, zum Reinzoomen"],
    ["prometheus", "archive-outline", "Prometheus", "hebt die Messwerte jetzt zehn Jahre auf"],
    ["slides", "presentation", "Folien-Plugin", "holt Diagramme direkt aus der Datenkrake"],
    ["jan", "source-commit", "Jan", "macht seinen ersten Commit{jan_rest}"],
    ["kiosk_pin", "lock-outline", "Kiosk", "bekommt PIN-Sperre und Bildschirmtastatur"],
    ["nako", "numeric", "Zahlen-Konvention", "regelt jedes Komma im Kiosk"],
    ["funfacts", "lightbulb-on-outline", "Fun Facts", "laufen im Kiosk, alle nachgeprüft"],
    ["open_data", "earth", "Offene Daten", "für alle, die selbst nachrechnen wollen"],
    ["vortrag", "presentation-play", "Dieser Vortrag", "bekommt eine erste Gliederung"],
  ];

  function logEntries(ctx) {
    var F = ctx.fmt;
    var f = ctx.fact();
    var at = (f.repo && f.repo.at) || {};
    var rows = (f.rows || []).slice().sort(function (a, b) { return a.day < b.day ? -1 : 1; });
    function z(iso) { return iso ? iso + "Z" : null; }
    function stamp(iso) { return F.date(z(iso)) + ", " + F.time(z(iso)); }
    function minutesBetween(a, b) { return Math.round((Date.parse(z(b)) - Date.parse(z(a))) / 60000); }
    var fill = {
      days_repo: at.python_jp && at.repo ? F.plural(daysBetween(at.python_jp, new Date(z(at.repo))), "Tag", "Tagen") : "",
      minutes_kiosk: at.kiosk_app && at.kiosk_app_104 ? F.plural(minutesBetween(at.kiosk_app, at.kiosk_app_104), "Minute", "Minuten") : "",
      jan_rest: f.repo && f.repo.jan_commits === 1 ? ", und bisher auch seinen einzigen" : "",
    };
    var out = [];
    MILESTONES.forEach(function (m) {
      if (!at[m[0]]) return;
      // {name} is a computed text or a channel key; an entry whose channel is not in the deck is left out
      var missing = false;
      var msg = m[3].replace(/\{(\w+)\}/g, function (_, k) {
        if (fill[k] != null) return fill[k];
        if (!ctx.channel(k).id) missing = true;
        return ctx.title(k);
      });
      if (missing) return;
      out.push({ at: at[m[0]], icon: m[1], name: m[2], message: msg, time: stamp(at[m[0]]) });
    });
    // Channels, from the first measurement of each day: the first evening, the days more joined, and us.
    var total = 0;
    rows.forEach(function (r, i) {
      total += r.channels_added;
      if (!r.first_utc) return;
      var e = { at: r.first_utc, icon: "youtube", time: stamp(r.first_utc) };
      if (i === 0) {
        e.icon = "database"; e.color = "primary"; e.name = "Datenkrake";
        e.message = "hat zum ersten Mal nachgeschaut, bei " + F.plural(r.channels_added, "Kanal", "Kanälen");
      } else if (r.channels_added === 1) {
        e.name = ctx.title(r.keys[0]);
        e.message = "kommt dazu, jetzt " + F.plural(total, "Kanal", "Kanäle");
      } else {
        e.icon = "account-multiple-plus";
        e.name = F.plural(r.channels_added, "Kanal", "Kanäle");
        e.message = "kommen dazu, jetzt " + F.num(total);
      }
      out.push(e);
    });
    if (f.values && f.values.first_llm_utc) {
      out.push({ at: f.values.first_llm_utc, icon: "robot-happy-outline", name: "KI-Auswertung",
        message: "hat das erste Video gelesen", time: stamp(f.values.first_llm_utc) });
    }
    out.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
    // Easter egg: an automation with an inside-joke name, fired when this snapshot was taken (04:09 Uhr on 30.10.).
    var snap = ctx.value("meta.snapshot_utc", null);
    if (snap) out.push({ icon: "robot", color: "active", name: "Nur noch ein Feature",
      message: "ausgelöst durch Zustand von Linus", time: F.date(snap) + ", " + F.time(snap) });
    return out;
  }

  Deck.slide({
    id: "warum",
    title: "Warum?",
    part: "start",
    speaker: "jan",
    type: "schaufenster",
    minutes: 1,
    steps: 5,
    render: function (el, ctx) {
      var K = ctx.kit;
      var v = K.view(el, {
        headline: "Warum? Fortwährende, nicht aufhaltbare Eskalation",
        subtitle: "Das Logbuch der Datenkrake, die neuesten Einträge oben",
        layout: "12",
        fill: true,
      });
      el._log = K.logbookCard({ entries: [], class: "deck-pile" });
      v.add(el._log, { fill: true });
      el._all = logEntries(ctx);
      el._shown = 0;
      el._timers = [];
      el._sub = v.header.querySelector(".ha-subheadline");
    },
    step: function (el, ctx, n) {
      var all = el._all, log = el._log;
      var prev = el._step;
      el._step = n;
      el._timers.forEach(clearTimeout);
      el._timers = [];
      if (el._sub) el._sub.textContent = n >= PILE_STEP + 1 ? "Oder: Wir verbringen einfach zu viel Zeit miteinander" : "Das Logbuch der Datenkrake, die neuesten Einträge oben";
      var want = n >= PILE_STEP ? all.length : Math.min(n + 1, SINGLE, all.length);
      function add(i, ms) {
        var node = log.addEntry(all[i], true);
        if (ms) { node.style.setProperty("--pile-ms", ms + "ms"); node.classList.add("in"); }
        el._shown = i + 1;
      }
      // Going back, jumping, a fresh render, the PDF or a click during the pile: set the state without animation.
      var animate = ctx.mode === "stage" && prev === n - 1 && n <= PILE_STEP && el._shown < want;
      if (!animate || el._shown > want) {
        log.entries.innerHTML = "";
        el._shown = 0;
        for (var i = 0; i < want; i++) add(i, 0);
        return;
      }
      if (n < PILE_STEP) { add(el._shown, 360); return; }
      // The pile: start at one entry every 700 ms, end at one every 110 ms; the joke waits a beat.
      var t = 0, gap = 700, first = el._shown;
      for (var j = first; j < want; j++) {
        var last = j === want - 1;
        t += last ? 900 : gap;
        (function (i, at, ms) { el._timers.push(setTimeout(function () { add(i, ms); }, at)); })(j, t - (j === first ? gap : 0), Math.max(120, Math.min(360, gap)));
        gap = Math.max(110, gap * 0.86);
      }
    },
    leave: function (el) {
      (el._timers || []).forEach(clearTimeout);
      el._timers = [];
    },
  });

  // ---------- 5. wie: the machine in one card, plus the pace now (live) ----------
  Deck.slide({
    id: "wie",
    title: "Wie?",
    part: "start",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 1.25,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var val = ctx.fact().values || {};
      var meta = ctx.data.meta || {};
      var startDay = ctx.value("titel.values.start_date", null);
      var hot = ctx.value("meta.collector.hot_minutes", null);
      // headline: the average since the start; the card on the right: the last week, or live since the talk began
      var v = K.view(el, {
        headline: "Seit " + monthName(F, startDay) + " kam im Schnitt alle " + F.rate(ctx.value("wie.values.seconds_per_measurement", null)) +
          F.NBSP + "Sekunden ein neuer Messwert dazu",
        layout: "8+4",
      });
      v.add(K.entitiesCard({ header: "Datenkrake", headerIcon: "database", rows: [
        { icon: "earth", name: "Abfrage", secondary: "öffentliche Seiten, ohne Anmeldung", state: "anonym" },
        { icon: "timer-outline", name: "Takt für neue Videos", secondary: "ältere Videos seltener", state: "alle " + F.plural(hot, "Minute", "Minuten") },
        { icon: "chart-line", name: "Messwerte", secondary: F.date(startDay) + " bis " + F.date(meta.snapshot_utc), state: F.short(val.measurements) },
        { icon: "clock-time-eight-outline", name: "In den ersten zehn Minuten erfasst", secondary: "Videos, die seit dem Start erschienen sind",
          state: F.num(val.from_first_ten_minutes) + F.NBSP + "Videos" },
        { icon: "text-box-outline", name: "Transkripte", secondary: F.short(val.words) + " gesprochene Wörter", state: F.short(val.transcripts) },
      ] }));

      // Live: new rows in video_stats and channel_stats of the 39 kiosk channels since the talk started.
      // Without an answer from the API: last week's pace in the unit of the headline, with its date.
      var card = K.sensorCard({ name: "", icon: "access-point", value: F.EMPTY, unit: "", size: "hero", tone: "point", secondary: "" });
      v.add(card);
      var nameEl = card.querySelector(".sensor-name");
      var ids = (meta.channel_order || Object.keys(ctx.data.channels || {})).map(function (k) { return (ctx.data.channels[k] || {}).id; }).filter(Boolean);
      var since = ctx.talkStart() || ctx.now();
      var sinceIso = since.toISOString();
      var label = ctx.talkStart() ? "Seit Vortragsbeginn" : "Seit " + F.time(since);
      var st = { v: null, c: null };
      var show = function () {
        if (st.v && st.v.live) {
          nameEl.textContent = label;
          card.setValue(F.num(st.v.value + (st.c && st.c.live ? st.c.value : 0)), "neue Messwerte");
          card.setSecondary(F.stand(st.v.at));
        } else {
          nameEl.textContent = "Letzte Woche: alle";
          card.setValue(F.rate(val.seconds_per_measurement_last_week), "Sekunden");
          card.setSecondary("ein neuer Messwert, Stand " + F.date(meta.snapshot_utc));
        }
      };
      var count = function (rows) { return rows && rows.count != null ? { value: rows.count, at: new Date().toISOString() } : null; };
      if (ids.length) {
        ctx.live.poll({ every: 30, count: true, pick: count, onUpdate: function (s) { st.v = s; show(); },
          path: "video_stats?select=video_id,videos!inner(channel_id)&videos.channel_id=in.(" + ids.join(",") + ")&observed_at=gte." + sinceIso });
        ctx.live.poll({ every: 90, count: true, pick: count, onUpdate: function (s) { st.c = s; show(); },
          path: "channel_stats?select=channel_id&channel_id=in.(" + ids.join(",") + ")&observed_at=gte." + sinceIso });
      }
      show();
    },
  });

  // ---------- 6. abfragen: 26.625 polls, one change ----------
  Deck.slide({
    id: "abfragen",
    title: "Abfragen",
    part: "start",
    speaker: "linus",
    type: "schaufenster",
    minutes: 0.75,
    requires: ["haus_automation"],
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt, C = ctx.charts;
      var f = ctx.fact();
      var val = f.values || {};
      var segs = f.haus_automation || [];
      var row = (f.rows || []).filter(function (r) { return r.ch === "haus_automation"; })[0] || {};
      var changes = val.haus_automation_changes;
      var name = ctx.title("haus_automation");
      var v = K.view(el, {
        headline: "Wir haben die Abozahl von " + name + " " + F.num(val.haus_automation_polls) + "-mal abgefragt, sie hat sich " +
          (changes === 1 ? "einmal" : F.num(changes) + "-mal") + " geändert",
        fill: true,
        layout: "8+4",
      });
      // the step the display makes, from the data (136.000 → 137.000)
      var jump = segs.length > 1 ? Math.abs(segs[segs.length - 1].subscribers - segs[segs.length - 2].subscribers) : null;
      var g = v.add(K.graphCard({ header: name + " · Abonnenten",
        context: "Jede Abfrage der angezeigten Abozahl, " + F.date(row.since) + " bis " + F.date(ctx.value("meta.snapshot_utc", null)) +
          ", n = " + F.num(val.haus_automation_polls) + ". YouTube zeigt große Abozahlen gerundet" +
          (jump ? ", hier springt die Anzeige erst nach " + F.num(jump) + " neuen Abos." : ".") }), { fill: true });
      var scene = ctx.value("meta.channels_visible", null);
      // one side card, one fact: it is the same for the whole scene
      v.add(K.sensorCard({ name: "Abfragen mit Änderung", icon: "youtube", value: F.pct(val.change_share * 100), size: "xl",
        secondary: "alle " + F.num(scene) + " Kanäle: " + F.num(val.changes_total) + " von " + F.num(val.polls_total) + " Abfragen zeigten eine andere Zahl als die davor" }));

      // HA history graph: the displayed number holds until it changes (step), y axis around the data like HA does.
      var change = val.haus_automation_last_change_utc ? val.haus_automation_last_change_utc + "Z" : null;
      var pts = [];
      segs.forEach(function (s) { pts.push([Date.parse(s.first_seen_utc + "Z"), s.subscribers]); });
      if (segs.length) pts.push([Date.parse(segs[segs.length - 1].last_seen_utc + "Z"), segs[segs.length - 1].subscribers]);
      var ys = segs.map(function (s) { return s.subscribers; });
      var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
      var step = C.niceStep(Math.max(hi - lo, hi * 0.005), 1);
      el._chart = C.line(g.chartEl, {
        x: { type: "time", min: pts.length ? pts[0][0] : undefined, max: pts.length ? pts[pts.length - 1][0] : undefined, minInterval: 28 * 86400000 },
        y: { unit: "Abos", format: F.num, min: Math.floor(lo / step) * step - step, max: Math.ceil(hi / step) * step + step, interval: step },
        marks: change ? [{ x: Date.parse(change), label: "geändert " + F.dayMonth(change) + ", " + F.time(change) }] : [],
        rightPad: 24,
        // only this one creator is in the chart: the line carries the headline's name, so orange (CONTRACT.md colour rule)
        series: [{ name: name, color: "point", step: "end", endLabel: false, data: pts }],
      });
    },
  });
})();
