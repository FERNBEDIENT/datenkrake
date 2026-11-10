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

  // ---------- 8. festland: the channel network as a ring ----------
  // Every channel sits on a circle, in the angular order of the stored layout, so channels the layout puts
  // side by side stay neighbours. Every pair with shared commenters is a chord. The labels of the room
  // stand outside the ring in two columns that hug the circle, so no label ever sits in the mesh.
  var NS = "http://www.w3.org/2000/svg";
  function s(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] != null) e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }

  // Label centres for one side: in the order of the wanted y, at least d apart, inside [lo, hi].
  function spread(items, d, lo, hi) {
    items.sort(function (a, b) { return a.want - b.want; });
    var prev = -Infinity;
    items.forEach(function (it) { it.y = Math.max(it.want, lo, prev + d); prev = it.y; });
    var next = Infinity;
    for (var i = items.length - 1; i >= 0; i--) { items[i].y = Math.min(items[i].y, hi, next - d); next = items[i].y; }
    return items;
  }

  function drawNetwork(host, ctx, o) {
    var C = ctx.charts;
    var z = parseFloat(getComputedStyle(host).getPropertyValue("--deck-zoom")) || 2;
    var W = host.clientWidth, H = host.clientHeight;
    var gap = 4 * z;
    var rest = C.color("rest"), room = C.color("room"), point = C.color("point"), card = C.color("card"), text = C.color("text"), muted = C.color("muted");
    var isRoom = function (ch) { return ctx.tone(ch) === "room"; };
    var inPair = function (ch) { return !!o.pair && (ch === o.pair.a || ch === o.pair.b); };

    // order on the ring: angle around the middle of the stored layout; the labelled channels are spread
    // evenly over the ring (in that order), so their labels share both sides, and the rest fill the gaps
    var all = o.nodes.slice();
    if (!all.length) return;
    var med = function (a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[a.length >> 1]; };
    var mx = med(all.map(function (d) { return d.x; })), my = med(all.map(function (d) { return d.y; }));
    var angle = {};
    all.forEach(function (d) { angle[d.ch] = Math.atan2(d.y - my, d.x - mx); });
    all.sort(function (a, b) { return angle[a.ch] - angle[b.ch]; });
    var wanted = all.filter(function (d) { return o.labels.indexOf(d.ch) >= 0; });
    var others = all.filter(function (d) { return o.labels.indexOf(d.ch) < 0; });
    var n = all.length, step = (2 * Math.PI) / n;
    var nodes = [];
    for (var k = 0, wi = 0, oi = 0; k < n; k++) {
      var take = Math.floor(((k + 1) * wanted.length) / n) > Math.floor((k * wanted.length) / n);
      nodes.push(take && wi < wanted.length ? wanted[wi++] : oi < others.length ? others[oi++] : wanted[wi++]);
    }
    var maxC = Math.max.apply(null, nodes.map(function (d) { return d.commenters || 0; }).concat([1]));

    // labels: the room and the pair; if they do not fit at full size, smaller type, then the smallest channels go unlabelled
    var fs, h, d, labelled, maxW;
    [14, 13, 12, 11].some(function (px) {
      fs = px * z; h = fs * 1.15; d = h + gap;
      labelled = wanted;
      var cap = 2 * Math.floor((H - h) / d + 1);
      if (wanted.length > cap) {
        if (px > 11) return false;
        labelled = wanted.slice().sort(function (a, b) { return (inPair(b.ch) ? 1 : 0) - (inPair(a.ch) ? 1 : 0) || b.commenters - a.commenters; }).slice(0, cap);
      }
      return true;
    });
    var widths = {};
    labelled.forEach(function (p) { widths[p.ch] = C.textWidth(ctx.title(p.ch), fs, 500); });
    maxW = Math.max.apply(null, labelled.map(function (p) { return widths[p.ch]; }).concat([0]));

    // ring size: fits the height, and leaves the widest label room on both sides
    var rMaxNode = 11 * z;
    var R = Math.max(40 * z, Math.min(H / 2 - h / 2, W / 2 - maxW - 3 * gap) - rMaxNode - gap);
    var cx = W / 2, cy = H / 2;
    var rNode = function (dd) { return (2.5 + 8.5 * Math.sqrt((dd.commenters || 0) / maxC)) * z; };
    var Rl = R + rMaxNode + gap;   // labels start outside this circle
    var lo = h / 2, hi = H - h / 2;

    // Place the labels for a given rotation of the ring; returns the cost (leader length) and the placement.
    function layout(rot) {
      var pos = {};
      nodes.forEach(function (dd, i) {
        var a = rot + i * step;
        pos[dd.ch] = { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a), r: rNode(dd), d: dd, a: a };
      });
      var sides = { left: [], right: [] };
      labelled.forEach(function (dd) {
        var p = pos[dd.ch];
        sides[p.x >= cx ? "right" : "left"].push({ p: p, want: p.y, w: widths[dd.ch] });
      });
      // a side with more labels than rows hands its labels nearest the top or bottom to the other side
      var cap = Math.floor((hi - lo) / d) + 1;
      ["left", "right"].forEach(function (k) {
        var other = k === "left" ? "right" : "left";
        while (sides[k].length > cap && sides[other].length < cap) {
          sides[k].sort(function (a, b) { return Math.abs(a.p.x - cx) - Math.abs(b.p.x - cx); });
          sides[other].push(sides[k].shift());
        }
      });
      var cost = 0, items = [];
      ["left", "right"].forEach(function (k) {
        spread(sides[k], d, lo, hi).forEach(function (it) {
          var dy = it.y - cy;
          var hx = Math.sqrt(Math.max(0, Rl * Rl - dy * dy));
          it.side = k;
          it.x = k === "right" ? cx + hx + gap : cx - hx - gap;   // text anchor (start on the right, end on the left)
          var ax = it.x + (k === "right" ? -gap / 2 : gap / 2);
          cost += Math.sqrt((ax - it.p.x) * (ax - it.p.x) + (it.y - it.p.y) * (it.y - it.p.y));
          if ((k === "right") !== (it.p.x >= cx)) cost += 4 * R;   // label on the far side of its node
          items.push(it);
        });
      });
      return { pos: pos, items: items, cost: cost };
    }
    var best = null;
    for (var t = 0; t < 72; t++) {
      var res = layout(-Math.PI / 2 + (t * step) / 6);
      if (!best || res.cost < best.cost - 0.5) best = res;
    }
    var pos = best.pos;

    var svg = s("svg", { class: "deck-svg-chart", viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": o.aria });
    var gEdges = s("g"), gLeaders = s("g"), gNodes = s("g"), gLabels = s("g");
    svg.appendChild(gEdges); svg.appendChild(gLeaders); svg.appendChild(gNodes); svg.appendChild(gLabels);

    // chords: hairlines, a closer audience is thicker and lighter; the pair of the callout on top in the point colour
    var jMax = Math.max.apply(null, o.edges.map(function (e) { return e.jaccard || 0; }).concat([0.001]));
    o.edges.slice().sort(function (a, b) { return a.jaccard - b.jaccard; }).forEach(function (e) {
      var a = pos[e.a], b = pos[e.b];
      if (!a || !b) return;
      var tt = Math.sqrt((e.jaccard || 0) / jMax);
      gEdges.appendChild(s("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: muted, "stroke-width": (0.4 + 1.8 * tt * tt) * z,
        "stroke-opacity": (0.05 + 0.45 * tt * tt).toFixed(3), "stroke-linecap": "round" }));
    });
    var pa = o.pair && pos[o.pair.a], pb = o.pair && pos[o.pair.b];
    if (pa && pb) gEdges.appendChild(s("line", { x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y, stroke: point, "stroke-width": 3 * z, "stroke-linecap": "round" }));

    // nodes: grey first, the room on top; the pair gets a ring in the point colour
    var list = Object.keys(pos).map(function (k) { return pos[k]; });
    list.sort(function (a, b) { return (isRoom(a.d.ch) ? 1 : 0) - (isRoom(b.d.ch) ? 1 : 0) || b.r - a.r; });
    list.forEach(function (p) {
      if (inPair(p.d.ch)) gNodes.appendChild(s("circle", { cx: p.x, cy: p.y, r: p.r + 3 * z, fill: "none", stroke: point, "stroke-width": 2 * z }));
      gNodes.appendChild(s("circle", { cx: p.x, cy: p.y, r: p.r, fill: isRoom(p.d.ch) ? room : rest, stroke: card, "stroke-width": 1.5 * z }));
    });

    // labels with a thin leader from the node, outward
    best.items.forEach(function (it) {
      var p = it.p, right = it.side === "right";
      var ax = it.x + (right ? -gap / 2 : gap / 2), ay = it.y;
      var dx = ax - p.x, dy = ay - p.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var ring = inPair(p.d.ch) ? 3 * z : 0;
      if (len > p.r + ring + gap) {
        gLeaders.appendChild(s("line", { x1: p.x + (dx / len) * (p.r + ring), y1: p.y + (dy / len) * (p.r + ring), x2: ax, y2: ay,
          stroke: inPair(p.d.ch) ? point : muted, "stroke-width": 1 * z, "stroke-opacity": 0.8 }));
      }
      gLabels.appendChild(s("text", { x: it.x, y: it.y, "dominant-baseline": "central", "text-anchor": right ? "start" : "end",
        fill: inPair(p.d.ch) ? point : isRoom(p.d.ch) ? text : muted, "font-size": fs, "font-weight": 500,
        "font-family": "Roboto, Noto, sans-serif" }, ctx.title(p.d.ch)));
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
