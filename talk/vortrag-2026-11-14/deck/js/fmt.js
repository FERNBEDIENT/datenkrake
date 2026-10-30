/* German number and date formatting after kiosk_nako.md.
 * A port of apps/web/src/lib/fmt.ts plus the date helpers the deck needs.
 * Global `Fmt` in the browser; also loaded by scripts/build_notes.mjs in Node. */
(function (root) {
  "use strict";

  var NBSP = " ";
  var NNBSP = " ";
  var MINUS = "−";
  var EMPTY = "–";
  var MONTHS_SHORT = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."];
  var MONTHS_LONG = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  var TZ = "Europe/Berlin";

  function toNum(n) {
    if (n == null || n === "") return null;
    var v = typeof n === "string" ? Number(n) : n;
    return typeof v === "number" && isFinite(v) ? v : null;
  }

  // Thousands separator "." and decimal comma, without relying on the ICU data of the runtime.
  function group(intStr) {
    return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  function fixed(abs, digits) {
    var s = abs.toFixed(digits);
    var parts = s.split(".");
    return group(parts[0]) + (parts[1] ? "," + parts[1] : "");
  }
  function upTo(abs, maxDigits) {
    // like toLocaleString with maximumFractionDigits: drop trailing zeros
    var s = abs.toFixed(maxDigits);
    if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
    var parts = s.split(".");
    return group(parts[0]) + (parts[1] ? "," + parts[1] : "");
  }
  // Commercial rounding on the magnitude (half away from zero), robust to float noise.
  function roundHalf(x, step) {
    return Math.round((x / step) * (1 + 1e-12)) * step;
  }

  function withSign(v, magnitude) {
    return v < 0 && /[1-9]/.test(magnitude) ? MINUS + magnitude : magnitude;
  }

  // Exact value with thousands separators: answers, ranks, sample sizes, tooltips.
  function num(n) {
    var v = toNum(n);
    if (v == null) return EMPTY;
    var abs = Math.abs(v);
    var s = Number.isInteger(abs) ? group(String(abs)) : upTo(abs, 3);
    return withSign(v, s);
  }

  var SHORT_STEPS = [
    { below: 1e3, step: 1 },
    { below: 1e5, step: 100 },
    { below: 1e6, step: 1e3 },
    { below: 1e7, step: 1e5 },
    { below: 1e9, step: 1e6 },
    { below: 1e10, step: 1e8 },
    { below: Infinity, step: 1e9 },
  ];
  function roundShort(abs) {
    for (var i = 0; i < SHORT_STEPS.length; i++) {
      var s = SHORT_STEPS[i];
      if (abs >= s.below) continue;
      abs = roundHalf(abs, s.step);
      if (abs < s.below) return abs;
    }
    return abs;
  }

  // Rounded value for tiles, axes and running text: 1.200 · 12.300 · 123.000 · 1,2 Mio. · 12 Mio.
  function short(n) {
    var v = toNum(n);
    if (v == null) return EMPTY;
    var r = roundShort(Math.abs(v));
    var s;
    if (r < 1e6) s = upTo(r, 0);
    else if (r < 1e7) s = upTo(r / 1e6, 1) + NBSP + "Mio.";
    else if (r < 1e9) s = upTo(r / 1e6, 0) + NBSP + "Mio.";
    else if (r < 1e10) s = upTo(r / 1e9, 1) + NBSP + "Mrd.";
    else s = upTo(r / 1e9, 0) + NBSP + "Mrd.";
    return withSign(v, s);
  }

  // Fixed number of decimals: dec(0.624, 2) → 0,62
  function dec(n, digits) {
    var v = toNum(n);
    if (v == null) return EMPTY;
    return withSign(v, fixed(Math.abs(v), digits == null ? 1 : digits));
  }

  // Rates, factors, averages: one decimal below 10 (2,4), whole from 10 (12), compact from 1.000.
  function rate(n) {
    var v = toNum(n);
    if (v == null) return EMPTY;
    var abs = Math.abs(v);
    if (Math.round(abs * 10) / 10 < 10) return withSign(v, fixed(abs, 1));
    return short(v);
  }

  // Percent from a value already in percent (12.3, not 0.123).
  // opts.signed for changes (+12 %, −3 %, ±0 %); opts.digits pins the precision.
  function pct(n, opts) {
    opts = opts || {};
    var v = toNum(n);
    if (v == null) return EMPTY;
    var abs = Math.abs(v);
    var digits = opts.digits != null ? opts.digits : Math.round(abs * 10) / 10 < 10 ? 1 : 0;
    var s = fixed(abs, digits);
    var zero = !/[1-9]/.test(s);
    var sign = zero ? (opts.signed ? "±" : "") : v < 0 ? MINUS : opts.signed ? "+" : "";
    return sign + (zero ? "0" : s) + NNBSP + "%";
  }
  // Share 0..1 as percent.
  function share(n, opts) {
    var v = toNum(n);
    return v == null ? EMPTY : pct(v * 100, opts);
  }
  // Percentage points: +3 Pp.
  function pp(n, opts) {
    opts = opts || {};
    var v = toNum(n);
    if (v == null) return EMPTY;
    var abs = Math.abs(v);
    var digits = opts.digits != null ? opts.digits : Math.round(abs * 10) / 10 < 10 ? 1 : 0;
    var s = fixed(abs, digits);
    var zero = !/[1-9]/.test(s);
    var sign = zero ? "±" : v < 0 ? MINUS : "+";
    return sign + (zero ? "0" : s) + NBSP + "Pp.";
  }
  // Factor: 2,4× · 12×
  function factor(n) {
    var v = toNum(n);
    return v == null ? EMPTY : rate(v) + "×";
  }
  // Signed change for counts: +1.200 · −300 · ±0
  function signed(n, exact) {
    var v = toNum(n);
    if (v == null) return EMPTY;
    var s = exact ? num(Math.abs(v)) : short(Math.abs(v));
    if (!/[1-9]/.test(s)) return "±0";
    return (v < 0 ? MINUS : "+") + s;
  }

  // Video duration from seconds: 4:07 · 1:02:45
  function dur(sec) {
    var v = toNum(sec);
    if (!v) return EMPTY;
    v = Math.round(v);
    var h = Math.floor(v / 3600);
    var m = Math.floor((v % 3600) / 60);
    var s = v % 60;
    var pad = function (x) { return (x < 10 ? "0" : "") + x; };
    return h ? h + ":" + pad(m) + ":" + pad(s) : m + ":" + pad(s);
  }
  // Long durations in words: 3,5 Std. · 12 Min. · 45 Sek. · 4 Tage
  function hours(h) {
    var v = toNum(h);
    return v == null ? EMPTY : rate(v) + NBSP + "Std.";
  }

  // Singular/plural with a no-break space: plural(1, "Aufruf", "Aufrufe") → "1 Aufruf"
  function plural(n, one, many, formatter) {
    var v = toNum(n);
    if (v == null) return EMPTY;
    var f = formatter || num;
    return f(v) + NBSP + (v === 1 ? one : many);
  }

  // ---- dates, always in Europe/Berlin ----
  function parts(d) {
    var date = d instanceof Date ? d : new Date(d);
    if (!isFinite(date.getTime())) return null;
    // Date-only strings ("2026-10-30") are calendar dates: do not shift them.
    if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      var a = d.split("-").map(Number);
      return { y: a[0], mo: a[1], d: a[2], h: 0, mi: 0, dateOnly: true };
    }
    try {
      var f = new Intl.DateTimeFormat("en-GB", {
        timeZone: TZ, year: "numeric", month: "numeric", day: "numeric",
        hour: "numeric", minute: "numeric", hourCycle: "h23",
      }).formatToParts(date);
      var o = {};
      f.forEach(function (p) { o[p.type] = p.value; });
      return { y: +o.year, mo: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute };
    } catch (e) {
      return { y: date.getFullYear(), mo: date.getMonth() + 1, d: date.getDate(), h: date.getHours(), mi: date.getMinutes() };
    }
  }
  var pad2 = function (x) { return (x < 10 ? "0" : "") + x; };

  // 4. Okt. 2026 (tiles and running text)
  function date(d) {
    var p = parts(d);
    return p ? p.d + "." + NBSP + MONTHS_SHORT[p.mo - 1] + NBSP + p.y : EMPTY;
  }
  // 4. Oktober 2026
  function dateLong(d) {
    var p = parts(d);
    return p ? p.d + "." + NBSP + MONTHS_LONG[p.mo - 1] + " " + p.y : EMPTY;
  }
  // 04.10.2026 (tables)
  function dateNum(d) {
    var p = parts(d);
    return p ? pad2(p.d) + "." + pad2(p.mo) + "." + p.y : EMPTY;
  }
  // 4. Okt. (no year)
  function dayMonth(d) {
    var p = parts(d);
    return p ? p.d + "." + NBSP + MONTHS_SHORT[p.mo - 1] : EMPTY;
  }
  // 07.2022 (axes)
  function month(d) {
    var p = parts(d);
    return p ? pad2(p.mo) + "." + p.y : EMPTY;
  }
  // Juli 2022
  function monthLong(d) {
    var p = parts(d);
    return p ? MONTHS_LONG[p.mo - 1] + " " + p.y : EMPTY;
  }
  // Okt. 2026
  function monthShort(d) {
    var p = parts(d);
    return p ? MONTHS_SHORT[p.mo - 1] + NBSP + p.y : EMPTY;
  }
  // 14:05 Uhr
  function time(d) {
    var p = parts(d);
    return p ? pad2(p.h) + ":" + pad2(p.mi) + NBSP + "Uhr" : EMPTY;
  }
  // Clock time from decimal hours: 8.0 → 08:00 Uhr
  function clock(h, withUhr) {
    var v = toNum(h);
    if (v == null) return EMPTY;
    var m = Math.round(v * 60) % (24 * 60);
    if (m < 0) m += 24 * 60;
    var s = pad2(Math.floor(m / 60)) + ":" + pad2(m % 60);
    return withUhr === false ? s : s + NBSP + "Uhr";
  }
  // 30. Okt. 2026, 04:09 Uhr (last-known state)
  function stamp(d) {
    var p = parts(d);
    if (!p) return EMPTY;
    return p.dateOnly ? date(d) : date(d) + ", " + time(d);
  }
  // Stand: 30. Okt. 2026, 04:09 Uhr
  function stand(d) {
    var s = stamp(d);
    return s === EMPTY ? EMPTY : "Stand: " + s;
  }

  // Relative time, spelled out: vor 3 Tagen. `now` is optional (fixed in print mode).
  function ago(d, now) {
    var t = (d instanceof Date ? d : new Date(d)).getTime();
    if (!isFinite(t)) return EMPTY;
    var ref = now != null ? (now instanceof Date ? now.getTime() : new Date(now).getTime()) : Date.now();
    var unit = function (n, one, many) { return "vor " + n + NBSP + (n === 1 ? one : many); };
    var sec = Math.floor((ref - t) / 1000);
    if (sec < 45) return "gerade eben";
    var min = Math.floor(sec / 60);
    if (min < 1) return "vor 1" + NBSP + "Minute";
    if (min < 60) return unit(min, "Minute", "Minuten");
    var hr = Math.floor(min / 60);
    if (hr < 24) return unit(hr, "Stunde", "Stunden");
    var days = Math.floor(hr / 24);
    if (days < 30) return unit(days, "Tag", "Tagen");
    var months = Math.floor(days / 30);
    if (months < 12) return unit(months, "Monat", "Monaten");
    return unit(Math.floor(months / 12), "Jahr", "Jahren");
  }
  // HA writes the relative time capitalised at the start of a secondary line: "Vor 3 Minuten"
  function agoCap(d, now) {
    var s = ago(d, now);
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // Typographic quotes: quote("x") → „x“
  function quote(s) {
    return "„" + s + "“";
  }

  var Fmt = {
    NBSP: NBSP, NNBSP: NNBSP, MINUS: MINUS, EMPTY: EMPTY, MONTHS_SHORT: MONTHS_SHORT, MONTHS_LONG: MONTHS_LONG,
    num: num, short: short, dec: dec, rate: rate, pct: pct, share: share, pp: pp, factor: factor, signed: signed,
    dur: dur, hours: hours, plural: plural,
    date: date, dateLong: dateLong, dateNum: dateNum, dayMonth: dayMonth, month: month, monthLong: monthLong,
    monthShort: monthShort, time: time, clock: clock, stamp: stamp, stand: stand, ago: ago, agoCap: agoCap,
    quote: quote,
  };

  // Formatter names usable in note templates: {{fact.value|short}}
  Fmt.formatters = {
    raw: function (v) { return v == null ? EMPTY : String(v); },
    num: num, short: short, rate: rate, factor: factor,
    dec: function (v) { return dec(v, 1); },
    dec0: function (v) { return dec(v, 0); },
    dec2: function (v) { return dec(v, 2); },
    pct: function (v) { return pct(v); },
    pct0: function (v) { return pct(v, { digits: 0 }); },
    pct1: function (v) { return pct(v, { digits: 1 }); },
    pctSigned: function (v) { return pct(v, { signed: true }); },
    share: function (v) { return share(v); },
    pp: function (v) { return pp(v); },
    signed: function (v) { return signed(v); },
    dur: dur, hours: hours,
    date: date, dateLong: dateLong, dateNum: dateNum, dayMonth: dayMonth, month: month, monthLong: monthLong,
    monthShort: monthShort, time: time, clock: clock, stamp: stamp, stand: stand,
    upper: function (v) { return String(v).toUpperCase(); },
    quote: function (v) { return quote(v); },
  };

  if (typeof module !== "undefined" && module.exports) module.exports = Fmt;
  root.Fmt = Fmt;
})(typeof window !== "undefined" ? window : globalThis);
