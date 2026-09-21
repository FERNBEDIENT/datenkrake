/* Datenkrake-Diagramme: search over the chart model (model.js), shared by the panel and the API.
 *
 * - Words that name a channel, a channel group, a level or a source become chips (filters)
 *   instead of free text; the vocabulary is plugin/data/synonyms.json.
 * - Every other word must match somewhere: headline, metric label, claim, channel, video
 *   title, page, facet labels, caveat and identifiers (lower weight). Synonym groups widen a
 *   word ("auch gesucht"); a word of 5+ letters that occurs nowhere accepts one typo.
 * - Results are sorted by text relevance plus the Aussagekraft score, or by Aussagekraft
 *   alone when there is no text. families() folds them into one card per chart idea.
 *
 * Built once at load. Per chart the searchable fields are one string, highest weight first, so
 * the first occurrence of a word is also its best field. While a word is typed further, only
 * the charts that matched the shorter word are searched again. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./model.js"));
  else root.DKSearch = factory(root.DKModel);
})(typeof self !== "undefined" ? self : this, function (Model) {
  "use strict";

  var FILTERS = ["source", "level", "topic", "metric", "form", "channel", "group", "kind", "caveat", "minn"];
  var DEFAULTS = { source: "", level: "*", topic: "", metric: "", form: "", channel: "", group: "", kind: "", caveat: "", minn: "" };
  var MIN_N = [0, 20, 100, 1000, 10000, 100000];
  var FIELD_NAMES = ["headline", "metric", "claim", "channel", "video", "page", "facet", "caveat", "ident"];
  var FIELD_WEIGHT = [3, 3, 2, 2, 2, 1.5, 1, 0.5, 0.5];      // non-increasing: see the header
  var ALT_FACTOR = { exact: 1, syn: 0.8, typo: 0.7 };
  var CHIP_BOOST = 100;
  var TEXT_VS_SCORE = 0.25;
  var EDGE_PUNCT = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}']+$/gu;
  var NL = /\n/g;

  // ------------------------------------------------------------------ build

  function fieldsOf(M, c) {
    var F = M.index.facets;
    return [
      c.headline,
      c.metric ? c.metric[1] : "",
      c.claim,
      c.channel ? c.channel[0] + "  " + c.channel[1] : "",
      c.videoTitle,
      c.page,
      [M.topicLabel[c.topic], F.forms[c.form], (F.kinds || {})[c.kind], M.sourceLabel[c.source],
       c.createdBy ? "von " + c.createdBy : ""].join("  "),
      c.caveat,
      [c.name, c.metric ? c.metric[0] : "", c.table, c.video].join("  ")
    ].map(function (s) { return Model.norm(s).replace(NL, " "); });
  }

  function build(M, vocab) {
    vocab = vocab || {};
    var S = { M: M, joined: [], offsets: [], vals: [], wordSet: {}, wordList: [], vocabText: "|",
              vocab: vocab, syn: {}, groups: [], chan: {}, alias: {}, phrases: {}, cache: null };
    (vocab.synonyms || []).forEach(function (group, gi) {
      var words = group.map(function (w) { return Model.norm(w); }).filter(Boolean);
      S.groups.push(words);
      words.forEach(function (w) { (S.syn[w] = S.syn[w] || []).push(gi); });
    });
    S.synKeys = Object.keys(S.syn);
    (M.index.channels || []).forEach(function (ch) {
      [ch[0], ch[1]].forEach(function (s) {
        var k = Model.compact(s);
        if (k.length >= 3 && !S.chan[k]) S.chan[k] = ch[0];
      });
    });
    Object.keys(vocab.channels || {}).forEach(function (a) { S.alias[Model.compact(a)] = vocab.channels[a]; });
    [["group", vocab.groups], ["level", vocab.levels], ["source", vocab.sources]].forEach(function (p) {
      Object.keys(p[1] || {}).forEach(function (phrase) {
        S.phrases[Model.fold(phrase).replace(/\s+/g, " ").trim()] = { type: p[0], value: p[1][phrase] };
      });
    });
    addCharts(S, M.charts);
    return S;
  }

  /* Prepare charts that are not prepared yet (all at build, custom charts later). */
  function addCharts(S, charts) {
    var fresh = [];
    charts.forEach(function (c) {
      if (S.joined[c.ix] !== undefined) return;
      var f = fieldsOf(S.M, c), off = [], pos = 0;
      for (var k = 0; k < f.length; k++) { off.push(pos); pos += f[k].length + 1; }
      S.joined[c.ix] = f.join("\n");
      S.offsets[c.ix] = off;
      S.vals[c.ix] = [[c.source], [c.level], [c.topic], [c.metric ? c.metric[0] : ""], [c.form],
                      [c.channel ? c.channel[0] : ""], c.groups, [c.kind], [c.caveat ? "mit" : "ohne"]];
      for (var i = 0; i < 8; i++) {
        var ws = f[i].split(/[^a-z0-9]+/);
        for (var j = 0; j < ws.length; j++) {
          var w = ws[j];
          if (w.length >= 4 && !S.wordSet[w] && !/^\d+$/.test(w)) { S.wordSet[w] = true; S.wordList.push(w); fresh.push(w); }
        }
      }
    });
    if (fresh.length) S.vocabText += fresh.join("|") + "|";
    S.cache = null;
  }

  // ------------------------------------------------------------------ parse

  function chipLabel(S, chip) {
    var M = S.M;
    if (chip.type === "channel") {
      var ch = M.channelByHandle[chip.value];
      return "Kanal: " + (ch && ch[1] && ch[1] !== ch[0] ? ch[0] + " (" + ch[1] + ")" : chip.value);
    }
    if (chip.type === "group") return M.groupLabel[chip.value] || chip.value;
    if (chip.type === "level") return "Ebene: " + (M.index.levels[chip.value] || chip.value);
    if (chip.type === "source") return "Quelle: " + (M.sourceLabel[chip.value] || Model.SOURCE_LABEL[chip.value] || chip.value);
    return chip.value;
  }

  /* One edit (insert, delete, substitute, swap of neighbours) between a and b. */
  function withinOne(a, b) {
    if (a === b) return true;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    var i = 0;
    while (i < la && i < lb && a[i] === b[i]) i++;
    if (la === lb) {
      if (a.slice(i + 1) === b.slice(i + 1)) return true;
      return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
    }
    return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }

  function synonymsOf(S, t) {
    var gis = S.syn[t];
    if (!gis) {
      for (var i = 0; i < S.synKeys.length; i++) {
        var w = S.synKeys[i];
        // an inflected form of a group word: "werbeblocks", "abonnenten" ...
        if (w.length >= 5 && t.length > w.length && t.length - w.length <= 2 && t.indexOf(w) === 0) { gis = S.syn[w]; break; }
      }
    }
    var out = [];
    (gis || []).forEach(function (gi) {
      S.groups[gi].forEach(function (w) { if (w !== t && out.indexOf(w) < 0) out.push(w); });
    });
    return out;
  }

  function typosOf(S, t) {
    if (t.length < 5 || S.vocabText.indexOf(t) >= 0) return [];
    var out = [];
    for (var i = 0; i < S.wordList.length && out.length < 6; i++) {
      var w = S.wordList[i];
      if (Math.abs(w.length - t.length) <= 1 && withinOne(t, w)) out.push(w);
    }
    return out;
  }

  /* Alternatives that contain a shorter alternative of the same or higher factor match a
   * subset of its charts, so they are dropped. */
  function prune(alts) {
    return alts.filter(function (a) {
      return !alts.some(function (b) {
        return b !== a && b.s.length < a.s.length && a.s.indexOf(b.s) >= 0 && ALT_FACTOR[b.kind] >= ALT_FACTOR[a.kind];
      });
    });
  }

  /* Query text -> chips and text tokens with their alternatives. `suppressed` holds
   * "type:value" of chips the user removed: those words stay text. */
  function parse(S, raw, suppressed) {
    suppressed = suppressed || {};
    var toks = Model.fold(raw).split(/\s+/).map(function (t) { return t.replace(EDGE_PUNCT, ""); }).filter(Boolean);
    var used = toks.map(function () { return false; });
    var chips = [], seen = {};
    for (var n = 3; n >= 1; n--) {
      for (var i = 0; i + n <= toks.length; i++) {
        var free = true;
        for (var k = i; k < i + n; k++) if (used[k]) free = false;
        if (!free) continue;
        var phrase = toks.slice(i, i + n).join(" ");
        var hit = S.phrases[phrase] || null;
        if (!hit) {
          var key = Model.compact(phrase);
          if (key.length >= 2 && S.alias[key]) hit = { type: "channel", value: S.alias[key] };
          else if (key.length >= 3 && S.chan[key]) hit = { type: "channel", value: S.chan[key] };
        }
        if (!hit) continue;
        var id = hit.type + ":" + hit.value;
        if (suppressed[id]) continue;
        for (var u = i; u < i + n; u++) used[u] = true;
        if (seen[id]) continue;
        seen[id] = true;
        chips.push({ type: hit.type, value: hit.value, text: phrase, id: id, label: chipLabel(S, hit) });
      }
    }
    var tokens = [], also = [], typos = [];
    toks.forEach(function (t, i) {
      if (used[i]) return;
      var s = Model.norm(t);
      if (s.length < 2) return;
      var alts = [{ s: s, kind: "exact" }];
      synonymsOf(S, s).forEach(function (w) { alts.push({ s: w, kind: "syn" }); if (also.indexOf(w) < 0) also.push(w); });
      typosOf(S, s).forEach(function (w) { alts.push({ s: w, kind: "typo" }); if (typos.indexOf(w) < 0) typos.push(w); });
      tokens.push({ raw: t, s: s, alts: prune(alts) });
    });
    return { chips: chips, tokens: tokens, also: also, typos: typos };
  }

  // ---------------------------------------------------------------- filters

  function valuesOf(c, key) {
    switch (key) {
      case "source": return [c.source];
      case "level": return [c.level];
      case "topic": return [c.topic];
      case "metric": return [c.metric ? c.metric[0] : ""];
      case "form": return [c.form];
      case "channel": return [c.channel ? c.channel[0] : ""];
      case "group": return c.groups;
      case "kind": return [c.kind];
      case "caveat": return [c.caveat ? "mit" : "ohne"];
      default: return [];
    }
  }

  function passes(c, key, want) {
    if (key === "level") {
      if (want === "all") return true;
      if (want === "*" || want === "" || want === undefined) return c.level !== "a";
      return c.level === want;
    }
    if (want === "" || want === undefined) return true;
    if (key === "minn") return c.n >= Number(want);
    return valuesOf(c, key).indexOf(want) >= 0;
  }

  // ------------------------------------------------------------------ match

  function fieldAt(off, p) {
    for (var k = off.length - 1; k > 0; k--) if (off[k] <= p) return k;
    return 0;
  }

  /* Text score of one chart, or 0 when a token has no match. */
  function textScore(j, off, tokens) {
    var total = 0;
    for (var t = 0; t < tokens.length; t++) {
      var alts = tokens[t].alts, best = 0;
      for (var a = 0; a < alts.length; a++) {
        var p = j.indexOf(alts[a].s);
        if (p < 0) continue;
        var w = FIELD_WEIGHT[fieldAt(off, p)] * ALT_FACTOR[alts[a].kind];
        if (w > best) best = w;
      }
      if (!best) return 0;
      total += best;
    }
    return total;
  }

  function refines(prev, tokens) {
    if (!prev || tokens.length < prev.length) return false;
    for (var i = 0; i < prev.length; i++) {
      var old = prev[i].alts;
      var ok = tokens[i].alts.every(function (a) {
        return old.some(function (o) { return a.s.indexOf(o.s) >= 0; });
      });
      if (!ok) return false;
    }
    return true;
  }

  /* The search: filters (with chip overrides), text, facet counts, sorting.
   * opts: sort ("relevance" | "headline" | "n" | "views" | "channel"), suppressed. */
  function run(S, raw, filters, opts) {
    opts = opts || {};
    var t0 = Date.now();
    var M = S.M, charts = M.charts;
    var parsed = parse(S, raw, opts.suppressed);
    var f = {};
    FILTERS.forEach(function (k) { f[k] = filters && filters[k] !== undefined && filters[k] !== null ? String(filters[k]) : DEFAULTS[k]; });
    var chans = {}, groupChips = [], hasPlace = false;
    parsed.chips.forEach(function (ch) {
      if (ch.type === "level") f.level = ch.value;
      if (ch.type === "source") f.source = ch.value;
      if (ch.type === "channel") { chans[ch.value] = true; hasPlace = true; }
      if (ch.type === "group") { groupChips.push(ch.value); hasPlace = true; }
    });
    var tokens = parsed.tokens;

    // Candidates: every chart, or the charts that matched the text so far.
    var cand = null, scores = null;
    if (tokens.length) {
      var reuse = S.cache && refines(S.cache.tokens, tokens) ? S.cache.idx : null;
      var idx = [], sc = [];
      var n = reuse ? reuse.length : charts.length;
      for (var q = 0; q < n; q++) {
        var ci = reuse ? reuse[q] : q;
        var ts = textScore(S.joined[ci], S.offsets[ci], tokens);
        if (ts) { idx.push(ci); sc.push(ts); }
      }
      S.cache = { tokens: tokens, idx: idx };
      cand = idx; scores = sc;
    }

    // Without text the relevance order is the score order: walk the charts in that order and
    // skip the sort (the empty search runs on every filter change).
    var presorted = !cand && (opts.sort || "relevance") === "relevance";
    if (presorted && (!S.order || S.orderStamp !== M.stamp || S.order.length !== charts.length)) {
      S.order = charts.map(function (c) { return c.ix; }).sort(function (a, b) {
        return (charts[b].rankScore - charts[a].rankScore) || (a - b);
      });
      S.orderStamp = M.stamp;
    }
    var want = FILTERS.map(function (k) { return f[k]; });
    var lvl = f.level, minn = f.minn === "" ? 0 : Number(f.minn);
    var counts = { level: { "*": 0, all: 0 }, minn: {} };
    FILTERS.forEach(function (k) { if (!counts[k]) counts[k] = {}; });
    var out = [], later = [];
    var total = cand ? cand.length : charts.length;
    for (var i = 0; i < total; i++) {
      var ix = cand ? cand[i] : presorted ? S.order[i] : i;
      var c = charts[ix];
      if (M.hidden[c.name]) continue;
      var cm = 2;
      if (hasPlace) {
        var own = c.channel && chans[c.channel[0]];
        if (!own && groupChips.length) for (var g = 0; g < groupChips.length; g++) if (c.groups.indexOf(groupChips[g]) >= 0) own = true;
        cm = own ? 2 : (c.level === "g" ? 1 : 0);
        if (!cm) continue;
      }
      var vals = S.vals[ix];
      var failed = -1, nFailed = 0;
      // level (index 1) and minn (index 9) have their own rules; the rest compare values
      for (var k = 0; k < 10; k++) {
        var ok;
        if (k === 1) ok = lvl === "all" ? true : (lvl === "*" || lvl === "") ? c.level !== "a" : c.level === lvl;
        else if (k === 9) ok = !minn || c.n >= minn;
        else if (want[k] === "") ok = true;
        else ok = vals[k].indexOf(want[k]) >= 0;
        if (!ok) { failed = k; if (++nFailed > 1) break; }
      }
      if (nFailed > 1) continue;
      if (nFailed === 0) (presorted && cm === 1 ? later : out).push({ c: c, text: scores ? scores[i] : 0, chip: cm });
      for (var j = 0; j < 10; j++) {
        if (failed >= 0 && failed !== j) continue;
        if (j === 1) {
          counts.level[c.level] = (counts.level[c.level] || 0) + 1;
          counts.level.all++;
          if (c.level !== "a") counts.level["*"]++;
        } else if (j === 9) {
          for (var m = 1; m < MIN_N.length; m++) if (c.n >= MIN_N[m]) counts.minn[MIN_N[m]] = (counts.minn[MIN_N[m]] || 0) + 1;
        } else {
          var vv = vals[j], cnt = counts[FILTERS[j]];
          for (var v = 0; v < vv.length; v++) cnt[vv[v]] = (cnt[vv[v]] || 0) + 1;
        }
      }
    }

    if (presorted) out = out.concat(later);
    else sort(out, opts.sort || "relevance", tokens.length > 0);
    return { results: out.map(function (r) { return r.c; }), counts: counts, parsed: parsed,
             filters: f, ms: Date.now() - t0 };
  }

  function byName(a, b) {
    return (Model.LEVEL_ORDER[a.level] - Model.LEVEL_ORDER[b.level]) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  }

  function sort(list, how, hasText) {
    var cmp;
    if (how === "headline") cmp = function (a, b) { return a.c.headline.localeCompare(b.c.headline, "de") || byName(a.c, b.c); };
    else if (how === "n") cmp = function (a, b) { return (b.c.n - a.c.n) || byName(a.c, b.c); };
    else if (how === "views") cmp = function (a, b) { return (b.c.views - a.c.views) || byName(a.c, b.c); };
    else if (how === "channel") {
      cmp = function (a, b) {
        var ca = a.c.channel ? a.c.channel[0].toLowerCase() : "~", cb = b.c.channel ? b.c.channel[0].toLowerCase() : "~";
        return (ca < cb ? -1 : ca > cb ? 1 : 0) || byName(a.c, b.c);
      };
    } else {
      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        r.rel = r.chip * CHIP_BOOST + (hasText ? r.text + TEXT_VS_SCORE * r.c.rankScore : r.c.rankScore);
      }
      cmp = function (a, b) { return (b.rel - a.rel) || (a.c.ix - b.c.ix); };
    }
    list.sort(cmp);
  }

  /* One card per chart idea, in result order. The first member of a family in the sorted list
   * is its card (so a channel chip's own chart wins); `members` are the matching members. */
  function families(results) {
    var byKey = {}, out = [];
    for (var i = 0; i < results.length; i++) {
      var c = results[i], g = byKey[c.family];
      if (!g) { g = byKey[c.family] = { key: c.family, best: c, members: [] }; out.push(g); }
      g.members.push(c);
    }
    return out;
  }

  // -------------------------------------------------------------- explain

  /* Why a chart matched: the best field and the words found, for the highlighted fragment. */
  function explain(S, c, parsed) {
    var j = S.joined[c.ix], off = S.offsets[c.ix], needles = [], field = 99;
    (parsed.tokens || []).forEach(function (t) {
      t.alts.forEach(function (a) {
        var p = j.indexOf(a.s);
        if (p < 0) return;
        if (needles.indexOf(a.s) < 0) needles.push(a.s);
        var k = fieldAt(off, p);
        if (k < field) field = k;
      });
    });
    return { field: field < 99 ? FIELD_NAMES[field] : "", needles: needles };
  }

  /* [[text, isHit], ...] for a text and search words in norm() form. */
  function highlight(text, needles) {
    text = String(text || "");
    if (!needles || !needles.length || !text) return [[text, false]];
    var ns = "", map = [];
    for (var i = 0; i < text.length; i++) {
      var n = Model.norm(text[i]);
      for (var k = 0; k < n.length; k++) { ns += n[k]; map.push(i); }
    }
    var marks = [];
    for (var z = 0; z < text.length; z++) marks.push(false);
    needles.forEach(function (nd) {
      if (!nd) return;
      var p = ns.indexOf(nd);
      while (p >= 0) {
        for (var q = p; q < p + nd.length; q++) marks[map[q]] = true;
        p = ns.indexOf(nd, p + nd.length);
      }
    });
    for (var r = 1; r < text.length - 1; r++) {
      if (!marks[r] && marks[r - 1] && marks[r + 1] && !Model.norm(text[r])) marks[r] = true;
    }
    var segs = [], cur = "", on = marks[0];
    for (var s = 0; s < text.length; s++) {
      if (marks[s] !== on) { if (cur) segs.push([cur, on]); cur = ""; on = marks[s]; }
      cur += text[s];
    }
    if (cur) segs.push([cur, on]);
    return segs;
  }

  return {
    FILTERS: FILTERS, DEFAULTS: DEFAULTS, MIN_N: MIN_N, FIELD_NAMES: FIELD_NAMES,
    build: build, addCharts: addCharts, parse: parse, run: run, families: families,
    explain: explain, highlight: highlight, passes: passes, valuesOf: valuesOf, withinOne: withinOne
  };
});
