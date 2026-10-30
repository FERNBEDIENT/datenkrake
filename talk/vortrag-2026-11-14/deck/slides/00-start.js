/* Start: the title slide, plus two example slides that show the engine and the kit.
 * `beispiel-zahl` and `beispiel-diagramm` are examples for the chapter builders; delete
 * them once real slides exist. Numbers come from deck-data.json; where a value is
 * missing the code falls back to a DUMMY value, marked as such right next to it. */
(function () {
  "use strict";

  // Talk date, for "läuft seit N Tagen" (the slide counts up to the day it is shown).
  var TALK_DAY = "2026-11-14";

  function daysBetween(fromIso, to) {
    var a = new Date(fromIso + "T00:00:00Z").getTime();
    var b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((b - a) / 86400000);
  }

  // ---------- 1. Title: the dashboard "Datenkrake", view "Start" ----------
  Deck.slide({
    id: "titel",
    title: "Titel",
    part: "start",
    speaker: "jan",
    type: "titel",
    minutes: 0.5,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var start = ctx.value("titel.values.start_date", "2026-05-25"); // DUMMY fallback: first measurement
      var days = daysBetween(start, ctx.now()); // counts up to the day the deck is shown
      var v = K.view(el, {
        headline: "YouTube Mining",
        subtitle: "Die deutschsprachige Smart-Home-YouTube-Landschaft im Detail",
        badges: [
          K.personBadge({ name: "Linus", state: "home" }),
          K.personBadge({ name: "Jan", state: "home" }),
          K.badge({ icon: "calendar", label: "Gastspiel 2026", content: F.date(TALK_DAY) }),
        ],
      });
      v.add(K.tile({ icon: "database", name: "Datenkrake", state: "Läuft seit " + F.plural(days, "Tag", "Tagen"), color: "primary" }), { span: 4 });
      v.add(K.tile({ icon: "youtube", name: "Kanäle", state: F.num(ctx.value("meta.channels_visible", 39)) + " im Kiosk", color: "primary" }), { span: 4 });
      v.add(K.updateTile({ name: "Datenkrake", latest: "Gastspiel-Edition" }), { span: 4 });
    },
  });

  // ---------- 2. Example: big number with a reveal (a switch flips, the number appears) ----------
  Deck.slide({
    id: "beispiel-zahl",
    title: "Beispiel: Zahl mit Aufdecken",
    part: "raum",
    speaker: "jan",
    type: "zusammenhang",
    minutes: 1,
    steps: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var v = K.view(el, { headline: "Wie viele von euch sitzen heute hier?" });
      var row = K.entityRow({ icon: "robot", color: "active", name: "Auflösung", secondary: "Automation", toggle: false });
      var count = K.sensorCard({ name: "Kanäle im Raum", icon: "account-group", value: "?", unit: "von " + ctx.room.total(), size: "hero", tone: "point" });
      var share = ctx.room.share("views"); // computed from the toggles, never stored
      var views = K.sensorCard({ name: "Ihr habt", icon: "eye", value: share == null ? F.EMPTY : F.pct(share), unit: "aller Aufrufe", size: "xl",
        secondary: "der " + ctx.room.total() + " Kanäle im Kiosk" });
      v.add(K.entitiesCard({ rows: [row] }), { span: 4 });
      v.add(count, { span: 4 });
      v.add(views, { span: 4 });
      el._parts = { row: row, count: count, views: views };
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      p.row.toggle.set(n >= 1);
      p.row.setSecondary(n >= 1 ? "Zuletzt ausgelöst gerade eben" : "Automation");
      p.count.setValue(n >= 1 ? ctx.fmt.num(ctx.room.count()) : "?");
      ctx.kit.reveal(p.views, n >= 1);
    },
  });

  // ---------- 3. Example: graph card with an ECharts line ----------
  Deck.slide({
    id: "beispiel-diagramm",
    title: "Beispiel: Diagramm-Karte",
    part: "videos",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var series = ctx.value("shorts.series", null);
      if (!series) {
        // DUMMY: placeholder series until deck-data.json has facts.shorts
        series = [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026].map(function (y, i) {
          return { year: y, shorts: [5, 9, 17, 137, 420, 880, 1210, 1442][i], long: [820, 1010, 1240, 1500, 1610, 1720, 1795, 1350][i] };
        });
      }
      series = series.filter(function (r) { return r.year >= 2019; });
      var v = K.view(el, { headline: "2026 wird zum ersten Mal mehr hochkant gefilmt", fill: true });
      var last = series[series.length - 1];
      var g = K.graphCard({ header: "Uploads je Jahr", icon: "chart-line",
        context: "Hochgeladene Videos der 39 Kiosk-Kanäle je Jahr, " + last.year + " bis " + ctx.value("meta.snapshot_label", "zum Snapshot") + "." });
      v.add(g, { span: 8, fill: true });
      v.add(K.stack([
        K.sensorCard({ name: "Shorts " + last.year, icon: "phone-rotate-portrait", value: F.num(last.shorts), unit: "Shorts", size: "xl", tone: "point" }),
        K.sensorCard({ name: "Lange Videos " + last.year, icon: "video-outline", value: F.num(last.long), unit: "Videos", size: "xl" }),
      ]), { span: 4 });
      ctx.charts.line(g.chartEl, {
        x: { type: "category", data: series.map(function (r) { return String(r.year); }), unit: "Jahr" },
        y: { unit: "Videos" },
        marks: [{ x: "2021", label: "Shorts in DE" }],
        series: [
          { name: "Lange Videos", color: "rest", data: series.map(function (r) { return r.long; }) },
          { name: "Shorts", color: "point", data: series.map(function (r) { return r.shorts; }), markers: true },
        ],
      });
    },
  });
})();
