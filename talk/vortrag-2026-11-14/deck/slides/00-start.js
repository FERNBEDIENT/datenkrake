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
  function sameDay(a, b) { return String(a || "").slice(0, 10) === String(b || "").slice(0, 10); }

  // ---------- 1. titel: the dashboard "Datenkrake", view "Start" ----------
  Deck.slide({
    id: "titel",
    title: "Titel",
    part: "start",
    speaker: "jan",
    type: "titel",
    minutes: 0.5,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var start = ctx.value("titel.values.start_date", null);
      var v = K.view(el, {
        headline: "YouTube Mining",
        subtitle: "Die deutschsprachige Smart-Home-YouTube-Landschaft im Detail",
        wide: true,
        badges: [
          { icon: "calendar", label: "Gastspiel " + TALK_DAY.slice(0, 4), content: F.date(TALK_DAY) },
          { icon: "account-voice", label: "Vortrag", content: "Linus & Jan" },
        ],
      });
      v.add(K.stack([
        K.heading({ text: "Datenkrake", icon: "database" }),
        // counts up to the day the deck is shown (snapshot day in the PDF, the talk day on stage)
        K.tile({ icon: "database", name: "Erfassung", color: "primary",
          state: start ? "Läuft seit " + F.plural(daysBetween(start, ctx.now()), "Tag", "Tagen") : F.EMPTY }),
        // easter egg: an update for the integration, versioned like HA with the date of the talk
        K.updateTile({ name: "Datenkrake", latest: TALK_DAY.split("-").join(".") }),
      ]), { span: 4 });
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
      var v = K.view(el, { headline: "Wer?" });
      var linus = K.personTile({ name: "Linus", state: "home", stateText: "Zuhause · @linusrath", vertical: true });
      // Jan is in a zone, not at home: HA shows the zone's name as the state and a map marker as badge.
      var jan = K.tile({ name: "Jan", state: "Im Discord von Andreas · @Subnet_Zero", initials: K.initials("Jan"), vertical: true,
        class: "ha-person state-unsure", badge: { icon: "map-marker", color: "var(--state-person-active-color)" } });
      jan.style.removeProperty("--tile-color");
      v.add(K.stack([
        K.heading({ text: "Personen", icon: "account-group" }),
        K.stack([linus, jan], { horizontal: true }),
      ]), { span: 8 });
    },
  });

  // ---------- 3. was: one entities card with six sensors ----------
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
      var v = K.view(el, {
        headline: F.num(ctx.value("was.values.channels", null)) + " Kanäle, alles Öffentliche, jede Änderung gespeichert",
        subtitle: "Die deutschsprachige Smart-Home-YouTube-Landschaft, gevorratsdatenspeichert.",
      });
      var row = function (icon, name, value, unit, secondary) {
        return { icon: icon, name: name, secondary: secondary, state: value + F.NBSP + unit };
      };
      v.add(K.entitiesCard({ rows: [
        row("youtube", "Kanäle", F.num(val.channels), "Kanäle", "im Kiosk freigegeben, Stand " + F.date(ctx.value("meta.snapshot_utc", null))),
        row("account-multiple", "Abonnements", F.short(val.subs), "Abos", "nicht bereinigt"),
        row("video-outline", "Videos", F.short(val.videos), "Videos", "davon " + F.short(val.shorts) + " Shorts"),
        row("eye", "Aufrufe", F.short(val.views), "Aufrufe"),
        row("comment-text-multiple-outline", "Kommentare", F.short(val.comments), "Kommentare", "samt Antworten"),
        row("timer-sand", "Videomaterial", F.short(val.hours), "Std."),
      ] }), { span: 7 });
    },
  });

  // ---------- 4. warum: the project history as a logbook ----------
  // What started on which day: the first row of each table (facts.warum.values.first_*).
  var FIRSTS = [
    ["first_heatmap", "Heatmaps"], ["first_ad_segments", "Werbeabschnitte"], ["first_storyboard", "Storyboards"],
    ["first_post", "Community-Posts"], ["first_transcript", "Transkripte"], ["first_variant", "Titel-Varianten"],
  ];
  function joinDe(list) {
    return list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " und " + list[list.length - 1];
  }

  Deck.slide({
    id: "warum",
    title: "Warum?",
    part: "start",
    speaker: "jan",
    type: "schaufenster",
    minutes: 0.75,
    steps: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var f = ctx.fact();
      var val = f.values || {};
      var rows = (f.rows || []).slice().sort(function (a, b) { return a.day < b.day ? -1 : 1; });
      var start = ctx.value("titel.values.start_utc", null);
      var startDay = val.first_video_stats || (rows[0] && rows[0].day);
      var total = 0;
      rows.forEach(function (r) { total += r.channels_added; r.total = total; });
      var entries = [];

      // The first evening: when the Datenkrake looked for the first time, and at how many channels.
      if (rows[0]) {
        entries.push({ day: rows[0].day, icon: "database", color: "primary", name: "Datenkrake",
          message: "hat zum ersten Mal nachgeschaut, bei " + F.num(rows[0].channels_added) + " Kanälen",
          time: start ? F.date(rows[0].day) + ", " + F.time(start + "Z") : F.date(rows[0].day) });
      }
      // The first video read by the language model.
      if (val.first_llm && !sameDay(val.first_llm, startDay)) {
        entries.push({ day: val.first_llm, icon: "robot-happy-outline", name: "KI-Auswertung",
          message: "hat das erste Video gelesen", time: F.date(val.first_llm) });
      }
      // New kinds of data that started on a later day, grouped by day.
      var later = {};
      FIRSTS.forEach(function (p) {
        var d = val[p[0]];
        if (d && !sameDay(d, startDay)) (later[d] = later[d] || []).push(p[1]);
      });
      Object.keys(later).forEach(function (d) {
        entries.push({ day: d, icon: "puzzle-outline", name: joinDe(later[d]),
          message: later[d].length > 1 ? "werden jetzt mitgeschrieben" : "wird jetzt mitgeschrieben", time: F.date(d) });
      });
      // The last channel that joined: that is us.
      var last = rows[rows.length - 1];
      if (last && rows.length > 1) {
        var who = last.keys && last.keys.length === 1 ? ctx.title(last.keys[0]) : F.plural(last.channels_added, "Kanal", "Kanäle");
        entries.push({ day: last.day, icon: "youtube", name: who,
          message: (last.channels_added === 1 ? "wurde" : "wurden") + " hinzugefügt, jetzt " + F.num(last.total) + " Kanäle", time: F.date(last.day) });
      }
      entries.sort(function (a, b) { return a.day < b.day ? 1 : -1; });
      // Easter egg: an automation with an inside-joke name, fired when this snapshot was taken (04:09 Uhr on 30.10.).
      var snap = ctx.value("meta.snapshot_utc", null);
      if (snap) {
        entries.unshift({ icon: "robot", color: "active", name: "Nur noch ein Feature",
          message: "ausgelöst durch Zustand von Linus", time: F.date(snap) + ", " + F.time(snap) });
      }

      var v = K.view(el, {
        headline: "Warum? Fortwährende, nicht aufhaltbare Eskalation",
        subtitle: "– oder: Wir verbringen einfach zu viel Zeit miteinander",
      });
      v.add(K.logbookCard({ entries: entries }), { span: 8 });
      el._sub = v.header.querySelector(".ha-subheadline");
    },
    step: function (el, ctx, n) {
      ctx.kit.reveal(el._sub, n >= 1);
    },
  });

  // ---------- 5. wie: the machine in one card, plus a live counter ----------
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
      var v = K.view(el, {
        headline: "Im Schnitt kommt alle " + F.rate(ctx.value("wie.values.seconds_per_measurement", null)) + " Sekunden ein neuer Messwert dazu",
      });
      v.add(K.entitiesCard({ header: "Datenkrake", headerIcon: "database", rows: [
        { icon: "earth", name: "Abfrage", secondary: "öffentliche Seiten, ohne Anmeldung", state: "anonym" },
        { icon: "calendar", name: "Erfasst seit", state: F.date(startDay) },
        { icon: "chart-line", name: "Messwerte", secondary: F.stand(meta.snapshot_utc), state: F.num(val.measurements) },
        { icon: "timer-outline", name: "Von der ersten Minute an", secondary: "Videos, die wir ab dem Upload verfolgt haben", state: F.num(val.from_first_minutes) + F.NBSP + "Videos" },
        { icon: "text-box-outline", name: "Transkripte", secondary: F.short(val.words) + " gesprochene Wörter", state: F.num(val.transcripts) },
      ] }), { span: 7 });

      // Live: new rows in video_stats and channel_stats of the 39 kiosk channels since the talk started.
      // Without an answer from the API the card shows the snapshot rate per minute with its timestamp.
      var card = K.sensorCard({ name: "", icon: "access-point", value: F.EMPTY, unit: "Messwerte", size: "hero", tone: "point", secondary: "" });
      v.add(card, { span: 5 });
      var nameEl = card.querySelector(".sensor-name");
      var ids = (meta.channel_order || Object.keys(ctx.data.channels || {})).map(function (k) { return (ctx.data.channels[k] || {}).id; }).filter(Boolean);
      var since = ctx.talkStart() || ctx.now();
      var sinceIso = since.toISOString();
      var label = ctx.talkStart() ? "Neue Messwerte seit Vortragsbeginn" : "Neue Messwerte seit " + F.time(since);
      var st = { v: null, c: null };
      var show = function () {
        if (st.v && st.v.live) {
          nameEl.textContent = label;
          card.setValue(F.num(st.v.value + (st.c && st.c.live ? st.c.value : 0)), "Messwerte");
          card.setSecondary(F.stand(st.v.at));
        } else {
          nameEl.textContent = "Neue Messwerte";
          card.setValue(F.rate((val.measurements_per_second_recent || 0) * 60), "pro Minute");
          card.setSecondary("Wochenschnitt vor dem Snapshot, " + F.stand(meta.snapshot_utc));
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
      });
      var g = v.add(K.graphCard({ header: name + " · Abonnenten", icon: "youtube-subscription",
        context: "Jede Abfrage der angezeigten Abozahl seit " + F.date(row.since) + ", n = " + F.num(val.haus_automation_polls) +
          " Abfragen. YouTube zeigt große Abozahlen auf drei Stellen gerundet." }), { span: 8, fill: true });
      var change = val.haus_automation_last_change_utc ? val.haus_automation_last_change_utc + "Z" : null;
      var scene = ctx.value("meta.channels_visible", null);
      v.add(K.stack([
        K.sensorCard({ name: "Abozahl zuletzt geändert", icon: "history", value: change ? F.agoCap(change, ctx.now()) : F.EMPTY,
          secondary: change ? F.date(change) + ", " + F.time(change) : "" }),
        K.sensorCard({ name: "Alle " + F.num(scene) + " Kanäle", icon: "youtube", value: F.pct(val.change_share * 100), unit: "der Abfragen mit Änderung",
          secondary: F.num(val.changes_total) + " von " + F.num(val.polls_total) + " Abfragen" }),
      ], { gap: "l" }), { span: 4 });

      // HA history graph: the displayed number holds until it changes (step), y axis around the data like HA does.
      var pts = [];
      segs.forEach(function (s) { pts.push([Date.parse(s.first_seen_utc + "Z"), s.subscribers]); });
      if (segs.length) pts.push([Date.parse(segs[segs.length - 1].last_seen_utc + "Z"), segs[segs.length - 1].subscribers]);
      var ys = segs.map(function (s) { return s.subscribers; });
      var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
      var step = C.niceStep(Math.max(hi - lo, hi * 0.005), 1);
      el._chart = C.line(g.chartEl, {
        x: { type: "time", unit: "Monat", min: pts.length ? pts[0][0] : undefined, max: pts.length ? pts[pts.length - 1][0] : undefined, minInterval: 28 * 86400000 },
        y: { unit: "Abos", format: F.num, min: Math.floor(lo / step) * step - step, max: Math.ceil(hi / step) * step + step, interval: step },
        marks: change ? [{ x: Date.parse(change), label: F.dayMonth(change) + ", " + F.time(change) }] : [],
        rightPad: 24,
        series: [{ name: name, color: "room", step: "end", endLabel: false, data: pts }],
      });
    },
  });
})();
