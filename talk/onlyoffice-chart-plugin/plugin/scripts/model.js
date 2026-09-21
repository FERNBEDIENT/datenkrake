/* Datenkrake-Diagramme: the chart model shared by the panel and the API (datenkrake-charts-api).
 *
 * prepare(index, appIndex, extras) turns the compact index.json (audit charts, built by
 * build_index.py), app/index.json (screenshots from the nightly render job) and the custom
 * charts of the API into one list of chart objects, with a family key per chart ("one card per
 * chart idea") and the Aussagekraft score. The weights come from index.json (ranking.py), so
 * app, Grafana and custom charts are scored with the same numbers as the audit charts.
 *
 * No DOM here: the API loads this file with require(). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.DKModel = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var LEVEL_ORDER = { g: 0, c: 1, v: 2, a: 3 };
  var SOURCE_LABEL = { audit: "Audit-Abbildungen", app: "Datenkrake-App", grafana: "Grafana", custom: "Eigene" };
  var APP_TAB = /^(?:c|v)-.+-([a-z]+)$/;

  // Unicode property classes instead of \u escapes: escapes have been turned into literal
  // combining characters by editors and shells on this project before.
  function fold(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ß/g, "ss");
  }
  /* Search form of a text: folded, and without the characters that split compounds or names
   * ("Wiedergabe-Intensität" -> "wiedergabeintensitat", "c't" -> "ct"). */
  function norm(s) {
    return fold(s).replace(/[\p{Pd}\p{Pi}\p{Pf}\p{Sk}']/gu, "");
  }
  function compact(s) {
    return fold(s).replace(/[^a-z0-9]/g, "");
  }

  function appFamily(a) {
    var pk = a.page_key || "";
    var rest = String(a.name || "").indexOf("app_" + pk + "_") === 0 ? a.name.slice(pk.length + 5) : a.name;
    if (a.source === "grafana") return "grafana:" + pk;
    var m = APP_TAB.exec(pk);
    if (a.level === "c" && m) return "app:c/" + m[1] + "/" + rest;
    if (a.level === "v" && m) return "app:v/" + m[1] + "/" + rest;
    return "app:g/" + pk + "/" + rest;
  }

  function weightsOf(ix) {
    return (ix && ix.ranking && ix.ranking.weights) || {
      app_base: 1.5, app_curated: 2.5, app_monitor: -1, custom_base: 2, support: 1.5,
      team_favorite: 0.5, team_insert: 0.25, team_cap: 1.5
    };
  }

  /* One chart object per chart. Fields used everywhere: name, source, level, family, headline,
   * claim, caveat, footer, w, h, sha{variant}, variants, channel [handle, title, ...groups],
   * video, videoTitle, metric [id, label, unit], topic, form, kind, n, views, rank, page,
   * score (Aussagekraft), words (plain-language score words). */
  function prepare(ix, appIx, extras) {
    extras = extras || {};
    var curation = extras.curation || {};
    var W = weightsOf(ix);
    var col = {}, ccol = {};
    ix.columns.forEach(function (c, i) { col[c] = i; });
    (ix.channel_columns || ["handle", "title"]).forEach(function (c, i) { ccol[c] = i; });
    var F = ix.facets;
    var M = {
      index: ix, weights: W, charts: [], byName: {}, byFamily: {}, byMetric: {}, byChannel: {}, byVideo: {},
      topicLabel: {}, groupLabel: {}, sourceLabel: {}, channelByHandle: {}, curation: curation,
      appVersion: null, groupDims: F.groups.map(function (g) { return g[0]; })
    };
    F.topics.forEach(function (t) { M.topicLabel[t[0]] = t[1]; });
    F.groups.forEach(function (g) {
      g[2].forEach(function (v) { M.groupLabel[g[0] + ":" + v[0]] = g[1] + ": " + v[1]; });
    });
    ix.channels.forEach(function (ch) { M.channelByHandle[ch[0]] = ch; });
    M.sourceLabel.audit = SOURCE_LABEL.audit;
    var hidden = {};
    (curation.hidden || []).forEach(function (h) { hidden[h] = true; });
    M.hidden = hidden;

    function groupsOf(ch) {
      var out = [];
      if (ch) M.groupDims.forEach(function (d) { if (ch[ccol[d]]) out.push(d + ":" + ch[ccol[d]]); });
      return out;
    }
    function textAt(i) { return i >= 0 ? ix.texts[i] : ""; }

    ix.charts.forEach(function (r) {
      var sha = { "mit-hinweisen": r[col.sha_mit], "ohne-hinweise": r[col.sha_ohne] };
      var ch = r[col.channel] >= 0 ? ix.channels[r[col.channel]] : null;
      var words = col.words !== undefined ? textAt(r[col.words]) : "";
      M.charts.push({
        name: r[col.name], level: r[col.level],
        metric: r[col.metric] >= 0 ? ix.metrics[r[col.metric]] : null,
        channel: ch, groups: groupsOf(ch),
        video: r[col.video], videoTitle: r[col.video_title],
        headline: r[col.headline], caveat: textAt(r[col.caveat]),
        footer: r[col.footer], w: r[col.px_w], h: r[col.px_h], sha: sha,
        table: r[col.table], topic: F.table_topic[r[col.table]] || "",
        form: r[col.form], n: r[col.n], views: r[col.views], rank: r[col.rank], kind: r[col.kind],
        source: "audit", variants: ["mit-hinweisen", "ohne-hinweise"], page: "",
        // The older figures (level a) state their claim in English in the manifest; the panel is
        // German, so they show headline and caveat only.
        claim: col.claim !== undefined && r[col.level] !== "a" ? r[col.claim] : "",
        family: col.family !== undefined ? r[col.family] : "a:" + r[col.name],
        score: col.score !== undefined ? r[col.score] : 0,
        words: words ? words.split("; ") : []
      });
    });

    if (appIx && appIx.charts) {
      M.appVersion = appIx.rendered_at || appIx.version;
      Object.keys(appIx.sources || {}).forEach(function (k) { M.sourceLabel[k] = appIx.sources[k]; });
      (appIx.topics_extra || []).forEach(function (t) {
        if (!M.topicLabel[t[0]]) { M.topicLabel[t[0]] = t[1]; F.topics.push(t); }
      });
      Object.keys(appIx.forms_extra || {}).forEach(function (k) { F.forms[k] = appIx.forms_extra[k]; });
      var titleByVideo = {};
      M.charts.forEach(function (c) { if (c.video && c.videoTitle) titleByVideo[c.video] = c.videoTitle; });
      var pages = {}, fams = {};
      (curation.app_pages || []).forEach(function (p) { pages[p] = true; });
      (curation.app_families || []).forEach(function (p) { fams[p] = true; });
      appIx.charts.forEach(function (a) {
        var ch = a.channel ? (M.channelByHandle[a.channel] || [a.channel, a.channel]) : null;
        var family = appFamily(a);
        var curated = !!(pages[a.page_key] || fams[family]);
        var score = W.app_base + (curated ? W.app_curated : 0) + (a.topic === "monitor" ? W.app_monitor : 0);
        M.charts.push({
          name: a.name, level: a.level, metric: null, channel: ch, groups: groupsOf(ch),
          video: a.video || "", videoTitle: a.video_title || titleByVideo[a.video] || "", headline: a.title || a.name,
          caveat: a.caveat || "", footer: a.footer, w: a.px_w, h: a.px_h, sha: { app: a.sha },
          table: "", topic: a.topic || "", form: a.source === "grafana" ? "grafana" : "app",
          n: 0, views: a.views || 0, rank: 0, kind: "", source: a.source, variants: ["app"], page: a.page || "",
          pageKey: a.page_key || "", claim: "", family: family, score: Math.round(score * 100) / 100,
          words: curated ? ["empfohlen"] : []
        });
      });
    }

    (extras.custom || []).forEach(function (rec) { addCustom(M, rec, true); });
    index(M);
    return M;
  }

  /* A custom chart record from the API (GET /api/v1/custom-charts) as a chart object. */
  function customChart(M, rec) {
    var W = M.weights;
    var metric = rec.metric ? (metricRow(M, rec.metric) || [rec.metric, rec.label || rec.metric, rec.unit || ""]) : null;
    var handle = rec.channels && rec.channels.length === 1 ? rec.channels[0] : "";
    var ch = handle ? (M.channelByHandle[handle] || [handle, handle]) : null;
    var n = Number(rec.n) || 0;
    var support = n ? W.support * Math.min(Math.log(Math.max(n, 1)) / Math.LN10 / 4, 1) : 0;
    return {
      name: "custom_" + rec.id, id: rec.id, level: rec.level || "g", metric: metric, channel: ch,
      groups: [], video: rec.video || "", videoTitle: rec.video_title || "",
      headline: rec.headline || "", caveat: rec.caveat || "", footer: rec.footer || "",
      w: rec.px_w, h: rec.px_h, sha: { "mit-hinweisen": rec.sha_mit, "ohne-hinweise": rec.sha_ohne },
      table: rec.table || "", topic: rec.table ? (M.index.facets.table_topic[rec.table] || "") : "",
      form: rec.form || "", n: n, views: 0, rank: 0, kind: "", source: "custom",
      variants: ["mit-hinweisen", "ohne-hinweise"], page: rec.scope_label || "", claim: rec.claim || "",
      family: metric ? "m:" + metric[0] : "custom:" + rec.id,
      score: Math.round((W.custom_base + support) * 100) / 100,
      words: [], createdBy: rec.created_by || "", createdAt: rec.created_at || "", params: rec.params || null
    };
  }

  function metricRow(M, id) {
    var list = M.index.metrics;
    for (var i = 0; i < list.length; i++) if (list[i][0] === id) return list[i];
    return null;
  }

  function addCustom(M, rec, skipIndex) {
    if (!rec || rec.status !== "done") return null;
    var name = "custom_" + rec.id;
    if (M.byName && M.byName[name]) return M.byName[name];
    var c = customChart(M, rec);
    M.sourceLabel.custom = SOURCE_LABEL.custom;
    M.charts.push(c);
    if (!skipIndex) index(M);
    return c;
  }

  function index(M) {
    M.stamp = (M.stamp || 0) + 1;
    M.byName = {}; M.byFamily = {}; M.byMetric = {}; M.byChannel = {}; M.byVideo = {};
    M.charts.forEach(function (c, i) {
      c.ix = i;
      c.rankScore = c.score + (c.team || 0);
      M.byName[c.name] = c;
      (M.byFamily[c.family] = M.byFamily[c.family] || []).push(c);
      if (c.metric) (M.byMetric[c.metric[0]] = M.byMetric[c.metric[0]] || []).push(c);
      if (c.channel) (M.byChannel[c.channel[0]] = M.byChannel[c.channel[0]] || []).push(c);
      if (c.video) (M.byVideo[c.video] = M.byVideo[c.video] || []).push(c);
    });
  }

  /* Team favourites and inserts ({name: {fav, ins}}), capped so they cannot dominate. */
  function applySignals(M, signals) {
    var W = M.weights;
    M.stamp = (M.stamp || 0) + 1;
    M.charts.forEach(function (c) {
      var s = signals && signals[c.name];
      c.team = s ? Math.min((s.fav || 0) * W.team_favorite + (s.ins || 0) * W.team_insert, W.team_cap) : 0;
      c.rankScore = c.score + c.team;
    });
  }

  /* The label of a family card: the quantity, not one channel's headline. */
  function familyTitle(M, key) {
    var members = M.byFamily[key] || [];
    var c = members[0];
    if (!c) return key;
    if (key.indexOf("m:") === 0 && c.metric) return c.metric[1];
    if (key.indexOf("v:") === 0) return (M.index.facets.kinds || {})[c.kind] || c.kind;
    if (key.indexOf("ch:") === 0 && c.channel) return c.headline.replace(c.channel[0], "").replace(/^[\s:·–-]+/, "") || c.headline;
    return c.headline;
  }

  /* Members of a family in the order of the member picker: "Alle Kanäle" first, then channels
   * A–Z, videos by views; custom charts last. */
  function familyMembers(M, key) {
    return (M.byFamily[key] || []).slice().sort(function (a, b) {
      var sa = a.source === "custom" ? 1 : 0, sb = b.source === "custom" ? 1 : 0;
      if (sa !== sb) return sa - sb;
      var la = LEVEL_ORDER[a.level], lb = LEVEL_ORDER[b.level];
      if (la !== lb) return la - lb;
      if (a.level === "v") return (b.views - a.views) || (a.name < b.name ? -1 : 1);
      var ha = a.channel ? a.channel[0] : "", hb = b.channel ? b.channel[0] : "";
      return ha.localeCompare(hb, "de", { sensitivity: "base" }) || (a.name < b.name ? -1 : 1);
    });
  }

  function bestMember(M, key, prefer) {
    var list = M.byFamily[key] || [];
    var best = null;
    list.forEach(function (c) {
      if (prefer && !prefer(c)) return;
      if (!best || c.rankScore > best.rankScore) best = c;
    });
    return best || (prefer ? bestMember(M, key, null) : null);
  }

  /* Which chart a slide object points at: data.path is "<variant>/<name>.png", "app/<name>.png",
   * "custom/<id>/<variant>.png" or "archive/<sha256>.png" (frozen; data.chart has the name). */
  function refFromData(meta) {
    var path = String(meta && meta.path || "");
    var m = /^custom\/([A-Za-z0-9_-]+)\/(mit-hinweisen|ohne-hinweise)\.png$/.exec(path);
    if (m) return { name: "custom_" + m[1], variant: m[2], custom: m[1] };
    if (/^archive\//.test(path)) return { name: meta.chart || "", variant: meta.variant || "app", archived: path };
    return { name: path.replace(/^.*\//, "").replace(/\.png$/, ""), variant: meta && meta.variant };
  }

  /* Paths below /datenkrake-charts/ (the ?v= part keeps a regenerated image out of caches). */
  function pngPath(c, variant) {
    if (c.source === "custom") return "custom/" + c.id + "/" + variant + ".png?v=" + c.sha[variant];
    if (c.source !== "audit") return "app/png/" + c.name + ".png?v=" + c.sha.app;
    return "png/" + variant + "/" + c.name + ".png?v=" + c.sha[variant];
  }
  function thumbPath(c) {
    if (c.source === "custom") return "custom/" + c.id + "/thumb.webp?v=" + c.sha["mit-hinweisen"];
    if (c.source !== "audit") return "app/thumbs/" + c.name + ".webp?v=" + c.sha.app;
    return "thumbs/" + c.name + ".webp?v=" + c.sha["mit-hinweisen"];
  }

  return {
    LEVEL_ORDER: LEVEL_ORDER, SOURCE_LABEL: SOURCE_LABEL,
    fold: fold, norm: norm, compact: compact, appFamily: appFamily, pngPath: pngPath, thumbPath: thumbPath,
    prepare: prepare, addCustom: addCustom, customChart: customChart, reindex: index,
    applySignals: applySignals, familyTitle: familyTitle, familyMembers: familyMembers,
    bestMember: bestMember, refFromData: refFromData
  };
});
