/* 01-raum: Ein Blick in den Raum (Jan). Slides raum and festland, see GLIEDERUNG.md.
 * Everything that names or counts creators in the room is computed from ctx.room at render time. */
(function () {
  "use strict";

  var TENTHS = [null, "einer", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun"];

  // Share of cross-channel commenters (at least two of the 39 channels) who commented on at least
  // one channel in the room. Needs the pattern table from prod (facts.raum.publikum_*); null until then.
  function audience(ctx) {
    var f = ctx.fact("raum");
    var pats = f.publikum_patterns, counts = f.publikum_counts;
    var order = (ctx.data.meta || {}).channel_order;
    if (f.pending != null || !pats || !counts || !pats.length || !order) return null;
    var idx = ctx.room.keys().map(function (k) { return order.indexOf(k); }).filter(function (i) { return i >= 0; });
    var cross = 0, hit = 0;
    for (var i = 0; i < pats.length; i++) {
      var p = pats[i], ones = 0;
      for (var j = 0; j < p.length; j++) if (p.charCodeAt(j) === 49) ones++;
      if (ones < 2) continue;
      cross += counts[i];
      if (idx.some(function (k) { return p.charCodeAt(k) === 49; })) hit += counts[i];
    }
    return cross ? { share: (hit / cross) * 100, cross: cross } : null;
  }

  // ---------- 7. raum: who is here, and what share of the scene that is ----------
  Deck.slide({
    id: "raum",
    title: "Raum",
    part: "raum",
    speaker: "jan",
    type: "zusammenhang",
    minutes: 1.5,
    steps: 2,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var n = ctx.room.count(), total = ctx.room.total();
      var views = ctx.room.share("views") || 0;
      var comments = ctx.room.share("comments") || 0;

      // Headline: the count first, the punchline fades in with the cards (same text, so nothing moves).
      var first, rest;
      var tenth = Math.round(views / 10);
      if (n === 0) {
        first = "Heute ist keiner der " + F.num(total) + " Kanäle hier";
        rest = "";
      } else {
        first = (n === 1 ? "Einer" : F.num(n)) + " von " + F.num(total) + " Kanälen";
        if (views / 100 > (n / total) * 1.15 && tenth >= 1 && tenth <= 9) rest = ", aber " + TENTHS[tenth] + " von zehn Aufrufen sitzen hier";
        else if (views / 100 > (n / total) * 1.15) rest = ", aber " + F.pct(views) + " der Aufrufe sitzen hier";
        else rest = (n === 1 ? " ist" : " sind") + " hier, zusammen mit " + F.pct(views) + " der Aufrufe";
      }

      // Person badges, HA style, with the channel name as the content in 28 px (show_state off): the icon
      // colour carries the state (green Zuhause); unsure creators keep „Unterwegs?“ as a small label.
      var people = ctx.room.keys().map(function (k) { return ctx.room.get(k); });
      var coll = typeof Intl !== "undefined" ? new Intl.Collator("de", { sensitivity: "base" }) : null;
      people.sort(function (a, b) { return coll ? coll.compare(a.title, b.title) : a.title < b.title ? -1 : 1; });
      var badges = people.map(function (p) {
        return K.personBadge({ name: p.title, state: p.unsure ? "unsure" : "home", size: "l", showState: !!p.unsure });
      });

      // Cards: views and comments; the audience card joins once the prod pattern table exists.
      var aud = audience(ctx);
      var v = K.view(el, { headline: first, badges: badges.length ? badges : null, layout: aud ? "4+4+4" : "6+6" });
      var restEl = K.h("span", null, rest);
      v.headline.appendChild(restEl);
      el._rest = restEl;

      var scene = "der " + F.num(total) + " Kanäle";
      var cards = [
        K.sensorCard({ name: "Aufrufe", icon: "eye", value: F.pct(views), size: "hero", tone: "room",
          secondary: "aller Aufrufe " + scene + " gehören euch" }),
        K.sensorCard({ name: "Kommentare", icon: "comment-text-multiple-outline", value: F.pct(comments), size: "hero", tone: "room",
          secondary: "aller Kommentare " + scene + " stehen unter euren Videos" }),
      ];
      if (aud) {
        cards.push(K.sensorCard({ name: "Publikum", icon: "account-group", value: F.pct(aud.share), size: "hero", tone: "room",
          secondary: "der " + F.short(aud.cross) + " kanalübergreifend Kommentierenden waren schon bei mindestens einem von euch" }));
      }
      cards.forEach(function (c) { v.add(c); });
      el._cards = cards;
    },
    // 0: who is here (badges), 1: views with the punchline, 2: comments (and the audience, once it exists)
    step: function (el, ctx, n) {
      var K = ctx.kit;
      K.reveal(el._rest, n >= 1);
      (el._cards || []).forEach(function (c, i) { K.reveal(c, n >= (i === 0 ? 1 : 2)); });
    },
  });

  // ---------- 8. festland: the channel network from the stored layout ----------
  var NS = "http://www.w3.org/2000/svg";
  function s(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] != null) e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function overlaps(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }
  function rectDist(r, c) {
    var dx = Math.max(r.x - c.x, 0, c.x - (r.x + r.w)), dy = Math.max(r.y - c.y, 0, c.y - (r.y + r.h));
    return Math.sqrt(dx * dx + dy * dy);
  }
  function hitsCircle(r, c) { return rectDist(r, c) < c.r; }
  // nearest point of a label box (top-left c, size w×h) to a node centre
  function nearest(c, w, h, p) { return { x: Math.max(c.x, Math.min(p.x, c.x + w)), y: Math.max(c.y, Math.min(p.y, c.y + h)) }; }
  function segHitsRect(x1, y1, x2, y2, r) {
    for (var i = 0; i <= 16; i++) {
      var x = x1 + ((x2 - x1) * i) / 16, y = y1 + ((y2 - y1) * i) / 16;
      if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return true;
    }
    return false;
  }
  function segHitsCircle(x1, y1, x2, y2, c) {
    var dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1;
    var t = Math.max(0, Math.min(1, ((c.x - x1) * dx + (c.y - y1) * dy) / l2));
    var px = x1 + t * dx - c.x, py = y1 + t * dy - c.y;
    return px * px + py * py < c.r * c.r;
  }

  // Label directions around a node: the eight compass points, and a second set of twelve for crowded spots.
  var DIRS = [
    [0, 180, 315, 45, 270, 90, 225, 135],
    [0, 180, 330, 30, 210, 150, 300, 60, 240, 120, 270, 90],
    [270, 90, 0, 180, 315, 45, 225, 135],
    [0, 180, 337.5, 22.5, 202.5, 157.5, 315, 45, 225, 135, 292.5, 67.5, 247.5, 112.5, 270, 90],
  ].map(function (set) { return set.map(function (d) { return (d * Math.PI) / 180; }); });

  // Places one label per wanted node. Greedy, so the result depends on the order and the directions tried:
  // the caller runs a few variants and keeps the one with the best score (no forced labels, few loose ones, short leaders).
  function placeLabels(want, list, sizeOf, W, H, gap, h, dirs) {
    var placed = [], leaders = [], out = [], score = 0;
    want.forEach(function (p) {
      var w = sizeOf(p), found = null;
      // first pass: unambiguous (nearest to its own labelled node, leader crosses no other one); second pass: free space only
      [true, false].some(function (strict) {
        return [gap, gap * 4, gap * 8, gap * 13, gap * 20, gap * 28, gap * 38].some(function (dd) {
          var R = p.r + dd;
          return dirs.some(function (a) {
            var cx = Math.cos(a), cy = Math.sin(a);
            var ext = Math.abs(cx) * w / 2 + Math.abs(cy) * h / 2;
            var c = { x: p.x + cx * (R + ext) - w / 2, y: p.y + cy * (R + ext) - h / 2 };
            var r = { x: c.x - gap / 2, y: c.y - gap / 2, w: w + gap, h: h + gap };
            if (r.x < 0 || r.y < 0 || r.x + r.w > W || r.y + r.h > H) return false;
            if (placed.some(function (q) { return overlaps(r, q); })) return false;
            if (list.some(function (q) { return hitsCircle(r, { x: q.x, y: q.y, r: q.r + gap / 2 }); })) return false;
            var lp = nearest(c, w, h, p);
            if (dd > gap && placed.some(function (q) { return segHitsRect(p.x, p.y, lp.x, lp.y, q); })) return false;
            if (leaders.some(function (l) { return segHitsRect(l[0], l[1], l[2], l[3], r); })) return false;
            if (strict) {
              var own = rectDist(r, p) - p.r;
              if (want.some(function (q) { return q !== p && rectDist(r, q) - q.r < own; })) return false;
              if (dd > gap && want.some(function (q) { return q !== p && segHitsCircle(p.x, p.y, lp.x, lp.y, q); })) return false;
            }
            found = { x: c.x, y: c.y, far: dd > gap };
            placed.push(r);
            if (found.far) {
              leaders.push([p.x, p.y, lp.x, lp.y]);
              score += Math.sqrt((lp.x - p.x) * (lp.x - p.x) + (lp.y - p.y) * (lp.y - p.y)) / 6;
            }
            if (!strict) score += 200;
            return true;
          });
        });
      });
      if (!found) {
        // last resort: right of the node, even if it touches something
        found = { x: Math.min(p.x + p.r + gap, W - w), y: p.y - h / 2, far: false };
        placed.push({ x: found.x, y: found.y, w: w, h: h });
        score += 1000;
      }
      out.push({ p: p, w: w, at: found });
    });
    return { items: out, score: score };
  }

  // Draws nodes (stored x/y), edges and labels as SVG into the graph card.
  function drawNetwork(host, ctx, o) {
    var C = ctx.charts;
    var z = parseFloat(getComputedStyle(host).getPropertyValue("--deck-zoom")) || 2;
    var W = host.clientWidth, H = host.clientHeight;
    var fs = 14 * z, gap = 4 * z, h = fs * 1.15;
    var rest = C.color("rest"), room = C.color("room"), point = C.color("point"), card = C.color("card"), text = C.color("text"), muted = C.color("muted");

    var nodes = o.nodes, maxC = Math.max.apply(null, nodes.map(function (d) { return d.commenters || 0; }).concat([1]));
    // Fit the main cloud, not a far-off outlier (the stored layout puts one tiny channel far away):
    // nodes more than four median deviations from the median are left out of the fit and drawn at the edge.
    var med = function (a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[a.length >> 1]; };
    var mx = med(nodes.map(function (d) { return d.x; })), my = med(nodes.map(function (d) { return d.y; }));
    var dx = med(nodes.map(function (d) { return Math.abs(d.x - mx); })) || 1, dy = med(nodes.map(function (d) { return Math.abs(d.y - my); })) || 1;
    var core = nodes.filter(function (d) { return Math.abs(d.x - mx) <= 4 * dx && Math.abs(d.y - my) <= 4 * dy; });
    if (core.length < 3) core = nodes;
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    core.forEach(function (d) { minX = Math.min(minX, d.x); maxX = Math.max(maxX, d.x); minY = Math.min(minY, d.y); maxY = Math.max(maxY, d.y); });
    var padX = 70 * z, padY = 18 * z;
    // The layout has no axes, so a mild stretch (at most 1,35× between x and y) is allowed to give the labels room.
    var availW = W - 2 * padX;
    var kx = availW / Math.max(1, maxX - minX), ky = (H - 2 * padY) / Math.max(1, maxY - minY);
    kx = Math.min(kx, ky * 1.35);
    ky = Math.min(ky, kx * 1.35);
    var ox = padX + (availW - (maxX - minX) * kx) / 2 - minX * kx, oy = (H - (maxY - minY) * ky) / 2 - minY * ky;
    var pos = {};
    nodes.forEach(function (d) {
      var r = (2 + 14 * Math.sqrt((d.commenters || 0) / maxC)) * z;
      var x = Math.max(r + gap, Math.min(W - r - gap, d.x * kx + ox)), y = Math.max(r + gap, Math.min(H - r - gap, d.y * ky + oy));
      pos[d.ch] = { x: x, y: y, r: r, d: d };
    });

    var svg = s("svg", { class: "deck-svg-chart", viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": o.aria });
    var gEdges = s("g"), gNodes = s("g"), gLabels = s("g");
    svg.appendChild(gEdges); svg.appendChild(gNodes); svg.appendChild(gLabels);

    // edges: hairlines, stronger overlap = more opaque; the pair of the callout on top in the point colour
    var jMax = Math.max.apply(null, o.edges.map(function (e) { return e.jaccard || 0; }).concat([0.001]));
    o.edges.slice().sort(function (a, b) { return a.jaccard - b.jaccard; }).forEach(function (e) {
      var a = pos[e.a], b = pos[e.b];
      if (!a || !b) return;
      var t = (e.jaccard || 0) / jMax;
      // edges in the light secondary grey, so the mesh survives a washed-out projector
      gEdges.appendChild(s("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: muted, "stroke-width": (0.5 + 1.5 * t) * z,
        "stroke-opacity": (0.14 + 0.5 * t).toFixed(3), "stroke-linecap": "round" }));
    });
    var pa = o.pair && pos[o.pair.a], pb = o.pair && pos[o.pair.b];
    if (pa && pb) gEdges.appendChild(s("line", { x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y, stroke: point, "stroke-width": 3 * z, "stroke-linecap": "round" }));

    // nodes: grey first, the room on top; the pair gets a ring in the point colour
    var isRoom = function (p) { return ctx.tone(p.d.ch) === "room"; };
    var inPair = function (p) { return !!o.pair && (p.d.ch === o.pair.a || p.d.ch === o.pair.b); };
    var list = Object.keys(pos).map(function (key) { return pos[key]; });
    list.sort(function (a, b) { return (isRoom(a) ? 1 : 0) - (isRoom(b) ? 1 : 0) || b.r - a.r; });
    list.forEach(function (p) {
      if (inPair(p)) gNodes.appendChild(s("circle", { cx: p.x, cy: p.y, r: p.r + 3 * z, fill: "none", stroke: point, "stroke-width": 2 * z }));
      gNodes.appendChild(s("circle", { cx: p.x, cy: p.y, r: p.r, fill: isRoom(p) ? room : rest, stroke: card, "stroke-width": 1.5 * z }));
    });

    // labels for the room and the pair: try a few orders and direction sets, keep the best
    var want = list.filter(function (p) { return o.labels.indexOf(p.d.ch) >= 0; });
    var widths = {};
    want.forEach(function (p) { widths[p.d.ch] = C.textWidth(ctx.title(p.d.ch), fs, 500); });
    var sizeOf = function (p) { return widths[p.d.ch]; };
    var orders = [
      function (a, b) { return b.r - a.r; },
      function (a, b) { return (inPair(b) ? 1 : 0) - (inPair(a) ? 1 : 0) || b.r - a.r; },
      function (a, b) { return a.y - b.y; },
      function (a, b) { return widths[b.d.ch] - widths[a.d.ch]; },
    ];
    var sequences = orders.map(function (ord) { return want.slice().sort(ord); });
    // plus a few shuffled orders from a fixed seed, so the result is the same on every render
    var seed = 7;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (var t = 0; t < 24; t++) {
      var sq = want.slice();
      for (var i = sq.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var tmp = sq[i]; sq[i] = sq[j]; sq[j] = tmp; }
      sequences.push(sq);
    }
    var best = null;
    sequences.forEach(function (sq) {
      DIRS.forEach(function (dirs) {
        if (best && best.score === 0) return;
        var res = placeLabels(sq, list, sizeOf, W, H, gap, h, dirs);
        if (!best || res.score < best.score) best = res;
      });
    });
    (best ? best.items : []).forEach(function (it) {
      var p = it.p, at = it.at;
      if (at.far) {
        // a short leader from the node edge to the nearest point of the label
        var np = nearest(at, it.w, h, p);
        var dx = np.x - p.x, dy = np.y - p.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
        gLabels.appendChild(s("line", { x1: p.x + (dx / len) * p.r, y1: p.y + (dy / len) * p.r, x2: np.x - (dx / len) * gap / 2, y2: np.y - (dy / len) * gap / 2,
          stroke: muted, "stroke-width": 1 * z }));
      }
      gLabels.appendChild(s("text", { x: at.x, y: at.y + h * 0.8, fill: isRoom(p) ? text : muted, "font-size": fs, "font-weight": 500,
        "font-family": "Roboto, Noto, sans-serif", stroke: card, "stroke-width": 3 * z, "paint-order": "stroke", "stroke-linejoin": "round" }, ctx.title(p.d.ch)));
    });
    host.appendChild(svg);
  }

  Deck.slide({
    id: "festland",
    title: "Festland",
    part: "raum",
    speaker: "jan",
    type: "schaufenster",
    minutes: 0.5,
    render: function (el, ctx) {
      var K = ctx.kit, F = ctx.fmt;
      var f = ctx.fact();
      var val = f.values || {};
      var nodes = f.nodes || [], edges = f.edges || [];
      var inRoom = {};
      ctx.room.keys().forEach(function (k) { inRoom[k] = true; });

      // The closest audience pair (highest Jaccard) among the creators in the room; the whole scene as fallback.
      var byJ = edges.slice().sort(function (a, b) { return b.jaccard - a.jaccard || b.weight - a.weight; });
      var pair = byJ.filter(function (e) { return inRoom[e.a] && inRoom[e.b]; })[0];
      var here = !!pair;
      pair = pair || byJ[0];

      var v = K.view(el, {
        headline: F.num(val.pairs_connected) + " von " + F.num(val.pairs_total) + " Kanalpaaren teilen sich Kommentierende, die Szene hängt also fast komplett zusammen",
        fill: true,
        layout: "8+4",
      });
      // mixes the room with the other channels: blue = here today, grey = the rest, orange = the closest pair
      var g = v.add(K.graphCard({
        context: "Punkt = Kanal, Größe nach Kommentierenden; Linie = mindestens eine Person hat bei beiden kommentiert; " +
          F.num(nodes.length) + " Kanäle, Stand " + ctx.value("meta.snapshot_label", F.EMPTY) + ". Blau: heute hier." }), { fill: true });

      if (pair) {
        // Jaccard = shared / everyone who commented on either; the denominator follows from the two stored values
        var either = pair.jaccard > 0 ? pair.weight / pair.jaccard : null;
        v.add(K.sensorCard({ name: here ? "Engstes Publikum im Raum" : "Engstes Publikum der Szene", icon: "account-group",
          value: F.share(pair.jaccard), size: "xl", tone: "point",
          secondary: ctx.title(pair.a) + " und " + ctx.title(pair.b) + ": " + F.num(pair.weight) +
            (either ? " von " + F.short(either) : "") + " Kommentierenden waren bei beiden" }));
      }

      drawNetwork(g.chartEl, ctx, {
        nodes: nodes, edges: edges, room: ctx.room, pair: pair,
        labels: ctx.room.keys().concat(pair ? [pair.a, pair.b] : []),
        aria: "Netz der Kanäle, verbunden durch gemeinsame Kommentierende",
      });
    },
  });
})();
