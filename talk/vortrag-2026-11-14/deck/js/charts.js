/* ECharts in the style of Home Assistant's history and statistics graphs
 * (src/components/chart/ha-chart-base.ts, _createTheme), at deck scale,
 * plus helpers for the chart forms the deck uses. Global `Charts`.
 *
 * Colour by meaning only: "room" (creator in the room), "point" (the one record),
 * "rest" (everything else). Bars start at zero, axes carry their unit, numbers are
 * German (fmt.js). See ENGINE.md for every option. */
(function (root) {
  "use strict";

  var instances = [];
  var themes = {};
  var Charts = { static: false };
  var FONT = 'Roboto, "Deck Emoji", Noto, sans-serif';

  function css(name, el) {
    return getComputedStyle(el || document.documentElement).getPropertyValue(name).trim();
  }
  function zoomOf(el) {
    var z = parseFloat(css("--deck-zoom", el));
    return isFinite(z) && z > 0 ? z : 2;
  }

  // Resolved colours: Charts.color("room") → "#009ac7"
  function color(c, el) {
    if (!c) return null;
    var map = { room: "--deck-room", point: "--deck-point", rest: "--deck-rest", text: "--primary-text-color",
      muted: "--secondary-text-color", divider: "--divider-color", card: "--card-background-color", page: "--primary-background-color" };
    if (map[c]) return css(map[c], el);
    if (c.indexOf("var(") === 0) return css(c.slice(4, -1).split(",")[0].trim(), el);
    return c;
  }
  Charts.color = color;

  // Colour of a row: explicit colour wins; else a channel key that is in the room is "room"; else "rest".
  function rowColor(row, room) {
    if (row.color) return row.color;
    if (row.key && row.key !== "fernbedient" && room && room.has && room.has(row.key)) return "room";
    return "rest";
  }
  Charts.rowColor = rowColor;
  // Blue only means something when the same chart also shows channels that are not here.
  // With roomColor "auto" (default) a chart whose keyed rows are all in the room colours them
  // grey; "always" keeps them blue. Explicit row colours are never changed.
  var NOBODY = { has: function () { return false; } };
  function autoRoom(rows, room, mode) {
    if (!room || mode === "always") return room;
    var keyed = (rows || []).filter(function (r) { return r.key && r.key !== "fernbedient"; });
    var anyAbsent = keyed.some(function (r) { return !room.has(r.key); });
    return anyAbsent ? room : NOBODY;
  }
  Charts.autoRoom = autoRoom;
  function isHi(c) { return c === "room" || c === "point"; }

  // Text width in px with the deck font (for axis gutters; ECharts' own containLabel is unreliable here).
  var measureCtx = null;
  function textWidth(s, px, weight) {
    if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
    measureCtx.font = (weight || 400) + " " + px + "px " + FONT;
    return Math.ceil(measureCtx.measureText(String(s)).width);
  }
  function maxWidth(list, px, weight) {
    return list.reduce(function (m, s) { return Math.max(m, textWidth(s, px, weight)); }, 0);
  }
  Charts.textWidth = textWidth;

  function theme(el) {
    var z = zoomOf(el);
    var name = "ha-deck-" + z;
    if (themes[name]) return name;
    var text = css("--primary-text-color"), muted = css("--secondary-text-color"), divider = css("--divider-color");
    var fs = 12 * z;
    var axis = function () {
      return {
        axisLine: { show: false, lineStyle: { color: divider, width: 1 * z } },
        axisTick: { show: false, lineStyle: { color: divider } },
        axisLabel: { show: true, color: text, fontSize: fs, margin: 6 * z },
        splitLine: { show: true, lineStyle: { color: divider, width: 1 * z } },
        nameTextStyle: { color: muted, fontSize: fs },
      };
    };
    var cat = axis();
    cat.splitLine.show = false;
    echarts.registerTheme(name, {
      color: [color("room"), color("point"), color("rest")],
      backgroundColor: "transparent",
      textStyle: { color: text, fontFamily: FONT, fontSize: fs },
      title: { textStyle: { color: text, fontSize: 14 * z, fontWeight: 500 }, subtextStyle: { color: muted } },
      line: { lineStyle: { width: 2 * z }, showSymbol: false, symbolSize: 8 * z, symbol: "circle", smooth: false },
      // ECharts draws scatter points at opacity 0.8, which shifts room blue and point orange
      scatter: { itemStyle: { opacity: 1 } },
      categoryAxis: cat, valueAxis: axis(), timeAxis: axis(), logAxis: axis(),
      legend: { textStyle: { color: text, fontSize: fs } },
      tooltip: {
        backgroundColor: css("--card-background-color"), borderColor: divider, borderWidth: 1 * z,
        textStyle: { color: text, fontSize: fs },
        axisPointer: { lineStyle: { color: css("--info-color") }, crossStyle: { color: css("--info-color") } },
      },
    });
    themes[name] = true;
    return name;
  }

  // Charts.init(el, option) → echarts instance with the HA theme (SVG renderer, crisp at any stage scale)
  function init(el, option) {
    var existing = echarts.getInstanceByDom(el);
    if (existing) existing.dispose();
    var inst = echarts.init(el, theme(el), { renderer: "svg" });
    inst.setOption(Object.assign({ animation: !Charts.static, animationDuration: 500, aria: { show: true } }, option || {}));
    instances.push(inst);
    return inst;
  }
  Charts.init = init;
  Charts.theme = theme;

  // Dispose every chart inside a container (the engine calls this when a slide leaves).
  Charts.disposeIn = function (container) {
    instances = instances.filter(function (inst) {
      if (inst.isDisposed()) return false;
      if (!container || container.contains(inst.getDom())) { inst.dispose(); return false; }
      return true;
    });
  };
  Charts.resizeIn = function (container) {
    instances.forEach(function (inst) { if (!inst.isDisposed() && container.contains(inst.getDom())) inst.resize(); });
  };

  function F() { return root.Fmt; }
  function fmtShort(v) { return F().short(v); }

  // Round ticks: steps of 1, 2, 2.5 or 5 × 10^n; max is the first tick at or above the data.
  function niceStep(max, count) {
    if (!(max > 0)) return 1;
    var raw = max / (count || 5);
    var p = Math.pow(10, Math.floor(Math.log10(raw)));
    var n = raw / p;
    var s = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return s * p;
  }
  function scale(max, count, min) {
    min = min || 0;
    var step = niceStep(max - min, count || 5);
    return { min: min, max: Math.max(step, Math.ceil((max - min) / step - 1e-9) * step + min), step: step };
  }
  function ticks(sc) {
    var out = [];
    for (var v = sc.min; v <= sc.max + 1e-9; v += sc.step) out.push(v);
    return out;
  }
  Charts.niceStep = niceStep;
  Charts.scale = scale;

  function sizes(el) {
    var z = zoomOf(el);
    return { z: z, axis: 12 * z, label: 14 * z, small: 12 * z, line: 2 * z, gap: 8 * z };
  }
  function dashed(s) { return { color: color("muted"), width: 1.5 * s.z, type: [4 * s.z, 4 * s.z] }; }

  // ---------- sorted horizontal bars with direct labels ----------
  // Charts.bars(el, { rows: [{ label, value, key?, color?, labelText? }], unit: "Wörter pro Minute", room: ctx.room,
  //   format: v => …, axisFormat: v => …, sort: "desc"|"asc"|"none", labels: "highlight"|"all"|"none",
  //   ref: { value, label }, max, ticks: 5 })
  Charts.bars = function (el, o) {
    var s = sizes(el);
    var rows = (o.rows || []).slice();
    if (o.sort !== "none") rows.sort(function (a, b) { return o.sort === "asc" ? a.value - b.value : b.value - a.value; });
    var fmt = o.format || F().num;
    var axisFmt = o.axisFormat || fmtShort;
    var labels = o.labels || "highlight";
    var text = color("text"), muted = color("muted");
    var dataMax = Math.max.apply(null, rows.map(function (r) { return r.value; }).concat([o.ref ? o.ref.value : 0, 0]));
    var sc = o.max != null ? { min: 0, max: o.max, step: o.interval || niceStep(o.max, o.ticks || 5) } : scale(dataMax, o.ticks || 5);
    var catSize = o.categoryFontSize || s.label;
    // value labels 16 HA px (32 px on stage), smaller only when the bars are too close for it
    var topPad = (o.ref ? 32 : 20) * s.z; // graph card headers have no bottom padding (as in HA)
    var plotH = (el.clientHeight || 600) - topPad - (labels === "all" ? 28 : 56) * s.z;
    var band = rows.length ? plotH / rows.length : plotH;
    var valueSize = Math.round(Math.min(16 * s.z, Math.max(catSize, band * 0.85)));
    var room = autoRoom(rows, o.room, o.roomColor);
    var hiCat = {};
    var data = rows.map(function (r) {
      var c = rowColor(r, room);
      hiCat[r.label] = isHi(c);
      var show = labels === "all" || (labels === "highlight" && isHi(c)) || r.showLabel;
      return {
        value: r.value, name: r.label,
        itemStyle: { color: color(c), borderRadius: [0, 4 * s.z, 4 * s.z, 0] },
        label: { show: !!show, position: "right", distance: 6 * s.z, color: text, fontSize: valueSize, fontWeight: isHi(c) ? 500 : 400,
          backgroundColor: color("card"), padding: [0, 2 * s.z],
          formatter: function () { return r.labelText != null ? r.labelText : fmt(r.value); } },
      };
    });
    var cats = rows.map(function (r) { return r.label; });
    var left = maxWidth(cats, catSize, 400) + 10 * s.z;
    var valueLabelW = maxWidth(rows.map(function (r) { return r.labelText != null ? r.labelText : fmt(r.value); }), valueSize, 500) + 4 * s.z;
    return init(el, {
      grid: { left: left, right: Math.max(valueLabelW + 12 * s.z, textWidth(axisFmt(sc.max), s.axis) / 2 + 4 * s.z),
        top: topPad, bottom: labels === "all" ? 28 * s.z : 56 * s.z },
      xAxis: {
        type: "value", min: 0, max: sc.max, interval: sc.step,
        name: o.unit || "", nameLocation: "middle", nameGap: (labels === "all" ? 10 : 36) * s.z,
        axisLabel: { show: labels !== "all", formatter: axisFmt },
        splitLine: { show: labels !== "all" },
      },
      yAxis: {
        type: "category", inverse: true, data: cats,
        axisLabel: { interval: 0, fontSize: catSize, color: function (v) { return hiCat[v] ? text : muted; }, margin: 10 * s.z },
      },
      tooltip: Charts.static ? undefined : { trigger: "item", formatter: function (p) { return p.name + ": " + fmt(p.value); } },
      series: [{
        type: "bar", data: data, barMaxWidth: 24 * s.z, barCategoryGap: "35%",
        markLine: o.ref ? { silent: true, symbol: "none", animation: false, lineStyle: dashed(s),
          label: { show: true, position: "start", formatter: o.ref.label || fmt(o.ref.value), color: muted, fontSize: s.small, distance: 6 * s.z },
          data: [{ xAxis: o.ref.value }] } : undefined,
      }],
    });
  };

  // Push end labels apart so they never sit on top of each other.
  function spreadEndLabels(inst, series, s) {
    var pos = [];
    series.forEach(function (sr, i) {
      if (!sr.endLabel || !sr.data || !sr.data.length) return;
      var last = sr.data[sr.data.length - 1];
      var px = inst.convertToPixel({ seriesIndex: i }, Array.isArray(last) ? last : [sr.data.length - 1, last.value != null ? last.value : last]);
      if (px) pos.push({ i: i, y: px[1] });
    });
    pos.sort(function (a, b) { return a.y - b.y; });
    var minGap = s.label * 1.25;
    for (var k = 1; k < pos.length; k++) {
      var want = pos[k - 1].y2 != null ? pos[k - 1].y2 : pos[k - 1].y;
      pos[k].y2 = Math.max(pos[k].y, want + minGap);
    }
    pos[0] && (pos[0].y2 = pos[0].y);
    var upd = series.map(function (sr, i) {
      var p = pos.find(function (q) { return q.i === i; });
      return p ? { endLabel: { offset: [0, p.y2 - p.y] } } : {};
    });
    inst.setOption({ series: upd });
  }

  // ---------- line over time ----------
  // Category data that are years or dates: such an x-axis gets no axis name, as in HA.
  function dateLike(list) {
    if (!list || !list.length) return false;
    return list.every(function (v) {
      var t = String(v);
      return /^(19|20)\d{2}$/.test(t) || /^\d{4}-\d{2}(-\d{2})?/.test(t) || /^\d{1,2}\.\d{1,2}\.(\d{4})?$/.test(t) ||
        /^\d{2}\.\d{4}$/.test(t) || /^Q\d\s?\d{2,4}$/.test(t);
    });
  }
  // Charts.line(el, { series: [{ name, data: [[x, y]…] | [y…], color, area, endLabel, endValue, endLabelText, markers, step }],
  //   x: { type: "time"|"category"|"value", data, unit, showUnit, format, years, every, partial, min, max },
  //   y: { unit, format, min: 0, max }, marks: [{ x, label }], yMarks: [{ y, label }] })
  // x.unit is shown on value axes and on category axes that are not dates; time axes and
  // year/date categories get no axis name (HA shows none) unless x.showUnit: true.
  // Category labels always include the last one (e.g. 2026) and step back evenly; x.every
  // forces the step. x.partial ("bis 30. Okt.") marks an unfinished last period: the last
  // segment is dashed and the last category label gets the text as a second line.
  Charts.line = function (el, o) {
    var s = sizes(el);
    var x = o.x || {}, y = o.y || {};
    var text = color("text"), muted = color("muted");
    var yFmt = y.format || fmtShort;
    var xType = x.type || "time";
    var xFmt = x.format || (xType === "time" ? function (v) {
      var d = new Date(v);
      return x.years ? String(d.getFullYear()) : F().month(d);
    } : null);
    var allY = [];
    (o.series || []).forEach(function (sr) { sr.data.forEach(function (d) { allY.push(Array.isArray(d) ? d[1] : d && d.value != null ? d.value : d); }); });
    var sc = y.max != null ? { min: y.min || 0, max: y.max, step: y.interval || niceStep(y.max - (y.min || 0), 5) } : scale(Math.max.apply(null, allY.concat([0])), 5, y.min || 0);
    var left = maxWidth(ticks(sc).map(yFmt), s.axis) + 8 * s.z;
    var showXName = !!x.unit && (x.showUnit === true ||
      (x.showUnit !== false && (xType === "value" || (xType === "category" && !dateLike(x.data)))));
    var partial = x.partial && xType !== "value" ? String(x.partial) : null;
    function endLabelFor(sr, cn) {
      return sr.endLabel === false ? undefined : {
        show: true, color: text, fontSize: s.label, distance: 8 * s.z, fontWeight: isHi(cn) ? 500 : 400,
        formatter: function (p) {
          if (sr.endLabelText != null) return sr.endLabelText;
          var v = Array.isArray(p.value) ? p.value[1] : p.value;
          return sr.name + (sr.endValue ? "  " + yFmt(v) : "");
        },
      };
    }
    var series = [];
    (o.series || []).forEach(function (sr, i) {
      var cn = sr.color || (i === 0 ? "point" : "rest");
      var c = color(cn);
      var base = {
        type: "line", name: sr.name, step: sr.step || false, symbol: "circle", showSymbol: !!sr.markers,
        symbolSize: 8 * s.z, z: cn === "rest" ? 2 : 3,
        lineStyle: { color: c, width: sr.width ? sr.width * s.z : s.line, cap: "round", join: "round" },
        itemStyle: { color: c, borderColor: color("card"), borderWidth: 2 * s.z, opacity: 1 },
        areaStyle: sr.area ? { color: c, opacity: 0.12 } : undefined,
        emphasis: { disabled: true },
      };
      var n = sr.data.length;
      if (partial && n >= 2) {
        var pairs = Array.isArray(sr.data[0]);
        // the tail holds only the last two points (as [index, value] on a category axis): leading
        // gaps would leave ECharts without a start for the end label (NaN position on first draw)
        var yv = function (d) { return d && d.value != null ? d.value : d; };
        var tail = pairs ? sr.data.slice(-2) : [[n - 2, yv(sr.data[n - 2])], [n - 1, yv(sr.data[n - 1])]];
        series.push(Object.assign({}, base, { data: sr.data.slice(0, -1), endLabel: undefined }));
        series.push(Object.assign({}, base, { data: tail, endLabel: endLabelFor(sr, cn),
          lineStyle: Object.assign({}, base.lineStyle, { type: [6 * s.z, 5 * s.z] }) }));
      } else {
        series.push(Object.assign({}, base, { data: sr.data, endLabel: endLabelFor(sr, cn) }));
      }
    });
    var endW = maxWidth((o.series || []).map(function (sr) { return sr.endLabelText || (sr.name + (sr.endValue ? "  0.000" : "")); }), s.label, 500);
    var right = o.rightPad != null ? o.rightPad * s.z : endW + 16 * s.z;
    var markData = (o.marks || []).map(function (m) { return { xAxis: m.x, label: { formatter: m.label || "" } }; })
      .concat((o.yMarks || []).map(function (m) { return { yAxis: m.y, label: { formatter: m.label || "", position: "insideEndTop" } }; }));
    if (markData.length && series[0]) {
      // mark labels sit above the y unit, which stays right next to the axis (as in HA)
      series[0].markLine = { silent: true, symbol: "none", animation: false, lineStyle: dashed(s),
        label: { color: muted, fontSize: s.small, position: "end", distance: 30 * s.z }, data: markData };
    }
    // category labels: always the last one, then every k-th going back
    var catInterval = "auto";
    if (xType === "category" && x.data && x.data.length) {
      var nCat = x.data.length;
      if (x.every || (!x.format && x.interval == null)) {
        var labW = maxWidth(x.data.map(function (v) { return String(v); }), s.axis) + 16 * s.z;
        var plotW = Math.max(100, (el.clientWidth || 800) - left - right);
        var every = x.every || Math.max(1, Math.ceil((nCat * labW) / plotW));
        catInterval = function (k) { return (nCat - 1 - k) % every === 0; };
      }
    }
    var labelFmt = function (v, k) {
      var t = xFmt ? xFmt(v, k) : String(v);
      if (partial && xType === "category" && k === x.data.length - 1) return t + "\n{p|" + partial + "}";
      return t;
    };
    var bottom = (showXName ? 60 : 30) * s.z + (partial && xType === "category" ? s.small * 1.4 : 0);
    var inst = init(el, {
      grid: { left: left, right: right, top: (markData.length ? 72 : 40) * s.z, bottom: bottom },
      xAxis: {
        type: xType, data: x.data, min: x.min, max: x.max, interval: x.interval, minInterval: x.minInterval,
        boundaryGap: xType === "category" ? false : undefined,
        name: showXName ? x.unit : "", nameLocation: "middle", nameGap: (36 * s.z) + (partial && xType === "category" ? s.small * 1.4 : 0),
        axisLabel: {
          formatter: xFmt || partial ? labelFmt : undefined, hideOverlap: catInterval === "auto", interval: catInterval,
          alignMinLabel: xType === "value" ? undefined : "left",
          showMinLabel: xType === "value" && sc.min === 0 && (x.min == null || x.min === 0) ? false : undefined,
          rich: { p: { fontSize: s.small, color: muted, lineHeight: s.small * 1.4 } },
        },
        splitLine: { show: xType !== "category" },
      },
      yAxis: {
        type: "value", min: sc.min, max: sc.max, interval: sc.step,
        name: y.unit || "", nameGap: 14 * s.z, nameTextStyle: { align: "left", padding: [0, 0, 0, -left] },
        axisLabel: { formatter: yFmt },
      },
      tooltip: Charts.static ? undefined : { trigger: "axis" },
      series: series,
    });
    spreadEndLabels(inst, series, s);
    return inst;
  };

  // ---------- slope chart (two points in time) ----------
  // Charts.slope(el, { left: "2024", right: "2026", rows: [{ label, a, b, key?, color? }], unit, format, room, max })
  Charts.slope = function (el, o) {
    var s = sizes(el);
    var fmt = o.format || F().num;
    var text = color("text"), muted = color("muted");
    var rows = o.rows || [];
    var room = autoRoom(rows, o.room, o.roomColor);
    var maxV = o.max || scale(Math.max.apply(null, rows.map(function (r) { return Math.max(r.a, r.b); }).concat([0])), 4).max;
    var leftTexts = rows.map(function (r) { return r.label + "  " + fmt(r.a); });
    var rightTexts = rows.map(function (r) { return fmt(r.b) + (r.endText ? "  " + r.endText : ""); });
    var series = rows.map(function (r, i) {
      var cn = rowColor(r, room);
      var c = color(cn);
      var lab = function (pos, txt) {
        return { show: true, position: pos, distance: 12 * s.z, fontSize: s.label, color: isHi(cn) ? text : muted, fontWeight: isHi(cn) ? 500 : 400, formatter: txt };
      };
      return {
        type: "line", name: r.label, showSymbol: true, symbol: "circle", symbolSize: 10 * s.z, z: isHi(cn) ? 3 : 2,
        lineStyle: { color: c, width: s.line }, itemStyle: { color: c, borderColor: color("card"), borderWidth: 2 * s.z },
        data: [{ value: r.a, label: lab("left", leftTexts[i]) }, { value: r.b, label: lab("right", rightTexts[i]) }],
        labelLayout: { moveOverlap: "shiftY" },
        emphasis: { disabled: true },
      };
    });
    return init(el, {
      grid: { left: maxWidth(leftTexts, s.label, 500) + 16 * s.z, right: maxWidth(rightTexts, s.label, 500) + 16 * s.z, top: 52 * s.z, bottom: 16 * s.z },
      xAxis: { type: "category", data: [o.left, o.right], position: "top", boundaryGap: false,
        axisLabel: { interval: 0, fontSize: s.label, color: text, fontWeight: 500, margin: 16 * s.z }, splitLine: { show: true } },
      yAxis: { type: "value", min: 0, max: maxV, show: false, name: o.unit || "" },
      series: series,
    });
  };

  // ---------- dot plot / dumbbell ----------
  // Charts.dots(el, { rows: [{ label, value, key?, color? } | { label, values: [{ value, color, label }] }],
  //   unit, format, axisFormat, room, ref: { value, label }, connect: true, labels: "highlight"|"all"|"none", min, max })
  Charts.dots = function (el, o) {
    var s = sizes(el);
    var fmt = o.format || F().num;
    var text = color("text"), muted = color("muted");
    var rows = o.rows || [];
    var room = autoRoom(rows, o.room, o.roomColor);
    var cats = rows.map(function (r) { return r.label; });
    var pts = [], lines = [], all = [], hiCat = {}, labelTexts = [];
    rows.forEach(function (r) {
      var vals = r.values || [{ value: r.value }];
      var rc = rowColor(r, room);
      hiCat[r.label] = isHi(rc) || vals.some(function (v) { return v.color && isHi(v.color); });
      var top = Math.max.apply(null, vals.map(function (v) { return v.value; }));
      vals.forEach(function (v) {
        all.push(v.value);
        var cn = v.color || rc;
        var show = v.label != null || o.labels === "all" || (o.labels !== "none" && isHi(cn) && v.value === top);
        var txt = v.label != null ? v.label : fmt(v.value);
        if (show) labelTexts.push(txt);
        pts.push({ value: [v.value, r.label], itemStyle: { color: color(cn), opacity: 1 },
          label: { show: show, formatter: txt, position: v.labelPos || "right", color: text, fontSize: s.label, distance: 12 * s.z,
            backgroundColor: color("card"), padding: [0, 2 * s.z] } });
      });
      if (vals.length > 1 && o.connect !== false) {
        var lo = Math.min.apply(null, vals.map(function (v) { return v.value; }));
        lines.push([{ coord: [lo, r.label] }, { coord: [top, r.label] }]);
      }
    });
    var axisFmt = o.axisFormat || fmtShort;
    var sc = o.max != null ? { min: o.min || 0, max: o.max, step: o.interval || niceStep(o.max - (o.min || 0), 4) } : scale(Math.max.apply(null, all.concat([o.ref ? o.ref.value : 0, 0])), 4, o.min || 0);
    return init(el, {
      grid: { left: maxWidth(cats, s.label) + 12 * s.z, right: Math.max(maxWidth(labelTexts, s.label) + 20 * s.z, textWidth(axisFmt(sc.max), s.axis) / 2 + 4 * s.z),
        top: o.ref ? 32 * s.z : 20 * s.z, bottom: 56 * s.z },
      xAxis: { type: "value", min: sc.min, max: sc.max, interval: sc.step, name: o.unit || "", nameLocation: "middle", nameGap: 36 * s.z,
        axisLabel: { formatter: axisFmt } },
      yAxis: { type: "category", inverse: true, data: cats, splitLine: { show: true },
        axisLabel: { interval: 0, fontSize: s.label, color: function (v) { return hiCat[v] ? text : muted; }, margin: 12 * s.z } },
      series: [{
        type: "scatter", data: pts, symbolSize: 12 * s.z, z: 3,
        itemStyle: { borderColor: color("card"), borderWidth: 2 * s.z, opacity: 1 },
        markLine: o.ref ? { silent: true, symbol: "none", animation: false, lineStyle: dashed(s),
          label: { color: muted, fontSize: s.small, position: "start", distance: 6 * s.z },
          data: [{ xAxis: o.ref.value, label: { formatter: o.ref.label || fmt(o.ref.value) } }] } : undefined,
      }, {
        type: "lines", coordinateSystem: "cartesian2d", data: lines, z: 2, silent: true,
        lineStyle: { color: color("rest"), width: 3 * s.z, opacity: 0.7 },
      }],
    });
  };

  // ---------- histogram ----------
  // Charts.histogram(el, { bins: [{ x0, x1, count, color? }] | values: [...], binWidth, min, max,
  //   unit: "Minuten", yUnit: "Videos", binLabel: b => "…", labelEvery: 2, marks: [{ x, label }], highlight: b => "point"|null })
  Charts.histogram = function (el, o) {
    var s = sizes(el);
    var bins = o.bins;
    if (!bins && o.values) {
      var w = o.binWidth || 1;
      var lo = o.min != null ? o.min : Math.floor(Math.min.apply(null, o.values) / w) * w;
      var hiV = o.max != null ? o.max : Math.max.apply(null, o.values);
      bins = [];
      for (var b0 = lo; b0 <= hiV; b0 += w) bins.push({ x0: b0, x1: b0 + w, count: 0 });
      o.values.forEach(function (v) {
        var i = Math.floor((v - lo) / w);
        if (i >= 0 && i < bins.length) bins[i].count++;
      });
    }
    var labelOf = o.binLabel || function (b) { return F().num(b.x0); };
    var cats = bins.map(labelOf);
    var data = bins.map(function (b) {
      var c = b.color || (o.highlight && o.highlight(b)) || "rest";
      return { value: b.count, itemStyle: { color: color(c), borderRadius: [2 * s.z, 2 * s.z, 0, 0] } };
    });
    var sc = scale(Math.max.apply(null, bins.map(function (b) { return b.count; }).concat([0])), 4);
    var marks = (o.marks || []).map(function (m) {
      var idx = typeof m.x === "number" ? bins.findIndex(function (b) { return m.x >= b.x0 && m.x < b.x1; }) : cats.indexOf(m.x);
      return { xAxis: idx, label: { formatter: m.label || "" } };
    });
    return init(el, {
      grid: { left: maxWidth(ticks(sc).map(fmtShort), s.axis) + 8 * s.z, right: 16 * s.z, top: (marks.length ? 72 : 40) * s.z, bottom: (o.unit ? 60 : 30) * s.z },
      xAxis: { type: "category", data: cats, name: o.unit || "", nameLocation: "middle", nameGap: 36 * s.z,
        axisLabel: { interval: o.labelEvery != null ? o.labelEvery - 1 : "auto", hideOverlap: true } },
      yAxis: { type: "value", min: 0, max: sc.max, interval: sc.step, name: o.yUnit || "", nameGap: 14 * s.z,
        nameTextStyle: { align: "left", padding: [0, 0, 0, -(maxWidth(ticks(sc).map(fmtShort), s.axis) + 8 * s.z)] }, axisLabel: { formatter: fmtShort } },
      series: [{ type: "bar", data: data, barCategoryGap: o.gap || "8%",
        markLine: marks.length ? { silent: true, symbol: "none", animation: false, lineStyle: dashed(s),
          label: { color: color("muted"), fontSize: s.small, position: "end", distance: 30 * s.z }, data: marks } : undefined }],
    });
  };

  // ---------- 24-hour clock strip ----------
  // Charts.clock(el, { rows: [{ label, key?, color?, points: [8.5, 14.25, …], mark: 13.2, markLabel }], room,
  //   unit: "Uhrzeit", from: 0, to: 24, every: 3 })
  // Each upload is a thin tick, the mark a dot; the mark's time stands in a column on the right.
  Charts.clock = function (el, o) {
    var s = sizes(el);
    var text = color("text"), muted = color("muted");
    var rows = o.rows || [];
    var room = autoRoom(rows, o.room, o.roomColor);
    var cats = rows.map(function (r) { return r.label; });
    var right = rows.map(function (r) { return r.markLabel != null ? r.markLabel : r.mark != null ? F().clock(r.mark, false) : ""; });
    var tickPts = [], marks = [], hiCat = {};
    rows.forEach(function (r) {
      var cn = rowColor(r, room);
      hiCat[r.label] = isHi(cn);
      var c = color(cn);
      (r.points || []).forEach(function (p) { tickPts.push({ value: [p, r.label], itemStyle: { color: c, opacity: o.tickOpacity || 0.45 } }); });
      if (r.mark != null) marks.push({ value: [r.mark, r.label], itemStyle: { color: c } });
    });
    var from = o.from != null ? o.from : 0, to = o.to != null ? o.to : 24;
    var hiRight = {};
    rows.forEach(function (r, i) { hiRight[right[i]] = hiRight[right[i]] || hiCat[r.label]; });
    return init(el, {
      grid: { left: maxWidth(cats, s.label) + 12 * s.z, right: maxWidth(right, s.label, 500) + 20 * s.z, top: 20 * s.z, bottom: 56 * s.z },
      xAxis: { type: "value", min: from, max: to, interval: o.every || 3, name: o.unit || "Uhrzeit", nameLocation: "middle", nameGap: 36 * s.z,
        axisLabel: { formatter: function (v) { return (v < 10 ? "0" : "") + v; } } },
      yAxis: [
        { type: "category", inverse: true, data: cats, splitLine: { show: false },
          axisLabel: { interval: 0, fontSize: s.label, color: function (v) { return hiCat[v] ? text : muted; }, margin: 12 * s.z } },
        { type: "category", inverse: true, data: right, position: "right", splitLine: { show: false },
          axisLabel: { interval: 0, fontSize: s.label, fontWeight: 500, color: function (v) { return hiRight[v] ? text : muted; }, margin: 14 * s.z } },
      ],
      series: [
        { type: "scatter", data: tickPts, symbol: "rect", symbolSize: [1.5 * s.z, 20 * s.z], z: 2, silent: true },
        { type: "scatter", data: marks, symbol: "circle", symbolSize: 14 * s.z, z: 3, itemStyle: { borderColor: color("card"), borderWidth: 2 * s.z, opacity: 1 } },
      ],
    });
  };

  // ---------- small multiples ----------
  // Charts.smallMultiples(el, { panels: [{ title, key?, color?, data: [y…] | [[x, y]…] }], columns: 4, type: "line"|"bar",
  //   x: { type: "category", data: ["Q1 2025", …], format }, y: { unit, format, max }, room })
  // Same y scale everywhere; x labels only at the first and last point of each panel.
  Charts.smallMultiples = function (el, o) {
    var s = sizes(el);
    var panels = o.panels || [];
    var room = autoRoom(panels, o.room, o.roomColor);
    var cols = o.columns || Math.min(4, panels.length);
    var rowsN = Math.ceil(panels.length / cols);
    var x = o.x || {}, y = o.y || {};
    var yFmt = y.format || fmtShort;
    var allY = [];
    panels.forEach(function (p) { p.data.forEach(function (d) { allY.push(Array.isArray(d) ? d[1] : d); }); });
    var sc = y.max != null ? { min: 0, max: y.max, step: y.max / 2 } : scale(Math.max.apply(null, allY.concat([0])), 2);
    var W = el.clientWidth || 800, H = el.clientHeight || 500;
    var yLab = maxWidth(ticks(sc).map(yFmt), s.small) + 6 * s.z;
    var titleH = s.label * 1.6, xLabH = s.small * 1.8, gapX = 16 * s.z, gapY = 14 * s.z, topPad = y.unit ? s.small * 1.6 : 0;
    var cellW = (W - yLab - gapX * (cols - 1)) / cols;
    var cellH = (H - topPad - gapY * (rowsN - 1)) / rowsN;
    var grids = [], xAxes = [], yAxes = [], series = [], titles = [];
    panels.forEach(function (p, i) {
      var c = i % cols, r = Math.floor(i / cols);
      var left = yLab + c * (cellW + gapX), top = topPad + r * (cellH + gapY);
      var cn = rowColor(p, room);
      var n = p.data.length;
      grids.push({ left: left, width: cellW, top: top + titleH, height: cellH - titleH - xLabH });
      titles.push({ text: p.title, left: left, top: top, textStyle: { fontSize: s.label, fontWeight: 500, color: isHi(cn) ? color("text") : color("muted") } });
      xAxes.push({ type: x.type || "category", data: x.data, gridIndex: i, boundaryGap: o.type === "bar", splitLine: { show: false },
        axisLabel: { fontSize: s.small, formatter: x.format, interval: function (idx) { return idx === 0 || idx === n - 1; }, alignMinLabel: "left", alignMaxLabel: "right" } });
      yAxes.push({ type: "value", gridIndex: i, min: 0, max: sc.max, interval: sc.step,
        axisLabel: { formatter: yFmt, fontSize: s.small, show: c === 0 },
        name: c === 0 && r === 0 && y.unit ? y.unit : "", nameGap: titleH + 4 * s.z, nameTextStyle: { align: "left", padding: [0, 0, 0, -yLab] } });
      var col = color(cn);
      series.push(o.type === "bar"
        ? { type: "bar", xAxisIndex: i, yAxisIndex: i, data: p.data, itemStyle: { color: col, borderRadius: [2 * s.z, 2 * s.z, 0, 0] }, barCategoryGap: "20%" }
        : { type: "line", xAxisIndex: i, yAxisIndex: i, data: p.data, showSymbol: false, lineStyle: { color: col, width: s.line },
          areaStyle: { color: col, opacity: 0.12 }, emphasis: { disabled: true } });
    });
    return init(el, { title: titles, grid: grids, xAxis: xAxes, yAxis: yAxes, series: series });
  };

  // ---------- waffle (DOM) ----------
  // Charts.waffle(el, { cells: [{ color, title }] } | { total: 39, parts: [{ count, color }] }, columns: 13)
  // → container; container.cells is the list of cell elements (for reveals)
  Charts.waffle = function (el, o) {
    var cells = o.cells;
    if (!cells) {
      cells = [];
      (o.parts || []).forEach(function (p) { for (var i = 0; i < p.count; i++) cells.push({ color: p.color, title: p.title }); });
      while (o.total && cells.length < o.total) cells.push({ color: "rest" });
    }
    var box = document.createElement("div");
    box.className = "deck-waffle";
    box.style.gridTemplateColumns = "repeat(" + (o.columns || 10) + ", minmax(0, 1fr))";
    if (o.size) box.style.width = o.size;
    box.cells = cells.map(function (c) {
      var d = document.createElement("div");
      d.className = "cell";
      d.style.background = root.Kit ? root.Kit.color(c.color || "rest") : c.color;
      if (c.title) d.title = c.title;
      box.appendChild(d);
      return d;
    });
    el.appendChild(box);
    return box;
  };

  root.Charts = Charts;
})(window);
