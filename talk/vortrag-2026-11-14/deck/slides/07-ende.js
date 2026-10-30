/* 07-ende: Selbstexperiment FERNBEDIENT and the ending (GLIEDERUNG.md, slides 46–50).
 * Every number comes from deck-data.json (facts fernbedient, champion, hof, live-raum,
 * danke) or from the open API on the two live slides; counts that depend on the room are
 * computed from ctx.room at render time. */
(function () {
  "use strict";

  var SELF = "fernbedient";
  var DAY = 86400000;

  // ---------- small helpers ----------
  // Calendar day in Berlin ("2026-11-14") of a Date.
  function berlinDay(d) {
    try {
      return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }
  function dayMs(iso) { return Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)); }
  function daysBetween(a, b) { return Math.round((dayMs(b) - dayMs(a)) / DAY); }
  function addDays(iso, n) { return new Date(dayMs(iso) + n * DAY).toISOString().slice(0, 10); }
  // deck-data writes UTC timestamps without a zone ("2026-10-18T11:48:56"); new Date() would read them as local time.
  function utc(s) {
    if (!s) return null;
    s = String(s);
    return /(Z|[+-]\d\d:?\d\d)$/.test(s) ? s : s + "Z";
  }
  // "a", "a und b", "a, b und c"
  function joinAnd(list) {
    if (list.length < 2) return list.join("");
    return list.slice(0, -1).join(", ") + " und " + list[list.length - 1];
  }
  // Shorten a quote at a word boundary.
  function clip(text, max) {
    text = String(text || "").replace(/\s+/g, " ").trim();
    if (text.length <= max) return text;
    var cut = text.slice(0, max);
    var sp = cut.lastIndexOf(" ");
    return (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,.;:–-]+$/, "") + "…";
  }
  // Month label for a daily axis: only on the first of a month, without the year (it stands in the context line).
  function monthTick(F, iso) {
    return String(iso).slice(8) === "01" ? F.MONTHS_SHORT[+String(iso).slice(5, 7) - 1] : "";
  }
  // Replace the rows of an entities card.
  function setRows(K, card, rows) {
    var box = card.querySelector(".card-content");
    while (box.firstChild) box.removeChild(box.firstChild);
    card.rows = rows.map(function (r) { var n = r instanceof Node ? r : K.entityRow(r); box.appendChild(n); return n; });
  }

  // ======================================================================
  // 46 · fernbedient: the integration card of our own channel
  // ======================================================================
  Deck.slide({
    id: "fernbedient",
    title: "Selbstexperiment",
    part: "experiment",
    speaker: "beide",
    type: "schaufenster",
    minutes: 1.5,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var videos = ctx.value("fernbedient.values.videos", 0);
      var shorts = ctx.value("fernbedient.values.shorts", 0);
      var shortsOnline = ctx.value("fernbedient.values.shorts_online", shorts);
      var gone = ctx.value("fernbedient.values.gone", 0);
      var goneSeen = ctx.value("fernbedient.values.gone_last_seen", null);
      var views = ctx.value("fernbedient.values.views", null);
      var viewsFrom = ctx.value("fernbedient.values.views_oldest_measurement", null);
      var viewsTo = ctx.value("fernbedient.values.views_newest_measurement", null);
      var shortsShare = ctx.value("fernbedient.values.shorts_view_share", null);
      var firstViews = ctx.value("fernbedient.values.first_video_views", null);
      var firstMeasured = ctx.value("fernbedient.values.first_video_views_measured", null);
      var titles = ctx.value("fernbedient.values.first_video_titles", null);
      var thumbs = ctx.value("fernbedient.values.first_video_thumbnails", null);
      var lastUpload = ctx.value("fernbedient.values.last_upload", null);
      var subs = ctx.value("fernbedient.values.subs", null);
      var uploadDays = fact.upload_days || [];

      var days = lastUpload ? daysBetween(lastUpload, berlinDay(ctx.now())) : null; // counts up to the day the deck is shown

      var v = K.view(el, {
        headline: "Unser Selbstexperiment: " + F.plural(videos, "Video", "Videos") + ", " + F.plural(shorts, "Short", "Shorts") + ", dann Funkstille",
        layout: "8+4",
      });

      var dayTexts = uploadDays.map(function (d, i) { return i === uploadDays.length - 1 ? F.date(d) : F.dayMonth(d); });
      var rows = [
        { icon: "youtube", name: "Hochgeladen", secondary: dayTexts.length ? "am " + joinAnd(dayTexts) : "",
          state: F.plural(videos, "Video", "Videos") + " + " + F.plural(shorts, "Short", "Shorts") },
      ];
      // Shorts that the Datenkrake has not seen for a month: probably deleted or private.
      if (gone > 0) rows.push({ icon: "play-box-multiple", name: "Noch online",
        secondary: F.plural(gone, "Short", "Shorts") + (goneSeen ? " zuletzt am " + F.dayMonth(goneSeen) + " gesehen" : " nicht mehr zu sehen"),
        state: F.plural(videos, "Video", "Videos") + " + " + F.plural(shortsOnline, "Short", "Shorts") });
      // Views: the highest measurement per video, summed. The long videos are polled rarely, so
      // this is a lower bound with a measurement period, not a current state.
      rows.push({ icon: "eye", name: "Aufrufe",
        secondary: [shortsShare == null ? null : F.share(shortsShare) + " über die Shorts",
          viewsFrom && viewsTo ? "gemessen " + F.dayMonth(viewsFrom) + " bis " + F.dayMonth(viewsTo) : null].filter(Boolean).join(", "),
        state: "mind. " + F.short(views) });
      rows.push({ icon: "ab-testing", name: "A/B-Tests des ersten Videos",
        secondary: firstViews == null ? "" : F.plural(firstViews, "Aufruf", "Aufrufe") + (firstMeasured ? ", Stand " + F.dayMonth(firstMeasured) : ""),
        state: F.plural(titles, "Titel", "Titel") + ", " + F.plural(thumbs, "Thumbnail", "Thumbnails") });
      var integration = K.entitiesCard({ header: "FERNBEDIENT – 1 Gerät, " + F.plural(subs, "Abo", "Abos"), headerIcon: "remote", rows: rows });

      // Welcome comments of creators under our videos: a prod aggregate. Shown only when the
      // data exists ("willkommen" rows), and only from creator accounts of creators in the room.
      var byCh = {};
      (fact.willkommen || []).forEach(function (r) {
        if (!r || !r.ch || r.ch === SELF || !ctx.room.has(r.ch) || !r.text) return;
        if (!byCh[r.ch] || String(r.text).length < String(byCh[r.ch]).length) byCh[r.ch] = r.text;
      });
      var quotes = Object.keys(byCh).map(function (k) { return { ch: k, text: clip(byCh[k], 60) }; })
        .sort(function (a, b) { return a.text.length - b.text.length; }).slice(0, 2);

      var silence = K.sensorCard({
        name: "Seit dem letzten Upload", icon: "timer-sand",
        value: days == null ? F.EMPTY : F.num(days), unit: days === 1 ? "Tag" : "Tage",
        secondary: lastUpload ? "Letzter Upload am " + F.date(lastUpload) : "",
        size: quotes.length ? "xl" : "hero", tone: "point",
      });

      v.add(integration);
      if (quotes.length) {
        var welcome = K.markdownCard({
          title: "Willkommen in der Szene",
          text: quotes.map(function (q) {
            return K.h("p", null, F.quote(q.text) + " ", K.h("span", { class: "muted" }, "– " + ctx.title(q.ch)));
          }),
        });
        v.add(K.stack([silence, welcome], { gap: "l" }));
      } else {
        v.add(silence);
      }
    },
  });

  // ======================================================================
  // 47 · champion: subscriber history like an HA history graph, a live sensor
  // ======================================================================
  Deck.slide({
    id: "champion",
    title: "Wachstums-Champion",
    part: "experiment",
    speaker: "beide",
    type: "zusammenhang",
    minutes: 1.5,
    steps: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var series = (fact.series || []).filter(function (r) { return r && r.day && r.subs != null; });
      var subsNow = ctx.value("champion.values.subs_now", null);
      var gain = ctx.value("champion.values.gain", null);
      var lastChange = utc(ctx.value("champion.values.last_change_utc", null));
      var snapAt = ctx.value("meta.snapshot_utc", null);
      var first = series.length ? series[0].day : null, last = series.length ? series[series.length - 1].day : null;

      // Badges: both ranks come from the kiosk's own lists, and the kiosk counts uploads per week
      // only between the first and the last upload. That is the joke, so the badge says where it is from.
      var growth = (fact.growth || []).slice().sort(function (a, b) { return b.pct_per_30d - a.pct_per_30d; });
      var gRank = growth.findIndex(function (r) { return r.ch === SELF; }) + 1;
      var gOwn = growth[gRank - 1];
      var upw = (fact.uploads_per_week || []).slice().sort(function (a, b) { return b.uploads_per_week - a.uploads_per_week; });
      var uRank = upw.findIndex(function (r) { return r.ch === SELF; }) + 1;
      var badges = [];
      if (gOwn) badges.push(K.badge({ icon: "trophy", size: "l", label: "Wachstum, auf 30 Tage hochgerechnet",
        content: F.pct(gOwn.pct_per_30d * 100, { signed: true }) + " · Platz " + F.num(gRank) + " von " + F.num(growth.length) }));
      if (uRank > 0) badges.push(K.badge({ icon: "calendar-week", size: "l", label: "Uploads pro Woche laut Kiosk-Rangliste",
        content: F.rate(upw[uRank - 1].uploads_per_week) + " · Platz " + F.num(uRank) }));

      var v = K.view(el, { headline: "Wir sind der Wachstums-Champion der Szene", badges: badges, fill: true, layout: "8+4" });

      // History graph: one value per day, gaps stay gaps (no measurement), upload days as points.
      var byDay = {};
      series.forEach(function (r) { byDay[r.day] = r.subs; });
      var uploads = {};
      (ctx.fact("fernbedient").upload_days || []).forEach(function (d) { uploads[d] = true; });
      var days = [];
      for (var d = first; d && d <= last; d = addDays(d, 1)) days.push(d);
      var hasGap = days.some(function (x) { return byDay[x] == null; });
      var data = days.map(function (x) {
        if (byDay[x] == null) return null;
        return uploads[x] ? { value: byDay[x], symbol: "circle" } : { value: byDay[x], symbol: "none" };
      });
      var g = K.graphCard({
        header: "FERNBEDIENT Abonnenten",
        context: "Höchster angezeigter Wert je Tag, " + (first ? F.dayMonth(first) + " bis " + F.date(last) : F.EMPTY)
          + ". Punkte: unsere Upload-Tage" + (hasGap ? "; Lücke: keine Messung." : "."),
      });
      v.add(g, { fill: true });

      // Live sensor: our subscriber count with HA's "zuletzt geändert". It barely moves.
      var live = K.sensorCard({ name: "FERNBEDIENT Abonnenten", icon: "youtube-subscription", value: F.num(subsNow), unit: "Abos", size: "l", secondary: "" });
      var sec = live.querySelector(".sensor-secondary");
      var secChanged = K.h("div", null, ""), secStand = K.h("div", null, "");
      sec.appendChild(secChanged);
      sec.appendChild(secStand);

      // Comparison: how long the fastest creators in the room need for our whole gain, in the
      // same window as our own series (first to last day of FERNBEDIENT).
      var times = (fact.time_for_our_gain || []).filter(function (r) { return r.ch !== SELF && r.hours_for_our_gain != null; })
        .sort(function (a, b) { return a.hours_for_our_gain - b.hours_for_our_gain; });
      var inRoom = times.filter(function (r) { return ctx.room.has(r.ch); });
      var pick = (inRoom.length ? inRoom : times).slice(0, 2);
      var cmpCard = K.entitiesCard({
        rows: pick.map(function (r) {
          return { icon: "youtube", name: ctx.title(r.ch),
            secondary: F.signed(r.gain_same_window) + " Abos", state: F.hours(r.hours_for_our_gain) };
        }),
      });
      // A section heading instead of a card title keeps the right column as tall as the graph.
      // The window is the same as the graph's (the abos slide counts from another day, so it is named).
      var cmp = K.stack([K.heading({ text: "Zeit für " + F.plural(gain, "Abo", "Abos"), icon: "timer-outline",
        badges: first ? [{ icon: "calendar", text: "seit " + F.dayMonth(first) }] : null }), cmpCard]);
      v.add(K.stack([live, cmp], { gap: "l" }));

      el._parts = { headline: v.headline, cmp: cmp, live: live, secChanged: secChanged, secStand: secStand,
        subsNow: subsNow, lastChange: lastChange, snapAt: snapAt, chId: ctx.channel(SELF).id };

      var inst = ctx.charts.line(g.chartEl, {
        x: { type: "category", data: days, format: function (x) { return monthTick(F, x); } },
        y: { unit: "Abos", format: F.num },
        // no end label: the live sensor next to the graph carries the current value
        series: [{ name: "FERNBEDIENT", color: "point", data: data, markers: true, step: "end", endLabel: false }],
        rightPad: 16,
      });
      inst.setOption({
        xAxis: { axisLabel: { interval: function (i) { return days[i] && days[i].slice(8) === "01"; } } },
        series: [{ showAllSymbol: true }],   // ECharts thins out symbols on dense lines; the two upload points must stay
      });

      showSubs(el, ctx, { value: subsNow, at: snapAt, live: false });
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      p.headline.textContent = n >= 1 ? "Wir sind der Wachstums-Champion der Szene, relativ" : "Wir sind der Wachstums-Champion der Szene";
      ctx.kit.reveal(p.cmp, n >= 1);
    },
    enter: function (el, ctx) {
      var p = el._parts;
      if (!p || !p.chId) return;
      ctx.live.poll({
        path: "channel_stats?channel_id=eq." + p.chId + "&order=observed_at.desc&limit=1&select=observed_at,subscribers",
        pick: function (rows) { return rows && rows[0] && rows[0].subscribers != null ? { value: rows[0].subscribers, at: rows[0].observed_at } : null; },
        fallback: { value: p.subsNow, at: p.snapAt },
        every: 60,
        onUpdate: function (st) { showSubs(el, ctx, st); },
      });
    },
  });

  // The subscriber sensor's state and its "Zuletzt geändert" line.
  function showSubs(el, ctx, st) {
    var F = ctx.fmt, p = el._parts;
    if (!p || st.value == null) return;
    p.live.setValue(F.num(st.value));
    var changed = null;
    if (!st.live || st.value === p.subsNow) changed = p.lastChange;   // as in the snapshot
    else if (p.chg && p.chg.value === st.value) changed = p.chg.at;   // changed after the snapshot, time known
    else if (p.chgFor !== st.value) {
      // Changed after the snapshot: ask (every 5 min) when the count was last different.
      var want = st.value;
      if (p.chgPoll) p.chgPoll.stop();
      p.chgFor = want;
      p.chgPoll = ctx.live.poll({
        path: "channel_stats?channel_id=eq." + p.chId + "&subscribers=neq." + want + "&order=observed_at.desc&limit=1&select=observed_at",
        pick: function (rows) { return rows && rows[0] ? { value: Date.parse(rows[0].observed_at), at: rows[0].observed_at } : null; },
        every: 300,
        onUpdate: function (s) {
          if (!s.live || p.chgFor !== want) return;
          p.chg = { value: want, at: s.at };
          if (p.lastSt) showSubs(el, ctx, p.lastSt);
        },
      });
    }
    p.lastSt = st;
    p.secChanged.textContent = changed ? "Zuletzt geändert " + F.ago(changed, ctx.now()) : "";
    p.secStand.textContent = st.live && changed ? "" : F.stand(st.at);
  }

  // ======================================================================
  // 48 · hof: the Gastspiel in the scene's own videos
  // ======================================================================
  Deck.slide({
    id: "hof",
    title: "Hof",
    part: "danke",
    speaker: "jan",
    type: "schaufenster",
    minutes: 0.75,
    steps: 1,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var val = fact.values || {};
      var nVideos = ctx.value("hof.values.gastspiel_videos", null);
      var nChannels = ctx.value("hof.values.gastspiel_channels", null);
      var firstMention = ctx.value("hof.values.gastspiel_first_mention", null);
      var channels = ctx.value("meta.channels_visible", null);

      // The podcast quote as the view's subtitle (ASR text, cut after "Deutschlands", compound
      // written as one word). The second podcast channel comes from the video description.
      var q = val.quote || {};
      var qt = String(q.text || "");
      var cut = qt.indexOf("Deutschlands");
      if (cut >= 0) qt = qt.slice(0, cut + "Deutschlands".length);
      qt = qt.replace(/Smart Home Event/g, "Smart-Home-Event").replace(/[\s,]+$/, "");
      var v = K.view(el, {
        headline: "Das Gastspiel kam schon in " + F.plural(nVideos, "Video", "Videos") + " von " + F.plural(nChannels, "Kanal", "Kanälen") + " vor",
        subtitle: qt ? F.quote(qt) + " – Podcast von " + joinAnd([ctx.title(q.ch || "smarterkram"), ctx.title("t_flow")]) + (q.day ? ", " + F.date(q.day) : "") : null,
        fill: true, layout: "8+4",
      });

      var rows = (fact.rows || []).map(function (r, i, all) {
        return { label: ctx.title(r.ch), key: r.ch, value: r.videos, showLabel: i === 0 || i === all.length - 1 };
      });
      var mixed = rows.some(function (r) { return ctx.room.has(r.key); }) && rows.some(function (r) { return !ctx.room.has(r.key); });
      var bars = K.graphCard({
        context: "Titel, Beschreibung oder gesprochener Text, ohne Kommentare, " + F.num(channels) + " Kanäle, "
          + (firstMention ? F.date(firstMention) + " bis " : "") + ctx.value("meta.snapshot_label", F.EMPTY) + "." + (mixed ? " Blau: heute hier." : ""),
      });

      // Logbook of the farm: tractors and the talks of the first Gastspiel (the chickens went to the notes: no room in 4 columns).
      var traktor = {};
      (fact.traktor || []).forEach(function (r) { traktor[r.label] = r.segments; });
      var rest = [];
      if (traktor.aktor) rest.push(F.num(traktor.aktor) + " verhörte „Aktoren“");
      if (traktor.unklar) rest.push(F.num(traktor.unklar) + " unklar");
      if (traktor.extraktor) rest.push(F.num(traktor.extraktor) + " „Extraktor“");
      var talk = (fact.talks || [])[0];
      var talkDay = talk ? String(talk.published_local).slice(0, 10) : null;
      var eventDay = talk ? addDays(talkDay, -talk.days_after_event) : null;
      var entries = [];
      if (val.traktor_segments != null) entries.push({ icon: "tractor", name: "Traktor", message: F.num(val.traktor_segments) + "-mal, davon " + F.num(val.traktor_real) + " echt",
        context: rest.length ? "sonst " + joinAnd(rest) : null });
      if (talk) entries.push({ icon: "play-circle-outline", name: "Talks", message: "nach " + F.plural(talk.days_after_event, "Tag", "Tagen") + " online",
        context: "Gastspiel " + eventDay.slice(0, 4), time: F.date(talkDay) });
      var log = K.logbookCard({ entries: entries });
      // Step 1: the same delay, applied to tonight (on stage the real date, in print the snapshot).
      // Added in step() so that step 0 has no empty slot in the list.
      var expected = talk ? { icon: "timer-sand", color: "point", name: "Dieser Vortrag", message: "ab " + F.monthLong(addDays(berlinDay(ctx.now()), talk.days_after_event)) } : null;

      v.add(bars, { fill: true });
      v.add(log);
      el._parts = { log: log, expected: expected, node: null };

      ctx.charts.bars(bars.chartEl, { rows: rows, unit: "Videos", room: ctx.room, labels: "highlight" });
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      if (!p.expected) return;
      if (n >= 1 && !p.node) {
        var node = p.node = p.log.addEntry(p.expected);
        ctx.kit.reveal(node, false);
        requestAnimationFrame(function () { requestAnimationFrame(function () { ctx.kit.reveal(node, true); }); });
      } else if (n < 1 && p.node) {
        p.node.parentNode.removeChild(p.node);
        p.node = null;
      }
    },
  });

  // ======================================================================
  // 49 · live-raum: views of the room's recent videos since the talk started (live)
  // ======================================================================
  Deck.slide({
    id: "live-raum",
    title: "Live: Aufrufe im Raum",
    part: "danke",
    speaker: "linus",
    type: "zusammenhang",
    minutes: 0.5,
    skip: function (ctx) { return ctx.room.count() === 0; },
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var fact = ctx.fact();
      var win = String(fact.window || "").split(" – ");
      var winDays = win.length === 2 ? Math.round((Date.parse(utc(win[1])) - Date.parse(utc(win[0]))) / DAY) : null;
      var rows = (fact.rows || []).filter(function (r) { return r.ch !== SELF && ctx.room.has(r.ch); });
      var snapSum = rows.reduce(function (s, r) { return s + (r.views || 0); }, 0);
      var snapAt = rows.reduce(function (m, r) { return r.observed_utc && (!m || r.observed_utc > m) ? r.observed_utc : m; }, null);
      var suz = ctx.room.has("spiel_und_zeug") ? ctx.value("live-raum.values.spiel_und_zeug_newest_long", null) : null;

      // Texts are set by showRoomSnapshot / showRoomLive; the placeholders only create the elements.
      var v = K.view(el, { headline: "Seit Beginn des Vortrags", layout: "8+4" });
      var hero = K.sensorCard({ icon: "eye", value: F.EMPTY, unit: "Aufrufe", secondary: "", size: "hero", tone: "point" });
      // Andreas' newest video is one video, so it is a tile of its own, not a row among channel totals.
      var video = suz ? K.tile({ icon: "youtube", color: "sensor", name: suz.title || F.EMPTY, state: "" }) : null;
      var list = K.entitiesCard({ rows: [] });
      v.add(video ? K.stack([hero, video], { gap: "l" }) : hero);
      v.add(list);

      el._parts = {
        v: v, hero: hero, video: video, list: list, winDays: winDays, rows: rows, snapSum: snapSum, snapAt: utc(snapAt), suz: suz,
        ids: ctx.room.keys().map(function (k) { return ctx.channel(k).id; }).filter(Boolean),
        suzId: ctx.channel("spiel_und_zeug").id, max: 0,
      };
      showRoomSnapshot(el, ctx);
    },
    enter: function (el, ctx) {
      var p = el._parts;
      var t0 = ctx.talkStart();
      // Only for a talk that is running: a timer from yesterday's rehearsal would give nonsense.
      if (!p || !p.ids.length || !t0 || ctx.now() - t0 > 12 * 3600000 || ctx.now() < t0) return;
      p.t0 = t0.getTime();
      var from = new Date(p.t0 - (p.winDays || 7) * DAY).toISOString();
      var base = "videos?select=id,channel_id,title,published_at,is_short,video_stats(observed_at,views)"
        + "&channel_id=in.(" + p.ids.join(",") + ")&published_at=gte." + from
        + "&video_stats.order=observed_at.desc&video_stats.limit=1&order=published_at.desc";
      // Views at the start of the talk: the newest measurement up to T0, fetched once.
      var h0 = ctx.live.poll({
        path: base + "&video_stats.observed_at=lte." + t0.toISOString(),
        pick: function (rows) {
          if (!Array.isArray(rows)) return null;
          var m = {};
          rows.forEach(function (r) { m[r.id] = r.video_stats && r.video_stats[0] ? r.video_stats[0].views : null; });
          p.base = m;
          return { value: rows.length, at: t0.toISOString() };
        },
        every: 60,
        onUpdate: function (st) { if (st.live) { h0.stop(); showRoomLive(el, ctx); } },
      });
      // Views now, every minute.
      ctx.live.poll({
        path: base,
        pick: function (rows) {
          if (!Array.isArray(rows)) return null;
          p.now = rows;
          return { value: rows.length, at: new Date().toISOString() };
        },
        every: 60,
        onUpdate: function (st) { if (st.live) showRoomLive(el, ctx); },
      });
    },
  });

  // Last known state from deck-data: the room's videos of the last days with their views.
  function showRoomSnapshot(el, ctx) {
    var K = ctx.kit, F = ctx.fmt, p = el._parts;
    var span = p.winDays != null ? F.plural(p.winDays, "Tag", "Tage") : F.EMPTY;
    p.v.headline.textContent = "Eure Videos der letzten " + span + " stehen zusammen bei " + F.short(p.snapSum) + " Aufrufen";
    p.hero.setValue(F.num(p.snapSum));            // a counter: exact
    p.hero.setSecondary(p.snapAt ? F.stand(p.snapAt) : "");
    if (p.video) p.video.setState(videoState(ctx, utc(p.suz.published_utc), F.short(p.suz.views) + " Aufrufe"));

    var per = {};
    p.rows.forEach(function (r) {
      per[r.ch] = per[r.ch] || { ch: r.ch, n: 0, v: 0 };
      per[r.ch].n++;
      per[r.ch].v += r.views || 0;
    });
    setRows(K, p.list, Object.keys(per).map(function (k) { return per[k]; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5)
      .map(function (c) { return creatorRow(ctx, c.ch, c.n, F.short(c.v)); }));
  }

  // Live: views gained since the talk started, from two API answers (at T0 and now).
  function showRoomLive(el, ctx) {
    var K = ctx.kit, F = ctx.fmt, p = el._parts;
    if (!p.base || !p.now) return;
    var total = 0, at = null, per = {}, suzVid = null;
    var chKey = {};
    ctx.room.keys().forEach(function (k) { chKey[ctx.channel(k).id] = k; });
    p.now.forEach(function (vid) {
      var cur = vid.video_stats && vid.video_stats[0];
      if (!cur || cur.views == null) return;
      var b = p.base[vid.id];
      if (b == null) {
        if (Date.parse(vid.published_at) >= p.t0) b = 0;   // uploaded during the talk
        else return;                                      // no value before T0: unknown, leave out
      }
      var d = Math.max(0, cur.views - b);
      total += d;
      if (!at || cur.observed_at > at) at = cur.observed_at;
      if (vid.channel_id === p.suzId && !vid.is_short && p.suz && (!suzVid || vid.published_at > suzVid.published_at)) {
        suzVid = { title: vid.title, published_at: vid.published_at, d: d };
      }
      var k = chKey[vid.channel_id];
      if (!k) return;
      per[k] = per[k] || { ch: k, n: 0, v: 0 };
      per[k].n++;
      per[k].v += d;
    });
    // Counters wobble: never show less than before.
    p.max = Math.max(p.max || 0, total);
    var shown = p.max;
    p.v.headline.textContent = "Seit Beginn des Vortrags haben eure Videos " + F.num(shown) + " Aufrufe bekommen";
    p.hero.setValue(F.signed(shown, true));
    p.hero.setSecondary(at ? F.stand(at) : "");
    if (p.video && suzVid) {
      p.video.setName(suzVid.title || p.suz.title);
      p.video.setState(videoState(ctx, suzVid.published_at, F.signed(suzVid.d, true) + " seit Vortragsbeginn"));
    }
    setRows(K, p.list, Object.keys(per).map(function (k) { return per[k]; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5)
      .map(function (c) { return creatorRow(ctx, c.ch, c.n, F.signed(c.v, true)); }));
  }

  function videoState(ctx, published, views) {
    var F = ctx.fmt;
    return "Neuestes Video von " + ctx.title("spiel_und_zeug") + (published ? " · " + F.ago(published, ctx.now()) : "") + " · " + views;
  }
  // Only creators in the room are listed, so their icons stay neutral (colour rule).
  function creatorRow(ctx, ch, n, state) {
    return { icon: "account", name: ctx.title(ch), secondary: ctx.fmt.plural(n, "Video", "Videos"), state: state };
  }

  // ======================================================================
  // 50 · danke: the thank-you, then the Assist dialog for questions
  // ======================================================================
  Deck.slide({
    id: "danke",
    title: "Danke",
    part: "danke",
    speaker: "beide",
    type: "titel",
    minutes: 0.75,
    steps: 4,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var thanks = ctx.value("danke.values.gratitude", null);
      var lastUpload = ctx.value("fernbedient.values.last_upload", null);
      var days = lastUpload ? daysBetween(lastUpload, berlinDay(ctx.now())) : null;

      var v = K.view(el, { headline: "Das häufigste Gefühl in euren Kommentarspalten ist auch unseres", layout: "8+4" });
      // The state is the word itself, in the largest kit size; the count is the exact final number.
      v.add(K.sensorCard({
        name: "Häufigstes Gefühl in euren Kommentaren", icon: "heart", value: "Danke", size: "hero", tone: "point",
        secondary: F.num(thanks) + "-mal, eure eigenen Antworten eingerechnet",
      }));
      v.add(K.markdownCard({ text: [
        "Von uns kommt jetzt eins dazu, und zwar an alle, die erklären, antworten, herzen und hochladen.",
        "Und ganz besonders an Andreas fürs Gastgeben.",
      ] }));

      // Easter egg: the Assist pipeline "Datenkrake" knows about our channel.
      var assist = K.assist({ pipeline: "Datenkrake", messages: [
        { from: "user", text: "Wann kommt das nächste Video von FERNBEDIENT?" },
        { from: "hass", text: "Dazu habe ich keine Daten. Das letzte kam vor " + F.plural(days, "Tag", "Tagen") + "." },
        { from: "user", text: "Und jetzt?" },
        { from: "hass", text: "Jetzt seid ihr dran. Fragen gern hier oder nachher bei einem Getränk." },
      ] });
      // One message per click, like the logbook on the warum slide. A hidden copy of the whole chat
      // keeps the dialog at its final height; the visible messages sit at the bottom, so every new
      // one pushes the older ones up.
      var box = assist.querySelector(".messages");
      var live = [].slice.call(box.children);
      var ghost = live.map(function (m) { return m.cloneNode(true); });
      box.classList.add("deck-chat");
      box.appendChild(K.h("div", { class: "deck-chat-ghost" }, ghost));
      box.appendChild(K.h("div", { class: "deck-chat-live" }, live));
      ctx.overlay.appendChild(assist);
      el._parts = { assist: assist, live: live, ghost: ghost };
    },
    step: function (el, ctx, n) {
      var p = el._parts;
      var prev = p.step;
      p.step = n;
      ctx.kit.reveal(p.assist, n >= 1, { gone: true });
      // Only a single click forward animates; going back, jumping and the PDF set the state.
      var animate = ctx.mode === "stage" && prev === n - 1 && n >= 1;
      p.live.forEach(function (m, i) {
        m.classList.toggle("gone", i >= n);
        m.classList.remove("in");
        if (!animate || i !== n - 1) return;
        m.style.setProperty("--chat-h", p.ghost[i].offsetHeight + "px");
        // the first message waits for the dialog to fade in
        m.style.setProperty("--chat-delay", n === 1 ? "200ms" : "0ms");
        void m.offsetWidth;
        m.classList.add("in");
      });
    },
  });
})();
