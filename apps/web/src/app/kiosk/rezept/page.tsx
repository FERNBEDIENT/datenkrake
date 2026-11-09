import { api } from "@/lib/api";
import Link from "next/link";
import type { KeywordTrendsResult } from "@/lib/api";
import { fmtNum, fmtShort, fmtDec, fmtRate, fmtPct } from "@/lib/fmt";
import { BigStat, StatGrid, CorrelationBars, ActivityGrid } from "@/components/KioskStats";
import { RecipeStep, RecipeCheck } from "../RecipeStep";
import { hiddenChannelIds } from "@/lib/kioskChannels";
import { filterGrowth } from "@/lib/kioskFilters";
import { categoryDe } from "@/lib/kioskCategories";
import { trendsHref } from "../overviewTabs";

export const dynamic = "force-dynamic";

// "Das Rezept" — the whole dataset distilled into one ordered, provable playbook for
// growing a German smart-home channel. Every recommendation carries its evidence
// inline: the Spearman ρ (or a median split), the direction and the sample size n.
// Nothing appears unless a number from our own 14 channels backs it; claims below
// n = 30 render as "zu wenig Daten" rather than faking confidence. Correlation, not
// causation — the per-section notes say so out loud, and audience-decided outcomes
// (clicks, watch time) are credited to viewers, never to YouTube.

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch {
    return null;
  }
}

// German number helpers on top of the shared fmt.* (which already do de-DE).
function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}
function rho(r: number): string {
  return `${r >= 0 ? "+" : "−"}${fmtDec(Math.abs(r), 2)}`;
}
function pct(f: number): string {
  return fmtPct(f * 100);
}
function signedPct(f: number): string {
  return fmtPct(f * 100, { signed: true });
}

const DOW = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
// Daypart blocks of /upload-success (block 0..3, Europe/Berlin).
const BLOCKS = ["nachts", "vormittags", "nachmittags", "abends"];
const BLOCK_HOURS = ["0–5", "6–11", "12–17", "18–23"];

// "Trend baskets" of scene terms we probe for recent momentum. The keyword-trends
// endpoint takes at most 6 terms per request, so we send two baskets (each keyword
// is cached server-side, so this stays cheap) and merge them — a wider net catches
// more of what's actually rising in the scene. Terms with too little data simply
// drop out of the riser list, so it's safe to probe generously.
const TREND_BASKET_A = ["Matter", "Thread", "KI", "Wärmepumpe", "Zigbee", "Home Assistant"];
const TREND_BASKET_B = ["Balkonkraftwerk", "Shelly", "Saugroboter", "Wallbox", "Solar", "Sprachassistent"];
const ALL_TREND_TERMS = [...TREND_BASKET_A, ...TREND_BASKET_B];

// Duration bands (seconds) for the exact "optimal length" computation — which band
// of video length actually carries the highest median views in our own data.
const DUR_BANDS: Array<{ lo: number; hi: number; label: string; short: string }> = [
  { lo: 0, hi: 60, label: "unter 1\u00a0Min.", short: "unter 1 Minute" },
  { lo: 60, hi: 180, label: "1–3\u00a0Min.", short: "1–3 Minuten" },
  { lo: 180, hi: 300, label: "3–5\u00a0Min.", short: "3–5 Minuten" },
  { lo: 300, hi: 480, label: "5–8\u00a0Min.", short: "5–8 Minuten" },
  { lo: 480, hi: 720, label: "8–12\u00a0Min.", short: "8–12 Minuten" },
  { lo: 720, hi: 1200, label: "12–20\u00a0Min.", short: "12–20 Minuten" },
  { lo: 1200, hi: 1800, label: "20–30\u00a0Min.", short: "20–30 Minuten" },
  { lo: 1800, hi: Infinity, label: "über 30\u00a0Min.", short: "über 30 Minuten" },
];

type Riser = { keyword: string; display: string; shareRecent: number; sharePrior: number; growth: number; recentVideos: number };

// Recent momentum per basket term: share of videos mentioning it in the last N
// months vs. the N months before. Pure arithmetic over the keyword-trends rows —
// no model, every number traces back to the endpoint.
function computeRisers(t: KeywordTrendsResult): { risers: Riser[]; windowMonths: number } {
  const months = t.months;
  if (months.length < 8) return { risers: [], windowMonths: 0 };
  const W = Math.min(6, Math.floor(months.length / 2));
  const recent = new Set(months.slice(-W));
  const prior = new Set(months.slice(-2 * W, -W));
  const baseIn = (set: Set<string>) => t.baselineRows.filter((r) => set.has(r.month)).reduce((a, r) => a + r.videos, 0);
  const baseRecent = baseIn(recent);
  const basePrior = baseIn(prior);
  const labelFor = (kw: string) => ALL_TREND_TERMS.find((b) => b.toLowerCase() === kw) ?? kw;
  const risers = t.series
    .map((s): Riser => {
      const hitIn = (set: Set<string>) =>
        s.rows.filter((r) => r.source === "any" && set.has(r.month)).reduce((a, r) => a + r.videos, 0);
      const hr = hitIn(recent);
      const hp = hitIn(prior);
      const shareRecent = baseRecent > 0 ? hr / baseRecent : 0;
      const sharePrior = basePrior > 0 ? hp / basePrior : 0;
      const growth = sharePrior > 0 ? shareRecent / sharePrior - 1 : shareRecent > 0 ? 1 : 0;
      return { keyword: s.keyword, display: labelFor(s.keyword), shareRecent, sharePrior, growth, recentVideos: hr };
    })
    .filter((r) => r.recentVideos >= 3)
    .sort((a, b) => b.growth - a.growth);
  return { risers, windowMonths: W };
}
const PLACEMENT_DE: Record<string, string> = {
  "pre-roll": "am Anfang (Pre-Roll)",
  "mid-roll": "in der Mitte (Mid-Roll)",
  "post-roll": "am Ende (Post-Roll)",
  integrated: "integriert",
  mixed: "gemischt",
  unknown: "ohne klare Position",
};

export default async function KioskRezeptPage() {
  const [
    statsR,
    thumbR,
    transR,
    engageR,
    rhythmR,
    halfR,
    growthR,
    llmR,
    sponsorsR,
    abR,
    changesR,
    commentsR,
    usucR,
    ceR,
    trendsAR,
    trendsBR,
  ] = await Promise.all([
    safe(api.stats()),
    safe(api.thumbnailStats()),
    safe(api.transcriptStats()),
    safe(api.engagementTiming()),
    safe(api.uploadRhythm()),
    safe(api.halfLife()),
    safe(api.channelGrowth()),
    safe(api.llmTrends()),
    safe(api.sponsors()),
    safe(api.abTests()),
    safe(api.videoChanges()),
    safe(api.commentStats()),
    safe(api.uploadSuccess()),
    safe(api.communityEffect()),
    safe(api.keywordTrends(TREND_BASKET_A.join(","))),
    safe(api.keywordTrends(TREND_BASKET_B.join(","))),
  ]);

  const stats = statsR;
  const thumb = thumbR;
  const trans = transR;
  const engage = engageR;
  const rhythm = rhythmR;
  const half = halfR?.status === "ok" ? halfR : null;
  // The only spot on this page that names a channel ("… von den N Kanälen mit
  // messbarem Zuwachs"); the rest is aggregate medians, which keep every channel.
  const growthFiltered = filterGrowth(growthR, await hiddenChannelIds());
  const growth = growthFiltered?.status === "ok" ? growthFiltered : null;
  const llm = llmR?.status === "ok" ? llmR : null;
  const sponsors = sponsorsR?.status === "ok" ? sponsorsR : null;
  const ab = abR;
  const changes = changesR;
  const comments = commentsR;
  const usuc = usucR && usucR.n >= 30 ? usucR : null;
  const ce = ceR;
  // Merge the two trend baskets into one result (same months/baseline cache) so the
  // riser computation sees every probed term at once.
  const trendsA = trendsAR?.status === "ok" ? trendsAR : null;
  const trendsB = trendsBR?.status === "ok" ? trendsBR : null;
  const trends =
    trendsA && trendsB
      ? { ...trendsA, series: [...trendsA.series, ...trendsB.series] }
      : (trendsA ?? trendsB);

  // ---- Spearman pair lookup from /stats (keys: views, likes, comments,
  // duration_s, wpm, mtld, sentiment, filler_rate) ----
  const pair = (a: string, b: string) =>
    stats?.spearman.pairs.find(
      (p) => (p.a === a && p.b === b) || (p.a === b && p.b === a),
    ) ?? null;

  // ---- collected checklist lines (filled per solid step, shown at the bottom) ----
  const checklist: { instruction: string; number: string }[] = [];
  const add = (instruction: string, number: string, n: number | null, minN = 30) => {
    if (n != null && n >= minN) checklist.push({ instruction, number });
  };

  // =================== 2. Format & Länge ===================
  const durPair = pair("views", "duration_s");
  const medMin = stats ? Math.round(stats.durations.medianS / 60) : null;
  const vd = stats?.scatter.viewsVsDuration ?? [];
  const shortViews = vd.filter((p) => p.isShort).map((p) => p.views);
  const longViews = vd.filter((p) => !p.isShort).map((p) => p.views);
  const shortN = Math.min(shortViews.length, longViews.length);
  const shortMed = median(shortViews);
  const longMed = median(longViews);
  const durInstr = !durPair
    ? ""
    : durPair.rho > 0.05
      ? `Plan eher längere Videos wie ausführliche Tests und Tutorials.`
      : durPair.rho < -0.05
        ? `Halte dich kurz. Knappe Videos laufen hier tendenziell besser.`
        : `Wähle die Länge nach dem Inhalt. Sie entscheidet hier kaum über die Reichweite.`;
  if (durPair && medMin != null)
    add(durInstr, `ρ ${rho(durPair.rho)} · Median ${medMin}\u00a0Min.`, durPair.n);

  // =================== 4. Thumbnail ===================
  const faceLift = thumb?.faceLift ?? null;
  const faceN = faceLift ? Math.min(faceLift.withFaceN, faceLift.noFaceN) : null;
  const faceGain =
    faceLift && faceLift.noFaceMedianViews > 0
      ? faceLift.withFaceMedianViews / faceLift.noFaceMedianViews - 1
      : null;
  const thumbCorr = (thumb?.correlations ?? [])
    .filter((c) => c.n >= 30)
    .sort((a, b) => Math.abs(b.spearman) - Math.abs(a.spearman))
    .map((c) => ({ label: c.label, rho: c.spearman, n: c.n }));
  const topThumb = (thumb?.correlations ?? [])
    .filter((c) => c.n >= 30)
    .sort((a, b) => Math.abs(b.spearman) - Math.abs(a.spearman))[0];
  if (faceLift && faceN && faceGain != null && faceGain > 0)
    add("Zeig ein Gesicht im Thumbnail.", signedPct(faceGain), faceN);

  // =================== 6. Sprechstil ===================
  const wpmCorr = (trans?.correlations ?? []).find((c) => c.key === "wpm") ?? null;
  const fillCorr = (trans?.correlations ?? []).find((c) => c.key === "fillerPer100") ?? null;
  const richCorr = (trans?.correlations ?? []).find((c) => c.key === "richness") ?? null;
  const speed = trans?.speedLift ?? null;
  const speedGain =
    speed && speed.slowMedianViews > 0 ? speed.fastMedianViews / speed.slowMedianViews - 1 : null;
  const speedN = speed ? Math.min(speed.fastN, speed.slowN) : null;
  const fasterIsBetter = speedGain != null && speedGain > 0;
  const wpmInstr = trans?.overall
    ? fasterIsBetter
      ? `Sprich zügig, rund ${fmtNum(trans.overall.medianWpm)} Wörter pro Minute.`
      : `Lass dir Zeit beim Reden. Tempo bringt hier keinen Reichweiten-Vorteil.`
    : "";
  if (speed && speedN && trans?.overall)
    add(wpmInstr, speedGain != null ? signedPct(speedGain) : "–", speedN);
  if (fillCorr && trans?.overall)
    add(
      `Halte Füllwörter niedrig (Median ${fmtRate(trans.overall.medianFillerPer100)}/100 Wörter).`,
      `ρ ${rho(fillCorr.spearman)}`,
      fillCorr.n,
    );

  // =================== 7. Upload-Timing ===================
  let bestCell: { dow: number; hour: number; views: number } | null = null;
  if (engage) {
    for (const c of engage.grid) {
      if (c.views > 0 && (!bestCell || c.views > bestCell.views))
        bestCell = { dow: c.dow, hour: c.hour, views: c.views };
    }
  }
  const weekdayPct = stats?.publishingDetail?.weekdayPct ?? null;
  const gapDays = stats?.publishingDetail?.medianGapDays ?? null;
  const viewCells = engage ? engage.grid.map((c) => ({ dow: c.dow, hour: c.hour, count: c.views })) : [];
  if (bestCell && engage)
    add(
      `Triff das aktivste Fenster: ${DOW[bestCell.dow - 1]} gegen ${String(bestCell.hour).padStart(2, "0")} Uhr.`,
      `${fmtShort(engage.totalViews)} Aufrufe`,
      engage.sampledIntervals,
    );
  if (weekdayPct != null && stats)
    add("Veröffentliche werktags.", fmtPct(weekdayPct), stats.publishingDetail.n);
  if (gapDays != null && stats)
    add(`Bleib im Takt: etwa alle ${fmtRate(gapDays)} Tage ein Video.`,`${fmtRate(gapDays)}\u00a0Tage`, stats.publishingDetail.n);

  // Upload-Zeit → Erfolg: statt roher Zuschauer-Aktivität das Aufruf-Perzentil im
  // eigenen Kanal und Upload-Jahr (50 = Kanal-Median), gebuckelt nach Wochentag ×
  // Tageszeit. Buckets zählen erst ab 8 Videos, Gleichstand geht an die größere
  // Stichprobe — wie auf der Aktivität-Karte (UploadSuccess.tsx).
  const MIN_US_BUCKET = 8;
  const usBucket = (
    bs: Array<{ key: number; n: number; score: number }>,
    dir: "max" | "min",
  ) => {
    let best: { key: number; n: number; score: number } | null = null;
    for (const b of bs) {
      if (b.n < MIN_US_BUCKET) continue;
      if (
        !best ||
        (dir === "max" ? b.score > best.score : b.score < best.score) ||
        (b.score === best.score && b.n > best.n)
      )
        best = b;
    }
    return best;
  };
  const bestUsDow = usuc ? usBucket(usuc.byDow, "max") : null;
  const worstUsDow = usuc ? usBucket(usuc.byDow, "min") : null;
  const bestUsBlock = usuc ? usBucket(usuc.byBlock, "max") : null;
  const usSpread = bestUsDow && worstUsDow ? bestUsDow.score - worstUsDow.score : null;
  const usTimingMatters = usSpread != null && usSpread >= 10;
  if (usuc && bestUsDow && bestUsBlock && usTimingMatters)
    add(
      `Lade ${DOW[bestUsDow.key - 1]} ${BLOCKS[bestUsBlock.key]} hoch (${BLOCK_HOURS[bestUsBlock.key]}\u00a0Uhr).`,
      `Ø ${Math.round(bestUsDow.score)}. Perzentil`,
      usuc.n,
    );

  // =================== 8. Erste Stunde ===================
  const day1 = half?.overall.medianDay1Share ?? null;
  const week1 = half?.overall.medianWeek1Share ?? null;
  if (day1 != null && half)
    add(`Hol die ersten Aufrufe schnell. Der erste Tag trägt am meisten.`,pct(day1), half.n);

  // =================== 9. Monetarisierung ===================
  const lift = sponsors?.viewLift ?? null;
  const liftN = lift ? Math.min(lift.sponsoredN, lift.nonSponsoredN) : null;
  const liftGain =
    lift && lift.nonSponsoredMedianViews > 0
      ? lift.sponsoredMedianViews / lift.nonSponsoredMedianViews - 1
      : null;
  const topPlacement = (sponsors?.placements ?? []).filter((p) => p.placement !== "unknown")[0] ?? null;
  const placementN = (sponsors?.placements ?? []).reduce((a, p) => a + p.count, 0);
  if (lift && liftN && liftGain != null && liftGain > -0.1)
    add("Sponsoring kostet kaum Reichweite, also nimm Deals an.",signedPct(liftGain), liftN);

  // =================== 10. Community ===================
  const positivePct = comments?.corpusSentiment.positivePct ?? null;
  const sentN = comments?.corpusSentiment.n ?? null;
  const creatorReplies = comments?.totals.creatorReplies ?? null;
  const totalComments = comments?.totals.comments ?? null;
  const topIntents = (comments?.intents ?? []).slice().sort((a, b) => b.count - a.count).slice(0, 4);
  if (positivePct != null && sentN)
    add("Pfleg eine positive Community.", `${fmtPct(positivePct)} positiv`, sentN);
  if (creatorReplies != null && totalComments)
    add("Beantworte Fragen und greif Wünsche auf.", `${fmtShort(creatorReplies)} Creator-Antworten`, totalComments);

  // Community-Effekt: Videos, in denen der Creator herzt bzw. antwortet, vs. Videos
  // ohne — verglichen über Kommentare je 1.000 Aufrufe (Median), damit Reichweite
  // nicht als Engagement durchgeht. Henne-Ei bleibt: die Karte sagt es dazu.
  const ceLift = (a: number, p: number) => (p > 0 ? a / p - 1 : null);
  const heartN = ce ? Math.min(ce.hearted.active.nVideos, ce.hearted.passive.nVideos) : null;
  const heartLift =
    ce && heartN && heartN >= 5
      ? ceLift(ce.hearted.active.medianCommentsPer1k, ce.hearted.passive.medianCommentsPer1k)
      : null;
  const replyCeN = ce ? Math.min(ce.replied.active.nVideos, ce.replied.passive.nVideos) : null;
  const replyLift =
    ce && replyCeN && replyCeN >= 5
      ? ceLift(ce.replied.active.medianCommentsPer1k, ce.replied.passive.medianCommentsPer1k)
      : null;
  if (heartLift != null && heartLift > 0 && heartN != null)
    add("Herz gute Kommentare. Geherzte Videos haben lebhaftere Kommentarspalten.",signedPct(heartLift), heartN);

  // =================== exact optimal length band ===================
  // Bucket every (duration, views) point and find which length class actually
  // carries the highest median views — sharper than the correlation sign alone.
  const bandStats = DUR_BANDS.map((b) => {
    const xs = vd.filter((p) => p.duration >= b.lo && p.duration < b.hi).map((p) => p.views);
    return { ...b, n: xs.length, median: xs.length ? Math.round(median(xs)) : 0 };
  });
  const optimalBand = bandStats.filter((b) => b.n >= 20).sort((a, b) => b.median - a.median)[0] ?? null;

  // =================== recent trends ===================
  const { risers, windowMonths } = trends ? computeRisers(trends) : { risers: [], windowMonths: 0 };
  const rising = risers.filter((r) => r.growth > 0.05);

  // =================== data-derived video ideas, by format ===================
  // Built by combining the proven levers (optimal length, face lift, best window)
  // with the live signals from the DB — rising topics, most-covered products and
  // categories, and what the audience actually asks for in the comments. No model:
  // every idea is a template filled from numbers computed above, and only appears
  // when the data that motivates it exists. Grouped by the format the user films.
  const topProds = (llm?.products ?? []).slice(0, 6);
  const topCats = (llm?.categories ?? []).slice(0, 4);
  const faceTxt = faceGain != null && faceGain > 0 ? ` Gesicht ins Thumbnail bringt im Median ${signedPct(faceGain)} mehr Aufrufe.` : "";
  const lenTxt = optimalBand ? ` Trifft die stärkste Längenklasse (${optimalBand.label}, Median ${fmtShort(optimalBand.median)} Aufrufe).` : "";

  const topRiser = rising[0];
  const riser2 = rising[1];
  const riser3 = rising[2];
  const prod0 = topProds[0];
  const prod1 = topProds[1];
  const prod2 = topProds[2];
  const cat0 = topCats[0];
  const cat1 = topCats[1];

  // Comment-intent counts → which formats the audience is literally asking for.
  const intentBy = (key: string) => comments?.intents.find((i) => i.key === key)?.count ?? 0;
  const howtoN = intentBy("howToQuestion");
  const comparisonN = intentBy("comparison");
  const purchaseN = intentBy("purchaseIntent");
  const productInqN = intentBy("productInquiry");
  const contentReqN = intentBy("contentRequest");
  const riserTxt = (r: typeof topRiser) =>
    r ? `${r.display} steigt gerade (${signedPct(r.growth)} Erwähnungen, jetzt in ${pct(r.shareRecent)} der Videos, ${fmtNum(r.recentVideos)} Videos)` : "";

  // Best "short" length: the strongest sub-3-min band, for grounding Shorts/kurz.
  const shortBand = bandStats.filter((b) => b.hi <= 180 && b.n >= 15).sort((a, b) => b.median - a.median)[0] ?? null;
  const shortsWork = shortN >= 30 && shortMed >= longMed;

  type Idea = { title: string; stat: string; statSub: string; evidence: string; tone?: "good" | "accent" };
  type IdeaGroup = { format: string; blurb: string; ideas: Idea[] };
  const groups: IdeaGroup[] = [];

  // ----- Tutorials (langform, Schritt für Schritt) -----
  const tutorials: Idea[] = [];
  if (topRiser && optimalBand)
    tutorials.push({
      title: `„${topRiser.display} einrichten: Schritt für Schritt in ${optimalBand.short}“`,
      stat: optimalBand.label,
      statSub: "Ziel-Länge",
      tone: "accent",
      evidence: `${riserTxt(topRiser)}.${howtoN > 0 ? ` How-to-Fragen sind mit ${fmtNum(howtoN)} Nennungen ein Top-Anliegen in den Kommentaren.` : ""}${lenTxt}`,
    });
  if (prod0)
    tutorials.push({
      title: `„${prod0.name} ins Smart Home einbinden: komplette Anleitung samt Stolperfallen“`,
      stat: fmtNum(prod0.videos),
      statSub: "Szene-Videos",
      evidence: `${prod0.name} ist eines der meistbesprochenen Produkte der Szene (${fmtNum(prod0.videos)} Videos)${prod0.brand ? `, Marke ${prod0.brand}` : ""}. Eine saubere Einrichtungs-Anleitung bedient die wiederkehrenden How-to-Fragen${howtoN > 0 ? ` (${fmtNum(howtoN)} in den Kommentaren)` : ""}.`,
    });
  if (riser2 && cat0)
    tutorials.push({
      title: `„${cat0.category} mit ${riser2.display} automatisieren: die 10-Minuten-Einrichtung“`,
      stat: signedPct(riser2.growth),
      statSub: "Trend",
      tone: "good",
      evidence: `${riserTxt(riser2)}, kombiniert mit der meistbehandelten Kategorie ${cat0.category} (${fmtNum(cat0.mentions)} Nennungen). Konkrete Automatisierung statt Theorie.`,
    });
  if (tutorials.length)
    groups.push({ format: "Tutorials", blurb: "Anleitungen lösen die häufigsten Community-Fragen und treffen die reichweitenstärkste Längenklasse.", ideas: tutorials });

  // ----- Shorts (<60 s, ein Gerät / ein Trick) -----
  const shorts: Idea[] = [];
  const shortStat = shortsWork ? fmtShort(shortMed) : shortBand ? fmtShort(shortBand.median) : "Short";
  const shortSub = shortsWork ? "Median Shorts" : "Median kurz";
  if (prod0)
    shorts.push({
      title: `„${prod0.name} in 30 Sekunden: der eine Handgriff, der alles ändert“`,
      stat: shortStat,
      statSub: shortSub,
      tone: shortsWork ? "good" : undefined,
      evidence: `Ein konkreter Tipp zum meistbesprochenen Produkt (${fmtNum(prod0.videos)} Videos), zugespitzt auf einen Aha-Moment.${shortsWork ? ` Kurzformate ziehen hier im Median mehr Aufrufe als Langform (${fmtShort(shortMed)} vs. ${fmtShort(longMed)}).` : ""}`,
    });
  if (cat0)
    shorts.push({
      title: `„In 45 Sekunden: der ${cat0.category}-Fehler, den fast jeder macht“`,
      stat: shortStat,
      statSub: shortSub,
      evidence: `${cat0.category} ist eine der meistbehandelten Kategorien (${fmtNum(cat0.mentions)} Nennungen). Ein einzelner, teilbarer Fehler-Clip: schnell produziert, hohe Reichweite pro Aufwand.`,
    });
  if (topRiser)
    shorts.push({
      title: `„${topRiser.display} in 60 Sekunden erklärt, bevor der Kaffee durch ist“`,
      stat: signedPct(topRiser.growth),
      statSub: "Trend",
      tone: "good",
      evidence: `${riserTxt(topRiser)}. Ein knapper Erklär-Short surft auf der steigenden Suchwelle, ohne ein ganzes Langvideo zu binden.`,
    });
  if (shorts.length)
    groups.push({ format: "Shorts", blurb: "Ein Gerät, ein Trick, unter einer Minute: die meiste Reichweite pro Aufwand.", ideas: shorts });

  // ----- Kurze Videos (1–5 min, schnelle Kaufentscheidung) -----
  const kurz: Idea[] = [];
  if (prod0 && prod1)
    kurz.push({
      title: `„${prod0.name} oder ${prod1.name}? Die Entscheidung in 3 Minuten“`,
      stat: comparisonN > 0 ? fmtNum(comparisonN) : "Duell",
      statSub: comparisonN > 0 ? "Vergleichs-Fragen" : "Format",
      evidence: `Beide zählen zu den Top-Produkten (${fmtNum(prod0.videos)} bzw. ${fmtNum(prod1.videos)} Videos).${comparisonN > 0 ? ` Vergleiche sind mit ${fmtNum(comparisonN)} Nennungen ein häufiges Kommentar-Anliegen.` : ""} Ein knapper Direktvergleich bündelt zwei Suchinteressen in einem Video.`,
    });
  if (prod0)
    kurz.push({
      title: `„Lohnt sich ${prod0.name} 2026 wirklich? Der Kurz-Check“`,
      stat: purchaseN > 0 ? fmtNum(purchaseN) : "Check",
      statSub: purchaseN > 0 ? "Kaufabsicht" : "Format",
      evidence: `Kaufabsicht${productInqN > 0 ? " und Produktfragen" : ""} gehören zu den stärksten Kommentar-Signalen${purchaseN > 0 ? ` (${fmtNum(purchaseN)}${productInqN > 0 ? ` bzw. ${fmtNum(productInqN)}` : ""} Nennungen)` : ""}. Eine kompakte Kaufberatung trifft genau diese Entscheidung.`,
    });
  if (riser2)
    kurz.push({
      title: `„${riser2.display}: Lohnt sich der Hype? In 4 Minuten“`,
      stat: signedPct(riser2.growth),
      statSub: "Trend",
      tone: "good",
      evidence: `${riserTxt(riser2)}. Schnelle, ehrliche Einordnung eines steigenden Themas, bevor es jeder macht.`,
    });
  if (kurz.length)
    groups.push({ format: "Kurze Videos", blurb: "Schnelle, kompakte Antworten auf konkrete Kaufentscheidungen.", ideas: kurz });

  // ----- Lange Videos (Test / Deep-Dive, Vertrauen aufbauen) -----
  const lang: Idea[] = [];
  if (prod0)
    lang.push({
      title: `„${prod0.name} im Langzeit-Test: ehrlich nach 6 Monaten“`,
      stat: faceGain != null && faceGain > 0 ? signedPct(faceGain) : fmtNum(prod0.videos),
      statSub: faceGain != null && faceGain > 0 ? "mit Gesicht" : "Szene-Videos",
      tone: faceGain != null && faceGain > 0 ? "good" : undefined,
      evidence: `Ausführlicher Erfahrungsbericht zum meistbesprochenen Produkt (${fmtNum(prod0.videos)} Videos). Genau das Vertrauen, das ein kurzer Clip nicht aufbaut.${faceTxt}`,
    });
  if (prod0 && prod2)
    lang.push({
      title: `„${prod0.name} vs. ${prod2.name}: der große Vergleich 2026“`,
      stat: comparisonN > 0 ? fmtNum(comparisonN) : "Vergleich",
      statSub: comparisonN > 0 ? "Vergleichs-Fragen" : "Format",
      evidence: `Direktduell zweier Top-Produkte (${fmtNum(prod0.videos)} bzw. ${fmtNum(prod2.videos)} Videos), ausführlich mit Messwerten.${comparisonN > 0 ? ` Vergleiche werden in den Kommentaren ${fmtNum(comparisonN)}× nachgefragt.` : ""}`,
    });
  if (cat0)
    lang.push({
      title: `„Mein komplettes ${cat0.category}-Setup 2026: jedes Gerät, jeder Euro“`,
      stat: optimalBand ? optimalBand.label : fmtNum(cat0.mentions),
      statSub: optimalBand ? "Ziel-Länge" : "Nennungen",
      tone: "accent",
      evidence: `${cat0.category} ist eine der meistbehandelten Kategorien (${fmtNum(cat0.mentions)} Nennungen). Ein vollständiges, nachbaubares Setup-Video mit Kostenaufstellung.${lenTxt}`,
    });
  if (lang.length)
    groups.push({ format: "Lange Videos", blurb: "Ausführliche Tests und Setups schaffen Vertrauen, das kurze Clips nicht aufbauen können.", ideas: lang });

  // ----- Unterhaltung (Experiment / Challenge, wird geteilt) -----
  const fun: Idea[] = [];
  if (topRiser)
    fun.push({
      title: `„30 Tage nur ${topRiser.display}: mein ehrliches Fazit“`,
      stat: signedPct(topRiser.growth),
      statSub: "Trend-Thema",
      tone: "good",
      evidence: `${riserTxt(topRiser)}. Selbstversuch-Format mit klarer Geschichte über den Zeitraum, gut zum Mitfiebern und Teilen.${faceTxt}`,
    });
  if (prod0 && cat0)
    fun.push({
      title: `„Ich ersetze meine ${cat0.category} komplett durch ${prod0.name}. Was passiert?“`,
      stat: "Experiment",
      statSub: "Format",
      evidence: `Ein riskanter Umbau rund um das meistbesprochene Produkt (${fmtNum(prod0.videos)} Videos) und die Top-Kategorie ${cat0.category}. Konflikt und offener Ausgang halten die Zuschauer bis zum Schluss.`,
    });
  if (cat1)
    fun.push({
      title: `„Der Härtetest: das billigste ${cat1.category}-Setup, das wirklich funktioniert“`,
      stat: fmtNum(cat1.mentions),
      statSub: "Nennungen",
      evidence: `${cat1.category} (${fmtNum(cat1.mentions)} Nennungen) als Budget-Challenge inszeniert: klare Vorgabe, sichtbares Risiko, überprüfbares Ergebnis.`,
    });
  if (contentReqN > 0 && riser3)
    fun.push({
      title: `„Ihr habt es euch gewünscht: ${riser3.display} bis zum Limit“`,
      stat: fmtNum(contentReqN),
      statSub: "Content-Wünsche",
      evidence: `${riserTxt(riser3)}. Content-Wünsche sind mit ${fmtNum(contentReqN)} Nennungen ein klares Community-Signal. Das Video spielt ein Wunschthema als Challenge zurück.`,
    });
  if (fun.length)
    groups.push({ format: "Unterhaltung", blurb: "Geschichten und Selbstversuche: Formate, die geteilt und zu Ende geschaut werden.", ideas: fun });

  const ideaCount = groups.reduce((a, g) => a + g.ideas.length, 0);

  // Concept "spec sheet" — the blueprint, each cell a number computed above.
  const spec: Array<{ label: string; value: string; sub?: string }> = [];
  if (shortN >= 30)
    spec.push({
      label: "Format",
      value: shortMed > longMed ? "Kurzformat" : "Langformat",
      sub: shortMed > longMed ? `Shorts: Median ${fmtShort(shortMed)} Aufrufe` : `Langform: Median ${fmtShort(longMed)} Aufrufe`,
    });
  if (optimalBand) spec.push({ label: "Länge", value: optimalBand.label, sub: `Median ${fmtShort(optimalBand.median)} Aufrufe (n = ${fmtNum(optimalBand.n)})` });
  if (faceGain != null && faceN && faceN >= 30 && faceGain > 0)
    spec.push({ label: "Thumbnail", value: "Gesicht zeigen", sub: `${signedPct(faceGain)} Median-Aufrufe` });
  if (trans?.overall) spec.push({ label: "Sprechtempo", value: `${fmtNum(trans.overall.medianWpm)} W/Min.`, sub: "Median der Szene" });
  if (bestCell) spec.push({ label: "Upload-Fenster", value: `${DOW[bestCell.dow - 1]}, ${String(bestCell.hour).padStart(2, "0")}\u00a0Uhr`, sub: "stärkster Aufruf-Zuwachs" });
  if (usuc && bestUsDow && bestUsBlock && usTimingMatters)
    spec.push({
      label: "Upload-Tag (Erfolg)",
      value: `${DOW[bestUsDow.key - 1]}, ${BLOCKS[bestUsBlock.key]}`,
      sub: `Ø ${Math.round(bestUsDow.score)}. Kanal-Perzentil (n = ${fmtNum(usuc.n)})`,
    });
  if (gapDays != null) spec.push({ label: "Takt", value: `alle ${fmtRate(gapDays)} Tage`, sub: "typischer Upload-Abstand" });

  const NOTE =
    "Korrelation über 14 Kanäle, keine Garantie: die Zahl zeigt, was mit mehr Aufrufen einhergeht, aber nicht, dass das eine das andere verursacht.";

  return (
    <div className="k-page">
      <div className="k-hero">
        <h1>Das Rezept</h1>
        <p>
          Der ganze Datensatz als ein Rezept: Schritt für Schritt, wie ein deutscher Smart-Home-Kanal
          von 0 auf ~25.000 Abonnenten wächst. Jede Empfehlung trägt ihren Beweis direkt daneben:
          die Korrelation (Spearman ρ) oder den Median-Vergleich, die Richtung und die Stichprobengröße n.
          Ohne Zahl aus unseren eigenen 14 Kanälen steht hier nichts; bei n &lt; 30 heißt es ehrlich
          „zu wenig Daten“ statt geraten.
        </p>
      </div>

      {/* ===== 1. Das Versprechen / Realität ===== */}
      {stats && (
        <section className="k-card">
          <div className="k-card-h"><span>1 · Das Versprechen und die Realität</span></div>
          <p className="k-card-note">
            Erst die ehrliche Erwartung: Reichweite ist extrem ungleich verteilt. Plane mit einzelnen
            Hits, die den Kanal tragen, nicht mit gleichmäßigem Wachstum.
          </p>
          <StatGrid>
            <BigStat
              value={fmtDec(stats.views.gini, 2)}
              label="Gini der Aufrufe"
              tone="accent"
              context="0 = alle Videos gleich, 1 = ein Video kassiert alles. Smart-Home liegt hoch."
            />
            {(() => {
              const top1 = stats.views.pareto.find((p) => p.topPct === 1);
              return top1 ? (
                <BigStat
                  value={pct(top1.shareOfTotal)}
                  label={"der Aufrufe vom Top\u00a01\u202f%"}
                  context={`Nur ${fmtNum(top1.count)} Videos sammeln so viel wie der ganze Rest.`}
                />
              ) : null;
            })()}
            <BigStat value={fmtShort(stats.views.median)} label="Aufrufe im Median" context="Die Hälfte aller Videos bleibt darunter." />
            <BigStat value={fmtShort(stats.views.p90)} label={"Aufrufe ab dem Top\u00a010\u202f%"} context="Ab hier beginnen die Hits." />
            {growth && (() => {
              const grown = growth.channels.filter((c) => (c.subsDelta ?? 0) > 0);
              const best = grown[0];
              return best ? (
                <BigStat
                  value={best.subsPctPer30d != null ? signedPct(best.subsPctPer30d) : "–"}
                  label="schnellstes Abo-Wachstum in 30 Tagen"
                  tone="good"
                  context={`${best.title ?? best.id} (von den ${grown.length} Kanälen mit messbarem Zuwachs im Zeitraum).`}
                />
              ) : null;
            })()}
          </StatGrid>
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>{NOTE}</p>
        </section>
      )}

      {/* ===== 2. Format & Länge ===== */}
      {durPair && (
        <section className="k-card">
          <div className="k-card-h"><span>2 · Format &amp; Länge</span></div>
          <div className="k-recipe">
            <RecipeStep
              n={durPair.n}
              instruction={durInstr}
              stat={`ρ ${rho(durPair.rho)}`}
              statSub="Aufrufe ↔ Länge"
              tone={durPair.rho >= 0 ? "good" : "bad"}
              evidence={
                <>
                  Aufrufe und Videolänge: Spearman ρ = {rho(durPair.rho)}
                  {medMin != null ? `. Median-Länge ${medMin} Minuten` : ""}
                  {stats && stats.durations.bimodalityCoefficient > 0.555
                    ? ". Die Längen sind zweigipflig (kurze Clips und lange Erklärvideos)."
                    : "."}
                </>
              }
            />
            <RecipeStep
              n={shortN}
              instruction={
                shortMed > longMed
                  ? "Kurzformate (Shorts) ziehen im Median mehr Aufrufe."
                  : "Setz auf Langformat. Es zieht im Median mehr Aufrufe als Shorts."
              }
              stat={shortMed > longMed ? fmtShort(shortMed) : fmtShort(longMed)}
              statSub="Median-Aufrufe"
              evidence={
                <>
                  Shorts: Median {fmtShort(shortMed)} Aufrufe ({fmtNum(shortViews.length)} Videos) ·
                  Langform: Median {fmtShort(longMed)} ({fmtNum(longViews.length)} Videos).
                </>
              }
            />
            {optimalBand && (
              <RecipeStep
                n={optimalBand.n}
                instruction={`Triff die optimale Länge: ${optimalBand.short}.`}
                stat={optimalBand.label}
                statSub="stärkste Klasse"
                tone="accent"
                evidence={
                  <>
                    Von allen Längenklassen holt {optimalBand.label} die höchsten Median-Aufrufe
                    ({fmtShort(optimalBand.median)}), exakt ausgezählt statt nur aus der Korrelationsrichtung abgeleitet.
                  </>
                }
              />
            )}
          </div>
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>{NOTE}</p>
        </section>
      )}

      {/* ===== 3. Thema ===== */}
      {llm && llm.categories.length > 0 && (
        <section className="k-card">
          <div className="k-card-h">
            <span>3 · Thema</span>
            <span className="k-card-note" style={{ margin: 0 }}>{fmtNum(llm.analyzedVideos)} Videos KI-ausgewertet</span>
          </div>
          <div className="k-recipe">
            <RecipeStep
              n={llm.analyzedVideos}
              instruction={`Bleib im Kern der Szene: ${llm.categories.map((c) => categoryDe(c.category)).filter(Boolean).slice(0, 3).join(", ")}.`}
              evidence={
                <>
                  Meistbehandelte Kategorien über alle KI-ausgewerteten Videos:{" "}
                  {llm.categories
                    .filter((c) => categoryDe(c.category))
                    .slice(0, 5)
                    .map((c) => `${categoryDe(c.category)} (${fmtNum(c.mentions)}-mal)`)
                    .join(" · ")}.
                  Das misst Abdeckung, nicht garantierte Reichweite.
                </>
              }
            />
          </div>
          {llm.products.length > 0 && (
            <>
              <div className="k-sub-h">Produkte, die die Szene bewegen</div>
              <div className="k-chips">
                {llm.products.slice(0, 24).map((p, i) => (
                  <Link key={i} href={trendsHref(p.name)} className="k-chip">
                    {p.name}
                    <span className="k-chip-count k-tap-only">{fmtNum(p.videos)}</span>
                  </Link>
                ))}
              </div>
            </>
          )}
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>
            Kategorien und Produkte von Claude aus Transkripten und Kommentaren extrahiert. {NOTE}
          </p>
        </section>
      )}

      {/* ===== Aktuelle Trends ===== */}
      {rising.length > 0 && (
        <section className="k-card">
          <div className="k-card-h">
            <span>Im Trend: was gerade steigt</span>
            <span className="k-card-note" style={{ margin: 0 }}>letzte {windowMonths} Monate vs. die {windowMonths} davor</span>
          </div>
          <p className="k-card-note">
            Anteil der Videos, die den Begriff erwähnen (gesprochen, im Titel, in der Beschreibung oder den
            Kommentaren), im jüngsten Fenster gegenüber dem vorigen. Reine Auszählung. Jetzt ist der richtige Moment,
            ein Video auf eine steigende Welle zu setzen.
          </p>
          <div className="k-recipe">
            {rising.slice(0, 6).map((r) => (
              <div className="k-recipe-step" key={r.keyword}>
                <div className="k-recipe-main">
                  <div className="k-recipe-instruction">{r.display}</div>
                  <div className="k-recipe-evidence">
                    jetzt in {pct(r.shareRecent)} der Videos (zuvor {pct(r.sharePrior)})
                    <span className="k-recipe-n"> · n = {fmtNum(r.recentVideos)} Videos</span>
                  </div>
                </div>
                <div className="k-recipe-stat">
                  <span className="k-recipe-stat-v" style={{ color: "var(--good)" }}>{signedPct(r.growth)}</span>
                  <span className="k-recipe-stat-l">Erwähnungen</span>
                </div>
              </div>
            ))}
          </div>
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>
            Aus einem festen Korb von Szene-Begriffen ({ALL_TREND_TERMS.join(", ")}). Kleine Monats-Stichproben:
            die Richtung lesen, nicht die Nachkommastelle.
          </p>
        </section>
      )}

      {/* ===== 4. Das Thumbnail ===== */}
      {thumb && (faceLift || thumbCorr.length > 0) && (
        <section className="k-card">
          <div className="k-card-h"><span>4 · Das Thumbnail</span></div>
          <div className="k-recipe">
            {faceLift && (
              <RecipeStep
                n={faceN}
                instruction="Zeig ein Gesicht im Thumbnail."
                stat={faceGain != null ? signedPct(faceGain) : undefined}
                statSub="Aufrufe-Lift"
                tone={faceGain != null && faceGain >= 0 ? "good" : "bad"}
                evidence={
                  <>
                    Mit Gesicht: Median {fmtShort(faceLift.withFaceMedianViews)} Aufrufe
                    ({fmtNum(faceLift.withFaceN)} Videos) · ohne Gesicht: {fmtShort(faceLift.noFaceMedianViews)}
                    ({fmtNum(faceLift.noFaceN)}).
                  </>
                }
              />
            )}
            {topThumb && (
              <RecipeStep
                n={topThumb.n}
                instruction={`Stärkster Bild-Effekt: ${topThumb.label}.`}
                stat={`ρ ${rho(topThumb.spearman)}`}
                tone={topThumb.spearman >= 0 ? "good" : "bad"}
                evidence={
                  <>
                    {topThumb.spearman >= 0 ? "Mehr" : "Weniger"} davon geht mit mehr Aufrufen einher
                    (Spearman ρ = {rho(topThumb.spearman)}).
                  </>
                }
              />
            )}
          </div>
          {thumbCorr.length > 0 && (
            <>
              <div className="k-sub-h">Bildmerkmal ↔ Aufrufe</div>
              <CorrelationBars data={thumbCorr} />
            </>
          )}
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>
            Bei Titel- und Thumbnail-Tests gilt: die Zuschauer wählen per Klick die Gewinner-Variante,
            nicht YouTube. {NOTE}
          </p>
        </section>
      )}

      {/* ===== 5. Der Titel ===== */}
      {(ab || changes) && (
        <section className="k-card">
          <div className="k-card-h"><span>5 · Der Titel (&amp; das Testen)</span></div>
          <div className="k-recipe">
            {ab && (
              <RecipeStep
                n={ab.summary.totalTests}
                instruction="Teste Titel und Thumbnail und überlass die Entscheidung den Zuschauern."
                stat={`${fmtNum(ab.summary.decided)}/${fmtNum(ab.summary.totalTests)}`}
                statSub="entschieden"
                tone="good"
                evidence={
                  <>
                    {fmtNum(ab.summary.decided)} von {fmtNum(ab.summary.totalTests)} beobachteten A/B-Tests
                    endeten mit einer klaren Variante, gewählt von den Zuschauern per Klick
                    {ab.summary.medianDurationHours != null
                      ? `, im Median nach ${Math.round(ab.summary.medianDurationHours)}\u00a0Std.`
                      : "."}
                  </>
                }
              />
            )}
            {changes && (
              <RecipeStep
                n={changes.summary.titleChanges}
                instruction="Ändere den Titel früh, wenn ein Video nicht zündet."
                stat={changes.summary.medianAgeDays != null ? `${Math.round(changes.summary.medianAgeDays)}\u00a0Tage` : undefined}
                statSub="Median-Alter"
                evidence={
                  <>
                    {fmtNum(changes.summary.titleChanges)} Titeländerungen nach Upload beobachtet
                    {changes.summary.medianAgeDays != null
                      ? `, im Median ${Math.round(changes.summary.medianAgeDays)} Tage nach Veröffentlichung.`
                      : "."}
                  </>
                }
              />
            )}
          </div>
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>{NOTE}</p>
        </section>
      )}

      {/* ===== 6. Sprechstil ===== */}
      {trans && trans.overall && (
        <section className="k-card">
          <div className="k-card-h"><span>6 · Sprechstil</span></div>
          <div className="k-recipe">
            <RecipeStep
              n={speedN}
              instruction={wpmInstr || `Sprechtempo: rund ${fmtNum(trans.overall.medianWpm)} Wörter pro Minute.`}
              stat={speedGain != null ? signedPct(speedGain) : undefined}
              statSub="schneller → Aufrufe"
              tone={fasterIsBetter ? "good" : "bad"}
              evidence={
                speed ? (
                  <>
                    Schneller redende Hälfte (ab {fmtNum(speed.thresholdWpm)} W/Min.): Median
                    {" "}{fmtShort(speed.fastMedianViews)} Aufrufe vs. {fmtShort(speed.slowMedianViews)} der
                    langsameren. Median-Tempo {fmtNum(trans.overall.medianWpm)} W/Min.
                  </>
                ) : (
                  <>Median-Tempo {fmtNum(trans.overall.medianWpm)} Wörter pro Minute.</>
                )
              }
            />
            {fillCorr && (
              <RecipeStep
                n={fillCorr.n}
                instruction={`Halte Füllwörter niedrig, unter etwa${fmtRate(trans.overall.medianFillerPer100)} je 100 Wörter.`}
                stat={`ρ ${rho(fillCorr.spearman)}`}
                tone={fillCorr.spearman <= 0 ? "good" : "bad"}
                evidence={
                  <>
                    „äh“, „halt“, „quasi“ &amp; Co. ↔ Aufrufe: Spearman ρ = {rho(fillCorr.spearman)}.
                    Median {fmtRate(trans.overall.medianFillerPer100)} Füllwörter je 100 Wörter.
                  </>
                }
              />
            )}
            {richCorr && Math.abs(richCorr.spearman) >= 0.05 && (
              <RecipeStep
                n={richCorr.n}
                instruction={
                  richCorr.spearman >= 0
                    ? "Halte den Wortschatz abwechslungsreich."
                    : "Bleib sprachlich einfach und zugänglich."
                }
                stat={`ρ ${rho(richCorr.spearman)}`}
                tone={richCorr.spearman >= 0 ? "good" : "bad"}
                evidence={<>Wortschatz-Reichtum ↔ Aufrufe: Spearman ρ = {rho(richCorr.spearman)}.</>}
              />
            )}
          </div>
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>{NOTE}</p>
        </section>
      )}

      {/* ===== 7. Upload-Timing ===== */}
      {(engage || stats) && (
        <section className="k-card">
          <div className="k-card-h"><span>7 · Upload-Timing</span></div>
          <div className="k-recipe">
            {bestCell && engage && (
              <RecipeStep
                n={engage.sampledIntervals}
                instruction={`Triff das aktivste Fenster: ${DOW[bestCell.dow - 1]} gegen ${String(bestCell.hour).padStart(2, "0")} Uhr.`}
                stat={`${String(bestCell.hour).padStart(2, "0")}\u00a0Uhr`}
                statSub={DOW[bestCell.dow - 1]}
                tone="accent"
                evidence={
                  <>
                    Der größte Aufruf-Zuwachs zwischen zwei Messungen fiel auf {DOW[bestCell.dow - 1]} um
                    {" "}{String(bestCell.hour).padStart(2, "0")}&nbsp;Uhr (Europe/Berlin), über
                    {" "}{fmtShort(engage.totalViews)} gemessene Aufrufe.
                  </>
                }
              />
            )}
            {usuc && bestUsDow && bestUsBlock && (
              <RecipeStep
                n={usuc.n}
                instruction={
                  usTimingMatters
                    ? `Lade ${DOW[bestUsDow.key - 1]} ${BLOCKS[bestUsBlock.key]} hoch. Dann schneiden Videos im eigenen Kanal am besten ab.`
                    : "Häng dich nicht an der Uhrzeit auf. Der Inhalt zählt mehr als das Timing."
                }
                stat={`Ø ${Math.round(bestUsDow.score)}.`}
                statSub="Kanal-Perzentil"
                tone={usTimingMatters ? "good" : undefined}
                evidence={
                  <>
                    Erfolg = Aufruf-Perzentil im eigenen Kanal und Upload-Jahr (50 = Kanal-Median).
                    Bester Tag: {DOW[bestUsDow.key - 1]} (Ø {Math.round(bestUsDow.score)}., {fmtNum(bestUsDow.n)} Videos) ·
                    beste Tageszeit: {BLOCKS[bestUsBlock.key]} {BLOCK_HOURS[bestUsBlock.key]}&nbsp;Uhr
                    (Ø {Math.round(bestUsBlock.score)}.)
                    {usSpread != null
                      ? ` · Spanne zwischen bestem und schwächstem Tag: ${Math.round(usSpread)} Punkte.`
                      : "."}
                  </>
                }
              />
            )}
            {weekdayPct != null && stats && (
              <RecipeStep
                n={stats.publishingDetail.n}
                instruction="Veröffentliche werktags, nicht am Wochenende."
                stat={fmtPct(weekdayPct)}
                statSub="werktags"
                evidence={
                  <>
                    {fmtPct(weekdayPct)} aller Uploads liegen werktags, nur
                    {" "}{fmtPct(stats.publishingDetail.weekendPct)} am Wochenende.
                  </>
                }
              />
            )}
            {gapDays != null && stats && (
              <RecipeStep
                n={stats.publishingDetail.n}
                instruction={`Bleib im Takt: etwa alle${fmtRate(gapDays)} Tage ein Video.`}
                stat={`${fmtRate(gapDays)}\u00a0Tage`}
                statSub="Median-Abstand"
                evidence={<>Typischer Abstand zwischen zwei Uploads eines Kanals: {fmtRate(gapDays)} Tage (Median).</>}
              />
            )}
          </div>
          {viewCells.some((c) => c.count > 0) && (
            <>
              <div className="k-sub-h">Wann die Zuschauer aktiv sind</div>
              <ActivityGrid
                cells={viewCells}
                dowBase={1}
                caption="Aufruf-Zuwachs nach Wochentag × Stunde (Europe/Berlin). Dunkler = mehr."
              />
            </>
          )}
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>{NOTE}</p>
        </section>
      )}

      {/* ===== 8. Die erste Stunde ===== */}
      {half && (
        <section className="k-card">
          <div className="k-card-h"><span>8 · Die erste Stunde</span></div>
          <div className="k-recipe">
            <RecipeStep
              n={half.n}
              instruction="Mobilisiere früh. Der erste Tag entscheidet über den Großteil der Woche."
              stat={day1 != null ? pct(day1) : undefined}
              statSub="schon an Tag 1"
              tone="accent"
              evidence={
                <>
                  Im Median holt ein Video {day1 != null ? pct(day1) : "–"} seiner Woche-1-Aufrufe schon am
                  ersten Tag; nach einer Woche sind {week1 != null ? pct(week1) : "–"} erreicht.
                </>
              }
            />
          </div>
          <StatGrid>
            <BigStat value={day1 != null ? pct(day1) : "–"} label="der Woche-1-Aufrufe an Tag 1" tone="accent" />
            <BigStat value={week1 != null ? pct(week1) : "–"} label="der Aufrufe in Woche 1" />
            <BigStat
              value={`${Math.round(half.overall.medianHalfLifeH)}\u00a0Std.`}
              label="Halbwertszeit (Median)"
              context="Bis ein Video die Hälfte seines Tempos verliert."
            />
          </StatGrid>
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>{NOTE}</p>
        </section>
      )}

      {/* ===== 9. Monetarisierung ===== */}
      {sponsors && (lift || topPlacement) && (
        <section className="k-card">
          <div className="k-card-h"><span>9 · Monetarisierung ohne Reichweitenverlust</span></div>
          <div className="k-recipe">
            {lift && (
              <RecipeStep
                n={liftN}
                instruction={
                  liftGain != null && liftGain > -0.1
                    ? "Sponsoring kostet kaum Reichweite. Trau dich, Deals anzunehmen."
                    : "Setz Sponsoring dosiert ein. Gesponserte Videos liegen hier niedriger."
                }
                stat={liftGain != null ? signedPct(liftGain) : undefined}
                statSub="gesponsert vs. nicht"
                tone={liftGain != null && liftGain >= -0.1 ? "good" : "bad"}
                evidence={
                  <>
                    Gesponserte Videos: Median {fmtShort(lift.sponsoredMedianViews)} Aufrufe
                    ({fmtNum(lift.sponsoredN)} Videos) · ohne Sponsor: {fmtShort(lift.nonSponsoredMedianViews)}
                    ({fmtNum(lift.nonSponsoredN)}). {fmtPct(sponsors.totals.sponsoredPct)} aller
                    ausgewerteten Videos sind gesponsert.
                  </>
                }
              />
            )}
            {topPlacement && (
              <RecipeStep
                n={placementN}
                instruction={`Platziere die Werbung dort, wo die Szene es tut: ${PLACEMENT_DE[topPlacement.placement] ?? topPlacement.placement}.`}
                stat={fmtNum(topPlacement.count)}
                statSub="Ad-Reads"
                evidence={
                  <>
                    Häufigste Platzierung: {PLACEMENT_DE[topPlacement.placement] ?? topPlacement.placement}
                    {" "}({fmtNum(topPlacement.count)} Ad-Reads, Ø {topPlacement.avgSeconds}&nbsp;Sek.).
                  </>
                }
              />
            )}
          </div>
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>{NOTE}</p>
        </section>
      )}

      {/* ===== 10. Community ===== */}
      {comments && (
        <section className="k-card">
          <div className="k-card-h"><span>10 · Community</span></div>
          <div className="k-recipe">
            {positivePct != null && sentN != null && (
              <RecipeStep
                n={sentN}
                instruction="Pfleg eine positive Community. Hier ist sie die Norm."
                stat={fmtPct(positivePct)}
                statSub="positiv"
                tone="good"
                evidence={
                  <>
                    Automatische Tonanalyse über {fmtShort(sentN)} Kommentare: {fmtPct(positivePct)} positiv,
                    {" "}{fmtPct(comments.corpusSentiment.negativePct)} negativ.
                  </>
                }
              />
            )}
            {creatorReplies != null && totalComments != null && (
              <RecipeStep
                n={totalComments}
                instruction="Beantworte Fragen und greif Wünsche aus den Kommentaren auf."
                stat={fmtShort(creatorReplies)}
                statSub="Creator-Antworten"
                evidence={
                  <>
                    {fmtShort(creatorReplies)} direkte Creator-Antworten unter {fmtShort(totalComments)} erfassten
                    Kommentaren. Häufigste Anliegen:{" "}
                    {topIntents.map((i) => i.label).join(", ") || "–"}.
                  </>
                }
              />
            )}
            {ce && heartLift != null && heartN != null && (
              <RecipeStep
                n={heartN}
                instruction={
                  heartLift > 0
                    ? "Herz gute Kommentare. Geherzte Videos haben die lebhafteren Kommentarspalten."
                    : "Herzen allein macht die Kommentarspalte nicht voller."
                }
                stat={signedPct(heartLift)}
                statSub="Kommentare / 1.000 Aufrufe"
                tone={heartLift > 0 ? "good" : undefined}
                evidence={
                  <>
                    Videos mit mindestens einem Creator-Herz: Median{" "}
                    {fmtRate(ce.hearted.active.medianCommentsPer1k)} Kommentare je 1.000 Aufrufe
                    ({fmtNum(ce.hearted.active.nVideos)} Videos) · ohne Herz:{" "}
                    {fmtRate(ce.hearted.passive.medianCommentsPer1k)} ({fmtNum(ce.hearted.passive.nVideos)}).
                    {replyLift != null
                      ? ` Antwortet der Creator selbst: ${signedPct(replyLift)}.`
                      : ""}{" "}
                    Henne-Ei: lebhafte Spalten laden auch eher zum Herzen ein.
                  </>
                }
              />
            )}
          </div>
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>{NOTE}</p>
        </section>
      )}

      {/* ===== Der Bauplan (Konzept) ===== */}
      {spec.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Der Bauplan</span></div>
          <p className="k-card-note">
            Das Rezept zu einem Steckbrief verdichtet: die belegten Stellschrauben als ein konkretes
            Kanal-Konzept. Jede Zelle ist eine oben hergeleitete Zahl.
          </p>
          <StatGrid>
            {spec.map((s, i) => (
              <BigStat key={i} value={s.value} label={s.label} context={s.sub} />
            ))}
          </StatGrid>
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>{NOTE}</p>
        </section>
      )}

      {/* ===== Video-Ideen nach Format ===== */}
      {ideaCount > 0 && (
        <section className="k-card">
          <div className="k-card-h">
            <span>Video-Ideen nach Format</span>
            <span className="k-card-note" style={{ margin: 0 }}>{fmtNum(ideaCount)} Vorschläge · {fmtNum(groups.length)} Formate</span>
          </div>
          <p className="k-card-note">
            Konkrete, machbare Vorschläge für jedes Format: Tutorials, Shorts, kurze und lange Videos,
            Unterhaltung. Keine Statistik, sondern die bewährten Format-Hebel auf die gerade steigenden
            Themen, die meistbesprochenen Produkte und das gelegt, was die Community in den Kommentaren
            wirklich nachfragt. Jede Idee nennt die Zahlen, die sie motivieren.
          </p>
          {groups.map((g) => (
            <div key={g.format}>
              <div className="k-sub-h">
                <span>{g.format}</span>
                <span style={{ fontWeight: 400 }}>{g.blurb}</span>
              </div>
              <div className="k-recipe">
                {g.ideas.map((idea, i) => (
                  <div className="k-recipe-step" key={i}>
                    <div className="k-recipe-main">
                      <div className="k-recipe-instruction">{idea.title}</div>
                      <div className="k-recipe-evidence">{idea.evidence}</div>
                    </div>
                    <div className="k-recipe-stat">
                      <span
                        className="k-recipe-stat-v"
                        style={{ color: idea.tone === "good" ? "var(--good)" : "var(--primary-color)", fontSize: 20 }}
                      >
                        {idea.stat}
                      </span>
                      <span className="k-recipe-stat-l">{idea.statSub}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {bestCell && (
            <p className="k-card-note" style={{ margin: "14px 0 0" }}>
              Und immer im stärksten Fenster veröffentlichen: {DOW[bestCell.dow - 1]} gegen
              {" "}{String(bestCell.hour).padStart(2, "0")} Uhr.
            </p>
          )}
        </section>
      )}

      {/* ===== Checkliste ===== */}
      {checklist.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Die Checkliste</span></div>
          <p className="k-card-note">
            Das ganze Rezept auf einen Blick: jede Zeile eine belegte Anweisung mit ihrer Kennzahl.
            Nur Schritte mit n ≥ 30 stehen hier.
          </p>
          <div className="k-recipe-checklist">
            {checklist.map((c, i) => (
              <RecipeCheck key={i} instruction={c.instruction} number={c.number} />
            ))}
          </div>
        </section>
      )}

      {!stats && !thumb && !trans && !half && !comments && (
        <section className="k-card">
          <div className="k-card-h"><span>Das Rezept</span></div>
          <p className="k-empty">
            Die Auswertungen sind gerade nicht verfügbar. Bitte in ein paar Minuten neu laden.
          </p>
        </section>
      )}
    </div>
  );
}
