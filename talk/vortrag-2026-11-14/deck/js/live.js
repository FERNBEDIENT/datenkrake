/* Live values from the public PostgREST API, with the snapshot as last-known state.
 * Global `Live`. A slide gets a scope as ctx.live; the engine stops it when the slide leaves.
 *
 * Rules: poll slowly (default every 45 s, at least 2 s between any two requests of the
 * whole deck, API limit is 10 req/s per IP), only while the slide is visible, and on any
 * failure keep showing the last known value with "Stand: …" like HA does. Never an
 * error, spinner or empty card. */
(function (root) {
  "use strict";

  var Live = {
    base: "https://open.datenkrake.gastspiel.rath.li/api/",
    enabled: true,      // false in preview and print mode: snapshot only
    minGap: 2000,       // ms between two requests, deck-wide
    timeout: 8000,      // ms per request
    defaultEvery: 45,   // s between polls of one handle
    log: [],            // last results, for the presenter view and tests
    onLog: null,        // callback(entry) after every request; the engine forwards it to the presenter
  };

  var queue = Promise.resolve();
  var lastAt = 0;
  function throttled(fn) {
    var run = queue.then(function () {
      var wait = Math.max(0, lastAt + Live.minGap - Date.now());
      return new Promise(function (r) { setTimeout(r, wait); }).then(function () {
        lastAt = Date.now();
        return fn();
      });
    });
    queue = run.catch(function () {});
    return run;
  }

  // Live.fetch("channel_stats?channel_id=eq.UC…&order=observed_at.desc&limit=1") → Promise<rows>
  // With opts.count the request asks PostgREST for an exact count; rows.count holds it
  // (use limit=1 or a Range so only the count travels).
  Live.fetch = function (path, base, opts) {
    opts = opts || {};
    return throttled(function () {
      if (typeof navigator !== "undefined" && navigator.onLine === false) throw new Error("offline");
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, Live.timeout);
      var headers = { Accept: "application/json" };
      if (opts.count) { headers.Prefer = "count=exact"; headers["Range-Unit"] = "items"; headers.Range = "0-0"; }
      return fetch((base || Live.base) + path, { signal: ctrl ? ctrl.signal : undefined, headers: headers, cache: "no-store" })
        .then(function (res) {
          if (!res.ok && res.status !== 206) throw new Error("HTTP " + res.status);
          var range = res.headers.get("Content-Range") || "";
          return res.json().then(function (rows) {
            var m = /\/(\d+)$/.exec(range);
            if (Array.isArray(rows)) rows.count = m ? Number(m[1]) : null;
            return rows;
          });
        })
        .finally(function () { clearTimeout(timer); });
    });
  };

  // Handle: polls one query and reports { value, at, live } to onUpdate. The first report is
  // the fallback (snapshot) so the card is never empty.
  function Handle(opts) {
    this.opts = opts;
    this.state = { value: opts.fallback ? opts.fallback.value : null, at: opts.fallback ? opts.fallback.at : null, live: false };
    this.timer = null;
    this.stopped = false;
    if (opts.onUpdate) opts.onUpdate(this.state);
  }
  Handle.prototype.start = function () {
    var self = this;
    if (!Live.enabled || !this.opts.path) return this;
    var tick = function () {
      if (self.stopped) return;
      if (typeof document !== "undefined" && document.hidden) { self.timer = setTimeout(tick, 5000); return; }
      Live.fetch(typeof self.opts.path === "function" ? self.opts.path() : self.opts.path, self.opts.base, { count: self.opts.count })
        .then(function (rows) {
          if (self.stopped) return;
          var r = self.opts.pick ? self.opts.pick(rows) : rows && rows[0] ? { value: rows[0].value, at: rows[0].observed_at } : null;
          if (r && r.value != null && isFinite(r.value)) {
            self.state = { value: r.value, at: r.at || new Date().toISOString(), live: true };
            Live.log.unshift({ path: self.opts.path, ok: true, at: new Date().toISOString(), value: r.value });
            if (Live.onLog) Live.onLog(Live.log[0]);
            if (self.opts.onUpdate) self.opts.onUpdate(self.state);
          }
        })
        .catch(function (e) {
          Live.log.unshift({ path: self.opts.path, ok: false, at: new Date().toISOString(), error: String(e && e.message || e) });
          if (Live.onLog) Live.onLog(Live.log[0]);
        })
        .finally(function () {
          Live.log.length = Math.min(Live.log.length, 20);
          if (!self.stopped) self.timer = setTimeout(tick, (self.opts.every || Live.defaultEvery) * 1000);
        });
    };
    tick();
    return this;
  };
  Handle.prototype.stop = function () {
    this.stopped = true;
    clearTimeout(this.timer);
  };

  // A scope groups the handles of one slide.
  Live.scope = function () {
    var handles = [];
    var Kit = root.Kit, Fmt = root.Fmt;
    var scope = {
      // scope.poll({ path, pick: rows => ({ value, at }), fallback: { value, at }, every: 45, count: false, onUpdate(state) })
      // path may be a function, so it can use ctx.talkStart() at request time.
      poll: function (opts) {
        var hd = new Handle(opts);
        handles.push(hd);
        return hd.start();
      },
      stopAll: function () { handles.forEach(function (hd) { hd.stop(); }); handles = []; },
      // A big-number sensor card that updates itself.
      // scope.sensorCard({ name, icon, unit, format: Fmt.num, path, pick, fallback: { value, at }, every, size, tone })
      sensorCard: function (o) {
        var fmt = o.format || Fmt.num;
        var card = Kit.sensorCard(Object.assign({}, o, { value: Fmt.EMPTY, secondary: "" }));
        scope.poll(Object.assign({}, o, { onUpdate: function (st) {
          card.setValue(st.value == null ? Fmt.EMPTY : fmt(st.value));
          card.setSecondary(st.at ? Fmt.stand(st.at) : "");
          card.dataset.live = st.live ? "live" : "snapshot";
        } }));
        return card;
      },
      // An entity row that updates itself (state right, "Stand: …" as secondary text).
      entityRow: function (o) {
        var fmt = o.format || Fmt.num;
        var row = Kit.entityRow(Object.assign({}, o, { state: Fmt.EMPTY, secondary: "" }));
        scope.poll(Object.assign({}, o, { onUpdate: function (st) {
          row.setState(st.value == null ? Fmt.EMPTY : fmt(st.value) + (o.unit ? Fmt.NBSP + o.unit : ""));
          row.setSecondary(st.at ? Fmt.stand(st.at) : "");
          row.dataset.live = st.live ? "live" : "snapshot";
        } }));
        return row;
      },
    };
    return scope;
  };

  root.Live = Live;
})(window);
