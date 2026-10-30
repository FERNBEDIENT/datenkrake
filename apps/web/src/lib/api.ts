const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Transient connection failures worth retrying (real HTTP 4xx/5xx surface
// immediately): a dropped keep-alive socket (UND_ERR_SOCKET/ECONNRESET), or the
// API briefly unreachable (ECONNREFUSED) — which happens constantly in local dev
// because `tsx watch` restarts the API on every save (~1-2s with no listener),
// and in prod during a container recreate. Backoff totals ~3.4s to ride those out.
const RETRY_CODES = new Set(["UND_ERR_SOCKET", "ECONNRESET", "ECONNREFUSED"]);
const RETRY_BACKOFF_MS = [100, 250, 500, 1000, 1500];

async function get<T>(path: string): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= RETRY_BACKOFF_MS.length; attempt++) {
    try {
      const res = await fetch(`${API}${path}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`api ${path} -> ${res.status}`);
      return res.json() as Promise<T>;
    } catch (err) {
      lastErr = err;
      const code = (err as { cause?: { code?: string } })?.cause?.code;
      if (!code || !RETRY_CODES.has(code)) throw err; // real HTTP error → surface now
      if (attempt < RETRY_BACKOFF_MS.length) await sleep(RETRY_BACKOFF_MS[attempt]!);
    }
  }
  throw lastErr;
}

export type ChannelRow = {
  id: string;
  handle: string | null;
  title: string | null;
  avatar_path: string | null;
  subscribers: number | null;
  total_views: number | null;
  video_count: number | null;
  tracked_videos: number;
  // Hidden from the kiosk (kiosk_channel_config). The dashboard still lists the
  // channel and only marks it; the kiosk filters on this — see lib/kioskChannels.
  hidden: boolean;
};

export type VideoRow = {
  id: string;
  title: string | null;
  published_at: string | null;
  duration_s: number | null;
  is_short: boolean | null;
  tier: string;
  views: number | null;
  views_recent: number | null;
  views_gained: number | null;
  likes_gained: number | null;
  variant_count: number;
  thumb_count: number;
  has_ai: boolean;
  is_sponsored: boolean;
  sponsor_name: string | null;
  comment_badges: CommentBadgeItem[] | null;
};

/** A thumbnail badge from the comment signals; level 2 = top 5 % of all videos. */
export type CommentBadgeItem = { key: string; level: number };

export type CommentSignalExample = { id: string; author: string | null; text: string; likes: number; isReply: boolean };

export type CommentSignalsResp =
  | { status: "not_ready" }
  | {
      status: "ok";
      generatedAt: string;
      data: {
        labelled: number;
        creatorComments: number;
        kinds: Record<string, number>;
        questions: number;
        openQuestions: number;
        answeredByCreator: number;
        answeredByCommunity: number;
        positive: number;
        negative: number;
        sentimentMean: number;
        rude: number;
        hate: number;
        adComments: number;
        adSentiment: number | null;
        brands: Array<{ name: string; n: number }>;
        products: Array<{ name: string; n: number }>;
        moments: Array<{ t: number; n: number }>;
        scores: Record<string, { value: number; rank: number }>;
        badges: Array<CommentBadgeItem & { value: number; rank: number }>;
      };
      examples: Record<string, CommentSignalExample[]>;
    };

export type Channel = {
  id: string;
  handle: string | null;
  title: string | null;
  description: string | null;
  avatarPath: string | null;
  bannerPath: string | null;
};

export type Title = {
  id: number;
  videoId: string;
  title: string;
  isCanonical: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
  observationN: number;
};

export type Thumb = {
  id: number;
  videoId: string;
  width: number | null;
  height: number | null;
  bytes: number | null;
  storagePath: string;
  customSlot: number | null;
  firstSeenAt: string;
  lastSeenAt: string;
  observationN: number;
};

export type Variant = {
  id: number;
  videoId: string;
  titleId: number;
  thumbnailId: number;
  customSlot: number | null;
  firstSeenAt: string;
  lastSeenAt: string;
  observationN: number;
};

export type Stat = {
  videoId: string;
  observedAt: string;
  views: number | null;
  likes: number | null;
  comments: number | null;
};

export type Video = {
  id: string;
  channelId: string;
  publishedAt: string | null;
  durationS: number | null;
  isShort: boolean | null;
  searchQuery: string | null;
  tier: string;
  firstSeenAt: string;
  lastPolledAt: string | null;
};

export type Change = {
  kind: "title" | "thumbnail";
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  detail: string;
  first_seen_at: string;
};

// Activity feed for the kiosk notification drawer: new videos plus title/thumbnail
// changes that happened AFTER upload (the original baseline is excluded server-side).
export type ActivityKind = "video" | "title" | "thumbnail";
export type Activity = {
  kind: ActivityKind;
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  detail: string;
  first_seen_at: string;
};

export type TranscriptResp =
  | { status: "not_fetched" }
  | { status: "unavailable" }
  | {
      status: "ok";
      lang: string | null;
      isGenerated: boolean | null;
      isTranslated: boolean | null;
      fetchedAt: string;
      segments: { text: string; start: number; duration: number }[];
    };

export type VideoAnalysisResp =
  | { status: "not_ready" }
  | { status: "ok"; generatedAt: string; data: VideoAnalysisData };

export type ChannelAnalysisResp =
  | { status: "not_ready" }
  | { status: "ok"; generatedAt: string; data: ChannelAnalysisData };

// "Most replayed" heatmap. `score` is YouTube's normalised replay intensity (0…1).
export type HeatmapMarker = { startMs: number; durationMs: number; score: number };
// An ad/sponsor segment for one video. `endMs` is null for a transcript point marker;
// `source` is "sponsorblock" (exact range) or "transcript" (fuzzy phrase start).
export type AdSegment = {
  startMs: number;
  endMs: number | null;
  category: string;
  source: "sponsorblock" | "transcript";
};
export type VideoHeatmapResp =
  | { status: "not_ready" }
  | { status: "ok"; capturedAt: string; durationMs: number | null; markers: HeatmapMarker[]; adSegments: AdSegment[] };

// A channel community post — text, image(s), poll/quiz, and/or an attached video.
export type PostPollChoice = { text: string; imageUrl: string | null };
export type ChannelPost = {
  id: string;
  text: string | null;
  publishedText: string | null;
  votesText: string | null;
  images: string[];
  poll: { choices: PostPollChoice[]; totalVotesText: string | null } | null;
  video: { id: string; title: string | null; thumbnailUrl: string | null } | null;
};
export type ChannelPostsResp = { posts: ChannelPost[] };

// "Music in this video": the songs YouTube credits, each linking to the official track.
export type MusicTrack = {
  title: string;
  artist: string | null;
  album: string | null;
  videoId: string | null;
  coverUrl: string | null;
};
export type VideoMusicResp =
  | { status: "not_ready" }
  | { status: "ok"; capturedAt: string; tracks: MusicTrack[] };

// Scrubber storyboard: sprite-sheet URLs (under /thumbs) + the grid geometry needed
// to slice them into individual frames (`intervalMs` apart) in the UI.
export type VideoStoryboardResp =
  | { status: "not_ready" }
  | {
      status: "ok";
      level: number;
      frameWidth: number;
      frameHeight: number;
      cols: number;
      rows: number;
      intervalMs: number;
      totalFrames: number;
      sheets: string[];
    };

// ---- channel content rollup (mirrors apps/api/src/channel-content.ts) ----
export type ChannelContentVideo = {
  videoId: string;
  title: string | null;
  views: number | null;
  durationMs: number;
  hookScore: number;
  endScore: number;
  peakPos: number;
  peakMs: number;
  shape: "hook" | "even" | "end" | "mixed";
  spark: number[];
};
export type ChannelContentResp =
  | { status: "not_ready" }
  | {
      status: "ok";
      generatedAt: string;
      heatmap: {
        videos: number;
        avgHookScore: number | null;
        avgEndScore: number | null;
        avgCurve: number[];
        peakDistribution: { label: string; value: number }[];
        topByHook: ChannelContentVideo[];
        hasShorts: boolean;
        adSegments: {
          videos: number;
          sponsorblockVideos: number;
          transcriptVideos: number;
          density: number[];
          peakPos: number;
          peakShare: number;
        } | null;
        sponsorReplay: {
          videos: number;
          events: number;
          startFrac: number;
          endFrac: number;
          curve: number[];
          coverage: number[];
          medianDurS: number | null;
          beforeAvg: number;
          insideAvg: number;
        } | null;
      } | null;
      music: {
        creditedVideos: number;
        topArtists: { artist: string; videos: number }[];
        topTracks: { title: string; artist: string | null; videos: number }[];
      } | null;
      storyboards: number;
    };

export type CtaStats = {
  subscribe: number;
  like: number;
  comment: number;
  bell: number;
  share: number;
  link: number;
  total: number;
};

export type PronounStats = {
  ich: number;
  du: number;
  wir: number;
  ihrPlural: number;
  siePolite: number;
  total: number;
  duToSieRatio: number | null;
};

export type VideoAnalysisData = {
  language: string | null;
  segmentCount: number;
  tokenCount: number;
  uniqueTokens: number;
  sentenceCount: number;
  durationSeconds: number;
  typeTokenRatio: number;
  wordsPerMinute: number | null;
  avgWordLength: number;
  avgSentenceLengthWords: number;
  fleschGerman: number | null;
  mtld: number;
  lexicalDensity: number;
  shannonEntropy: number;
  fillerCount: number;
  fillerRate: number;
  topFillers: Array<{ phrase: string; n: number }>;
  topUnigrams: Array<{ phrase: string; n: number }>;
  topBigrams: Array<{ phrase: string; n: number }>;
  topTrigrams: Array<{ phrase: string; n: number }>;
  topQuadgrams: Array<{ phrase: string; n: number }>;
  catchphrases: Array<{ phrase: string; n: number }>;
  coOccurrencePairs: Array<{ a: string; b: string; n: number }>;
  sentiment: { positive: number; negative: number; score: number; normalizedScore: number };
  sentimentPerMinute: number[];
  opener: string;
  closer: string;
  tokensPerMinute: number[];
  paceStats: { meanWpm: number; stdWpm: number; maxWpm: number; minWpm: number };
  pauseStats: {
    count: number;
    maxGapS: number;
    medianGapS: number;
    longestGaps: Array<{ atSecond: number; gapS: number }>;
  };
  sentenceLengthDistribution: { short: number; medium: number; long: number; veryLong: number };
  pronouns: PronounStats;
  questionMarks: number;
  questionTokens: number;
  questionDensityPer100Sent: number;
  ctas: CtaStats;
  sponsorMentionCount: number;
  sponsorSamples: Array<{ text: string; start: number }>;
  capitalizedUnique: number;
  capitalizedTotal: number;
  topCapitalized: Array<{ word: string; n: number }>;
  longCompoundCount: number;
  longestWords: Array<{ word: string; len: number }>;
  loanwordsCount: number;
  loanwordsRatio: number;
  loanwordsSample: string[];
  hapaxCount: number;
  hapaxRatio: number;
  hapaxSample: string[];
  numbersSpoken: number;
  pricesSpoken: number;
  percentSpoken: number;
};

export type ChannelAnalysisData = {
  videoCount: number;
  totalTokens: number;
  totalDurationSeconds: number;
  vocabularySize: number;
  avgFleschGerman: number | null;
  avgWordsPerMinute: number | null;
  avgFillerRate: number | null;
  avgSentimentScore: number | null;
  avgLexicalDensity: number | null;
  avgMtld: number | null;
  brandTokens: Array<{ token: string; videos: number; total: number }>;
  brandPhrases: Array<{ phrase: string; videos: number; total: number }>;
  fillerProfile: Array<{ filler: string; total: number; videos: number }>;
  distinctivePerVideo: Array<{ videoId: string; title: string | null; topPhrases: Array<{ phrase: string; score: number }> }>;
  pronounProfile: PronounStats;
  registerLabel: "very-informal-du" | "informal-du" | "mixed" | "formal-sie";
  ctaProfile: CtaStats;
  ctaPerVideo: number;
  sponsorVideoCount: number;
  sponsorVideos: Array<{ videoId: string; title: string | null; mentionCount: number }>;
  topCapitalizedEntities: Array<{ word: string; total: number; videos: number }>;
  topChannelCoOccurrence: Array<{ a: string; b: string; n: number }>;
  styleFingerprint: {
    pace: number;
    diversity: number;
    fillers: number;
    formality: number;
    sentimentTilt: number;
    questionDensity: number;
    englishMix: number;
  };
  vocabularyGrowth: Array<{ videoIndex: number; cumulativeUnique: number }>;
  hapaxLeaders: Array<{ videoId: string; title: string | null; hapaxCount: number; hapaxRatio: number }>;
  vocabConsistency: number;
  titleTranscriptOverlap: number;
  recentVsOldNewTokens: { recent: number; old: number; recentOnly: number; oldOnly: number };
  englishMixRatio: number;
  questionMarksTotal: number;
  questionMarksPerVideo: number;
};

export type Comment = {
  id: string;
  videoId: string;
  parentId: string | null;
  replyLevel: number;
  authorName: string | null;
  authorChannelId: string | null;
  authorIsCreator: boolean | null;
  authorIsVerified: boolean | null;
  text: string | null;
  likeCount: number | null;
  replyCount: number | null;
  isHearted: boolean | null;
  publishedTimeText: string | null;
  rankSnapshot: number | null;
  firstSeenAt: string;
  lastSeenAt: string;
  observationN: number;
};

export type CommentsResp =
  | { status: "not_fetched" }
  | { status: "disabled"; lastFetchedAt: string }
  | { status: "ok"; lastFetchedAt: string; totalFetched: number; comments: Comment[] };

export type IntentSignals = {
  purchaseIntent: number;
  productInquiry: number;
  contentRequest: number;
  howToQuestion: number;
  gratitude: number;
  disappointment: number;
  praise: number;
  correction: number;
  comparison: number;
  affiliation: number;
};

export type CommentSample = {
  id: string;
  author: string | null;
  text: string;
  likes: number;
  replies: number;
  isHearted: boolean;
};

export type VideoCommentsAnalysisData = {
  commentCount: number;
  topLevelCount: number;
  fetchedReplies: number;
  creatorReplies: number;
  totalTokens: number;
  uniqueTokens: number;
  avgLength: number;
  medianLength: number;
  uniqueAuthors: number;
  uniqueLoggedAuthorChannels: number;
  totalLikes: number;
  avgLikes: number;
  medianLikes: number;
  paretoTopDecilePctOfLikes: number;
  heartedCount: number;
  totalReplies: number;
  avgReplies: number;
  questionCount: number;
  questionRate: number;
  sentiment: { positive: number; negative: number; score: number; normalizedScore: number };
  positiveCount: number;
  negativeCount: number;
  neutralCount: number;
  intents: IntentSignals;
  intentRates: IntentSignals;
  topUnigrams: Array<{ phrase: string; n: number }>;
  topBigrams: Array<{ phrase: string; n: number }>;
  topTrigrams: Array<{ phrase: string; n: number }>;
  topEntities: Array<{ word: string; n: number }>;
  topEmojis: Array<{ emoji: string; n: number }>;
  topMentions: Array<{ handle: string; n: number }>;
  urlCount: number;
  coOccurrencePairs: Array<{ a: string; b: string; n: number }>;
  topByLikes: CommentSample[];
  topByReplies: CommentSample[];
  topQuestions: CommentSample[];
  topAuthorsByCount: Array<{ author: string; count: number }>;
};

export type VideoCommentsAnalysisResp =
  | { status: "not_ready" }
  | { status: "ok"; generatedAt: string; data: VideoCommentsAnalysisData };

// ---- LLM (Claude) analysis (mirrors packages/analysis/src/llm.ts) ----
export type LlmProduct = {
  name: string;
  brand: string;
  category: string;
  context: string;
  source: "video" | "comments" | "both";
};

export type LlmVideoAnalysisData = {
  summary: string;
  topics: string[];
  keyTakeaways: string[];
  notableClaims: string[];
  targetAudience: string;
  videoTone: string;
  products: LlmProduct[];
  description: {
    links: string[];
    sponsors: string[];
    affiliateOrDiscountCodes: string[];
    callsToAction: string[];
  };
  comments: {
    overallSentiment: "very positive" | "positive" | "mixed" | "negative" | "very negative";
    themes: string[];
    commonQuestions: string[];
    praise: string[];
    criticism: string[];
    standoutComments: string[];
    videoRequests: string[];
  };
  crossSource: {
    unansweredQuestions: string[];
    contradictions: string[];
  };
};

export type LlmVideoAnalysisResp =
  | { status: "not_ready" }
  | { status: "ok"; generatedAt: string; model: string | null; data: LlmVideoAnalysisData };

export type LlmProductAgg = { name: string; brand: string; category: string; mentions: number; videos: number };

export type LlmChannelSummaryResp =
  | { status: "not_ready" }
  | {
      status: "ok";
      analyzedVideos: number;
      products: LlmProductAgg[];
      questions: Array<{ video_id: string; video_title: string | null; question: string }>;
    };

export type LlmTrendsResp =
  | { status: "not_ready" }
  | {
      status: "ok";
      analyzedVideos: number;
      products: LlmProductAgg[];
      categories: Array<{ category: string; mentions: number }>;
    };

export type ChannelCommentsAnalysisData = {
  videoCount: number;
  videosWithComments: number;
  totalComments: number;
  avgCommentsPerVideo: number;
  totalLikes: number;
  heartedCount: number;
  fetchedReplies: number;
  creatorReplies: number;
  uniqueCommenters: number;
  // True number of superfans (authors who commented on ≥2 of the channel's videos).
  // May be undefined on analyses generated before this field existed; fall back to
  // topSuperfans.length in that case. topSuperfans itself is only a top-15 preview.
  superfanCount?: number;
  superfanMinVideos?: number;
  topSuperfans: Array<{ author: string; channelId: string | null; videos: number; comments: number; totalLikes: number }>;
  topBrandPhrases: Array<{ phrase: string; videos: number; total: number }>;
  topEntities: Array<{ word: string; videos: number; total: number }>;
  topEmojis: Array<{ emoji: string; n: number }>;
  topMentions: Array<{ handle: string; n: number }>;
  intentsTotal: IntentSignals;
  intentsRatePer100: IntentSignals;
  questionRate: number;
  positivePct: number;
  negativePct: number;
  topLikedComments: Array<{ videoId: string; videoTitle: string | null; author: string | null; text: string; likes: number; isHearted: boolean }>;
  videosByComments: Array<{ videoId: string; title: string | null; count: number }>;
  videosByQuestions: Array<{ videoId: string; title: string | null; questionCount: number; questionRate: number }>;
  videosByPraise: Array<{ videoId: string; title: string | null; praiseCount: number }>;
  videosByCritique: Array<{ videoId: string; title: string | null; critiqueCount: number }>;
  videosByPurchase: Array<{ videoId: string; title: string | null; purchaseSignals: number }>;
};

export type ChannelCommentsAnalysisResp =
  | { status: "not_ready" }
  | { status: "ok"; generatedAt: string; data: ChannelCommentsAnalysisData };

export type Superfan = {
  authorChannelId: string;
  authorName: string | null;
  comments: number;
  videos: number;
  totalLikes: number;
  hearted: number;
  avgLikes: number;
  firstSeen: string;
  lastSeen: string;
};

export type ChannelSuperfansResp = {
  channelId: string;
  superfanCount: number;
  // Per-channel threshold actually applied: a superfan commented on ≥ minVideos of
  // the channel's captured videos (minShare of capturedVideos, floor 2).
  minVideos: number;
  minShare: number;
  capturedVideos: number;
  totalComments: number;
  totalLikes: number;
  channelTotalComments: number;
  commentShare: number;
  gini: number;
  lorenz: Array<{ p: number; q: number }>;
  superfans: Superfan[];
};

export type SuperfanComment = {
  id: string;
  videoId: string;
  videoTitle: string | null;
  text: string;
  likes: number;
  replies: number;
  isHearted: boolean;
  replyLevel: number;
  postedAt: string | null;
};

export type SuperfanDetailResp =
  | { status: "not_found" }
  | {
      status: "ok";
      channelId: string;
      author: {
        authorChannelId: string;
        authorName: string | null;
        comments: number;
        videos: number;
        totalLikes: number;
        avgLikes: number;
        hearted: number;
        firstSeen: string;
        lastSeen: string;
        positivePct: number;
        negativePct: number;
      };
      byVideo: Array<{ videoId: string; title: string | null; count: number; likes: number }>;
      monthly: Array<{ month: string; count: number }>;
      comments: SuperfanComment[];
    };

export type StatsLorenzPoint = { p: number; q: number };
export type StatsParetoSlice = { topPct: number; shareOfTotal: number; count: number };
export type StatsBenfordDigit = { digit: number; observed: number; observedShare: number; expectedShare: number };
export type StatsSpearmanPair = { a: string; b: string; rho: number; n: number };
export type StatsChannelDist = { channelId: string; title: string | null; videos: number; share: number };
export type StatsZipfTop = { rank: number; freq: number; word: string };
export type StatsHeapsPoint = { tokens: number; unique: number };
export type StatsHistBin = { binStart: number; binEnd: number; count: number };
export type StatsCcdfPoint = { x: number; share: number };
export type StatsHeatCell = { dow: number; hour: number; count: number };
export type PublishingDetail = {
  n: number;
  halfHourHeatmap: { dow: number; slot: number; count: number }[];
  byYear: { year: number; n: number; avgHour: number; stdHours: number }[];
  monthly: { month: string; count: number }[];
  onHourPct: number;
  onQuarterPct: number;
  weekdayPct: number;
  weekendPct: number;
  medianGapDays: number | null;
  peakSlotDow: number;
  peakSlotSlot: number;
  fiveMinOfDay: number[];
  minuteOfHour: number[];
  dayOfMonth: number[];
  weekOfYear: number[];
  dayOfYear: number[];
};

export type PublishingPerChannel = {
  channels: { id: string; title: string | null; n: number }[];
  fiveMinOfDay: number[][];
  minuteOfHour: number[][];
  dayOfMonth: number[][];
  weekOfYear: number[][];
  dayOfYear: number[][];
};
export type StatsScatterVD = { views: number; duration: number; isShort: boolean };
export type StatsScatterVL = { views: number; likes: number };
export type StatsScatterMD = { mtld: number; duration: number };
export type OverallStats = {
  generatedAt: string;
  totals: { channels: number; videos: number; transcripts: number; transcriptsWithText: number; analyzedVideos: number; comments: number; totalViews: number; totalDurationSeconds: number };
  views: {
    n: number; median: number; p90: number; max: number; gini: number;
    lorenz: StatsLorenzPoint[];
    pareto: StatsParetoSlice[];
    benford: { digits: StatsBenfordDigit[]; n: number; chiSquare: number };
    hill: { alpha: number; xmin: number; n: number };
    medianLikesPerView: number;
    ccdf: StatsCcdfPoint[];
    histogram: StatsHistBin[];
  };
  zipf: { exponent: number; r2: number; topN: StatsZipfTop[]; sampleSize: number };
  heaps: { beta: number; k: number; r2: number; points: StatsHeapsPoint[] };
  spearman: { pairs: StatsSpearmanPair[] };
  durations: { n: number; bimodalityCoefficient: number; skewness: number; excessKurtosis: number; meanS: number; medianS: number; stdS: number; histogram: StatsHistBin[] };
  channels: { entropy: number; entropyMax: number; entropyNormalized: number; distribution: StatsChannelDist[] };
  sentiment: { n: number; mean: number; median: number; positivePct: number; negativePct: number; histogram: StatsHistBin[] };
  publishing: { n: number; peakDow: number; peakHour: number; heatmap: StatsHeatCell[] };
  uploadDeviation: { n: number; peakDow: number; peakHour: number; heatmap: StatsHeatCell[] };
  publishingDetail: PublishingDetail;
  publishingPerChannel: PublishingPerChannel;
  scatter: {
    viewsVsDuration: StatsScatterVD[];
    viewsVsLikes: StatsScatterVL[];
    mtldVsDuration: StatsScatterMD[];
    viewsLikesFit: { slope: number; intercept: number; r2: number };
  };
  splomSamples: Array<{
    views: number | null;
    likes: number | null;
    comments: number | null;
    duration_s: number | null;
    wpm: number | null;
    mtld: number | null;
    sentiment: number | null;
    filler_rate: number | null;
  }>;
};

export type SearchScope = "all" | "comments" | "users" | "transcripts";

export type CommentHit = {
  id: string;
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  video_title: string | null;
  author_name: string | null;
  author_channel_id: string | null;
  reply_level: number;
  text: string | null;
  like_count: number | null;
  is_hearted: boolean | null;
  published_time_text: string | null;
  author_match: boolean;
};

export type TranscriptHit = {
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  video_title: string | null;
  lang: string | null;
  text: string;
  start_s: number;
};

export type SearchResult = {
  query: string;
  scope: SearchScope;
  comments: CommentHit[];
  transcripts: TranscriptHit[];
  truncated: { comments: boolean; transcripts: boolean };
};

export type EngagementTimingCell = {
  dow: number; // 1=Mon .. 7=Sun
  hour: number; // 0..23
  views: number;
  likes: number;
  intervals: number;
};

export type EngagementTiming = {
  generatedAt: string;
  windowDays: number;
  maxGapMinutes: number;
  sampledIntervals: number;
  totalViews: number;
  totalLikes: number;
  grid: EngagementTimingCell[];
};

// ---- upload success vs. time (mirrors apps/api/src/upload-success.ts) ----
export type UploadSuccessBucket = { key: number; n: number; score: number }; // score = mean percentile 0–100
export type UploadSuccessCell = { dow: number; block: number; n: number; score: number };
export type UploadSuccess = {
  generatedAt: string;
  n: number;
  channels: number;
  minPerGroup: number;
  baseline: number;
  byDow: UploadSuccessBucket[]; // dow 1..7
  byBlock: UploadSuccessBucket[]; // block 0..3 (Nacht/Vormittag/Nachmittag/Abend)
  grid: UploadSuccessCell[]; // dow × daypart
};

// ---- view half-life (mirrors apps/api/src/half-life.ts) ----
export type HalfLifeVideo = {
  videoId: string;
  title: string | null;
  channelId: string;
  channelTitle: string | null;
  halfLifeH: number;
  day1Share: number;
  refViews: number;
  refAgeDays: number;
};

export type HalfLifeChannel = {
  channelId: string;
  title: string | null;
  n: number;
  medianHalfLifeH: number;
  medianDay1Share: number;
  medianWeek1Share: number;
  curve: (number | null)[];
};

export type HalfLifeCurve = {
  videoId: string;
  title: string | null;
  channelId: string;
  channelTitle: string | null;
  halfLifeH: number;
  refViews: number;
  kind: "fast" | "slow" | null;
  curve: number[];
};

export type HalfLifeResp =
  | { status: "not_ready" }
  | {
      status: "ok";
      generatedAt: string;
      params: {
        refDays: number;
        minTrackDays: number;
        maxFirstSnapshotHours: number;
        minRefViews: number;
        minChannelVideos: number;
      };
      checkpointsH: number[];
      curveCheckpointsH: number[];
      overallCurve: (number | null)[];
      n: number;
      overall: { medianHalfLifeH: number; medianDay1Share: number; medianWeek1Share: number };
      channels: HalfLifeChannel[];
      curves: HalfLifeCurve[];
      fastest: HalfLifeVideo[];
      slowest: HalfLifeVideo[];
    };

export type HalfLifeOk = Extract<HalfLifeResp, { status: "ok" }>;

// ---- channel growth (mirrors apps/api/src/channel-growth.ts) ----
export type GrowthChannel = {
  id: string;
  title: string | null;
  spanDays: number;
  points: number;
  firstAt: string;
  lastAt: string;
  subsFirst: number | null;
  subsLast: number | null;
  subsDelta: number | null;
  subsPctTotal: number | null;
  subsPctPer30d: number | null;
  subsPerDay: number | null;
  viewsFirst: number | null;
  viewsLast: number | null;
  viewsDelta: number | null;
  viewsPerDay: number | null;
  viewsPctPer30d: number | null;
};
export type GrowthRaceLine = {
  id: string;
  title: string | null;
  subs: (number | null)[];
  views: (number | null)[];
};
export type ChannelGrowthResp =
  | { status: "not_ready" }
  | {
      status: "ok";
      generatedAt: string;
      minSpanDays: number;
      n: number;
      maxSpanDays: number;
      channels: GrowthChannel[];
      race: { dayOffsets: number[]; lines: GrowthRaceLine[] };
    };
export type ChannelGrowthOk = Extract<ChannelGrowthResp, { status: "ok" }>;

// ---- upload rhythm (mirrors apps/api/src/upload-rhythm.ts) ----
export type UploadRhythmChannel = {
  id: string;
  title: string | null;
  n: number;
  firstUpload: string | null;
  lastUpload: string | null;
  spanDays: number;
  uploadsPerWeek: number;
  uploadsPerMonth: number;
  medianGapDays: number | null;
  meanGapDays: number | null;
  gapCv: number | null;
  regularityScore: number;
  typicalHour: number;
  hourSpreadHours: number;
  scheduleScore: number;
  onHourPct: number;
  onQuarterPct: number;
  weekdayPct: number;
  weekendPct: number;
  topDow: number;
  topDowPct: number;
  heatmap: number[]; // length 168, index = (dow-1)*24 + hour
};

export type UploadRhythmPeriodKey = "3m" | "1y" | "3y" | "all";

export type UploadRhythm = {
  generatedAt: string;
  minUploads: number;
  periods: Record<UploadRhythmPeriodKey, UploadRhythmChannel[]>;
};

// ---- sponsors / monetization (mirrors apps/api/src/sponsors.ts) ----
export type ExampleVideo = {
  videoId: string;
  title: string | null;
  channelId: string;
  channelTitle: string | null;
  views: number;
};
export type SponsorProduct = { product: string; videos: number };
export type SponsorComment = {
  text: string;
  likes: number;
  videoId: string;
  videoTitle: string | null;
  channelTitle: string | null;
};
export type SponsorLlm = {
  score: number | null;
  reception: string | null;
  summary: string | null;
  verdict: string | null;
  netRecommendation: number | null;
  trustLevel: number | null;
  skepticismLevel: number | null;
  priceSentiment: string | null;
};
export type SponsorAgg = {
  sponsor: string;
  videos: number;
  channels: number;
  adReads: number;
  totalSeconds: number;
  products: SponsorProduct[];
  llm: SponsorLlm | null;
  positiveComments: SponsorComment[];
  negativeComments: SponsorComment[];
  examples: ExampleVideo[];
};
export type SponsorDiscountCode = {
  brand: string | null;
  code: string;
  type: string;
  detail: string | null;
  videoId: string;
  channelId: string;
  channelTitle: string | null;
  publishedAt: string | null;
};
export type SponsorPlacementBucket = { placement: string; count: number; avgSeconds: number };
export type SponsorChannelRate = {
  channelId: string;
  title: string | null;
  analyzed: number;
  sponsored: number;
  sponsoredPct: number;
  avgCommercialIntent: number;
};
export type SponsorSelfPromoBucket = { type: string; count: number; examples: ExampleVideo[] };
export type IntentBucket = {
  intent: number;
  videos: number;
  examples: ExampleVideo[];
};

export type SponsorsResp =
  | { status: "not_ready" }
  | {
      status: "ok";
      generatedAt: string;
      analyzedVideos: number;
      totals: {
        videosWithSponsor: number;
        sponsoredPct: number;
        adReads: number;
        totalAdSeconds: number;
        distinctSponsors: number;
        discountCodes: number;
        avgCommercialIntent: number;
      };
      viewLift: {
        sponsoredMedianViews: number;
        nonSponsoredMedianViews: number;
        sponsoredN: number;
        nonSponsoredN: number;
      } | null;
      topSponsors: SponsorAgg[];
      codes: SponsorDiscountCode[];
      placements: SponsorPlacementBucket[];
      perChannel: SponsorChannelRate[];
      selfPromo: SponsorSelfPromoBucket[];
      commercialIntentHistogram: IntentBucket[];
    };

// ---- sponsor deep-dive (mirrors apps/api/src/sponsor-insights.ts +
// packages/analysis/src/llm-sponsor.ts) ----
export type SponsorInsightData = {
  overallScore: number;
  summary: string;
  community: {
    overallReception: "very positive" | "positive" | "mixed" | "negative" | "very negative";
    sentimentSplit: { positive: number; neutral: number; negative: number };
    trustLevel: number;
    skepticismLevel: number;
    netRecommendation: number;
    priceSentiment: "too-expensive" | "fair" | "cheap" | "mixed" | "not-discussed";
    praise: string[];
    complaints: string[];
    qualityIssues: string[];
    commonQuestions: string[];
    competitorsMentioned: string[];
    standoutComments: string[];
    controversy: boolean;
    controversyNote: string;
  };
  creator: {
    stance: "favorable" | "critical" | "neutral" | "mixed";
    disclosureQuality: "clear" | "vague" | "none";
    promotedProducts: string[];
    claimsMade: string[];
    typicalPlacement: "pre-roll" | "mid-roll" | "integrated" | "post-roll" | "mixed" | "unknown";
    recurringSponsor: boolean;
    adReadStyle: string;
  };
  audienceVsCreator: string;
  verdict: string;
};
export type SponsorInsight = {
  brand: string;
  videosAnalyzed: number;
  commentsAnalyzed: number;
  generatedAt: string;
  model: string | null;
  data: SponsorInsightData;
};
export type SponsorInsightsResp =
  | { status: "not_ready" }
  | { status: "ok"; generatedAt: string; sponsors: SponsorInsight[] };

// ---- politics (mirrors apps/api/src/politics.ts) ----
export type PoliticsExampleVideo = {
  videoId: string;
  title: string | null;
  channelId: string;
  channelTitle: string | null;
  views: number;
};
export type PoliticsLeanBucket = {
  lean: string;
  videos: number;
  examples: PoliticsExampleVideo[];
};
export type PoliticsTopicAgg = {
  topic: string;
  videos: number;
  channels: number;
  examples: PoliticsExampleVideo[];
};
export type PoliticsChannelRate = {
  channelId: string;
  title: string | null;
  analyzed: number;
  political: number;
  politicalPct: number;
  topLean: string | null;
};
export type PoliticsResp =
  | { status: "not_ready" }
  | {
      status: "ok";
      generatedAt: string;
      analyzedVideos: number;
      totals: {
        videosWithPolitics: number;
        politicalPct: number;
        distinctTopics: number;
      };
      leanDistribution: PoliticsLeanBucket[];
      topTopics: PoliticsTopicAgg[];
      perChannel: PoliticsChannelRate[];
    };

// ---- channel idea generator (mirrors packages/analysis/src/ideas.ts) ----
export type VideoIdea = {
  title: string;
  hook: string;
  format: string;
  basedOn: string;
  products: string[];
  suggestedSponsors: string[];
};
export type SponsorSuggestion = {
  sponsor: string;
  category: string;
  rationale: string;
  fit: "strong" | "medium" | "exploratory";
  returning: boolean;
};
export type VideoIdeasResult = {
  channelProfile: string;
  videoIdeas: VideoIdea[];
  sponsorSuggestions: SponsorSuggestion[];
};
export type VideoIdeasResp =
  | { status: "not_ready" }
  | { status: "error"; reason: string }
  | {
      status: "ok";
      generatedAt: string;
      model: string;
      analyzedVideos: number;
      basedOn: { recentVideos: number; products: number; pastSponsors: number; viewerRequests: number; openQuestions: number };
      result: VideoIdeasResult;
    };

// ---- thumbnail-colour barcode (mirrors apps/api/src/barcode.ts) ----
export type BarcodeStripe = {
  id: string;
  published_at: string;
  title: string | null;
  hex: string | null; // null = thumbnail not analyzed yet
};
export type ChannelBarcode = {
  generatedAt: string;
  total: number;
  colored: number;
  stripes: BarcodeStripe[];
};

// ---- title/thumbnail guessing game (mirrors /guess-variants in api/main.ts) ----
export type GuessVariant = {
  id: number;
  title: string;
  thumb: string; // storage_path; convert to a /thumbs/ URL on the client
  observationN: number;
  customSlot: number | null;
};
export type GuessRound = {
  videoId: string;
  videoTitle: string | null;
  channelTitle: string | null;
  channelAvatar: string | null; // channels.avatar_path; convert to a /thumbs/ URL on the client
  variants: GuessVariant[];
};
export type GuessResp = { rounds: GuessRound[] };

// ---- "Höher oder Tiefer" higher-lower chain (mirrors apps/api/src/view-duel.ts) ----
export type DuelVideo = {
  videoId: string;
  channelId: string;
  channelTitle: string | null;
  title: string | null;
  thumb: string | null; // storage_path; convert to a /thumbs/ URL on the client
  views: number;
  publishedAt: string;
};
export type ViewDuelResp = { videos: DuelVideo[] };

// ---- barcode quiz game ----
export type BarcodeQuizChannel = {
  id: string;
  title: string | null;
  avatarPath: string | null;
  colored: number; // count of thumbnails with analyzed colors
  colors: string[]; // hex color codes per video
  videos: number; // total video count
  firstYear: number | null; // year of first video
  lastYear: number | null; // year of last video
};

// ---- title quiz game (Welcher Titel gehört dazu?) ----
export type TitleQuizOption = {
  title: string;
  real: boolean; // true = this is the real title
};
export type TitleQuizRound = {
  videoId: string;
  thumb: string; // storage_path; convert to a /thumbs/ URL on the client
  publishedAt: string | null;
  channelTitle: string | null;
  options: TitleQuizOption[];
};
export type TitleQuizResp = { rounds: TitleQuizRound[] };

// ---- sponsor guessing game (mirrors apps/api/src/sponsor-quiz.ts) ----
export type SponsorQuizOption = {
  name: string;
  isCorrect: boolean;
};
export type SponsorQuizRound = {
  videoId: string;
  videoTitle: string | null;
  thumbnail: string | null; // storage_path; convert to a /thumbs/ URL on the client
  channelTitle: string | null;
  sponsors: SponsorQuizOption[];
};
export type SponsorQuizResp = { rounds: SponsorQuizRound[] };

// ---- sponsor quiz whitelist config (dashboard settings, mirrors /sponsor-config) ----
export type SponsorConfigItem = { name: string; enabled: boolean; videoCount: number };
export type SponsorConfigResp = { sponsors: SponsorConfigItem[] };

// ---- channel guessing game (Wessen Kanal?, mirrors apps/api/src/channel-quiz.ts) ----
export type ChannelQuizOption = {
  id: string;
  title: string;
  isCorrect: boolean;
};
export type ChannelQuizRound = {
  videoId: string;
  videoTitle: string | null;
  thumbnail: string | null; // storage_path; convert to a /thumbs/ URL on the client
  channels: ChannelQuizOption[];
};
export type ChannelQuizResp = { rounds: ChannelQuizRound[] };

// ---- comment guessing game (Top-Kommentar, mirrors apps/api/src/comment-quiz.ts) ----
export type CommentQuizOption = {
  id: string;
  author: string | null;
  text: string;
  likes: number;
  isHearted: boolean;
  isCreator: boolean;
  isCorrect: boolean;
};
export type CommentQuizRound = {
  videoId: string;
  videoTitle: string | null;
  channelTitle: string | null;
  thumbnail: string | null; // storage_path; convert to a /thumbs/ URL on the client
  options: CommentQuizOption[];
};
export type CommentQuizResp = { rounds: CommentQuizRound[] };

// ---- price guessing game (Preis-Alarm, mirrors apps/api/src/price-quiz.ts) ----
export type PriceQuizRound = {
  id: string;
  videoId: string;
  videoTitle: string | null;
  channelTitle: string | null;
  thumbnail: string | null; // storage_path; convert to a /thumbs/ URL on the client
  name: string;
  brand: string;
  category: string;
  priceEur: number;
};
export type PriceQuizResp = { rounds: PriceQuizRound[] };

// ---- Hype-Friedhof / status quiz (mirrors apps/api/src/status-quiz.ts) ----
export type StatusKey = "rumor" | "concept" | "announced" | "available" | "discontinued";
export type StatusQuizRound = {
  id: string;
  videoId: string;
  videoTitle: string | null;
  channelTitle: string | null;
  thumbnail: string | null; // storage_path; convert to a /thumbs/ URL on the client
  publishedAt: string | null;
  name: string;
  brand: string;
  category: string;
  context: string;
  status: StatusKey;
};
export type StatusQuizResp = { rounds: StatusQuizRound[] };

// ---- Verbindungen / Connections (mirrors apps/api/src/connections.ts) ----
export type ConnRank = 1 | 2 | 3 | 4; // 1 leicht, 2 mittel, 3 schwer, 4 "Nur Zahlen" (extra-hard)
export type ConnGroup = { label: string; words: string[] };
export type ConnPuzzle = { id: string; rank: ConnRank; groups: ConnGroup[]; tiles: string[] };
export type ConnectionsResp = { puzzles: ConnPuzzle[] };

// ---- Video-Börse / stock game (mirrors apps/api/src/stock-game.ts) ----
export type StockRound = {
  id: string;
  videoId: string;
  videoTitle: string | null;
  channelId: string;
  channelTitle: string | null;
  thumbnail: string | null; // storage_path; convert to a /thumbs/ URL on the client
  publishedAt: string | null;
  horizonDays: number;
  t: number[]; // sampled curve: age in hours (starts at 0)
  v: number[]; // sampled curve: cumulative views (starts at 0)
  decisionIdx: number;
  decisionAgeH: number;
  decisionViews: number;
  horizonViews: number;
  expectedRemaining: number; // median remaining-growth multiple at this decision age
};
export type StockGameResp = { rounds: StockRound[] };

// ---- A/B-test autopsies (mirrors apps/api/src/ab-tests.ts) ----
export type AbVariant = {
  thumbnailId: number;
  title: string;
  thumb: string; // storage_path; convert to a /thumbs/ URL on the client
  customSlot: number | null;
  observationN: number;
  sharePct: number;
  firstSeenAt: string;
  lastSeenAt: string;
  isWinner: boolean;
};
export type AbSparkPoint = { t: string; views: number };
export type AbTest = {
  videoId: string;
  channelId: string;
  channelTitle: string | null;
  videoTitle: string | null;
  publishedAt: string | null;
  status: "running" | "decided" | "faded";
  testStart: string;
  testEnd: string;
  durationHours: number;
  totalObservations: number;
  variants: AbVariant[];
  velocity: { beforeVph: number; afterVph: number; changePct: number } | null;
  spark: AbSparkPoint[] | null;
  sparkEndIdx: number | null;
};
export type AbTestsResp = {
  generatedAt: string;
  summary: {
    totalTests: number;
    running: number;
    decided: number;
    faded: number;
    medianDurationHours: number | null;
  };
  tests: AbTest[];
};

// ---- title/thumbnail change forensics (mirrors apps/api/src/video-changes.ts) ----
export type VideoChangeKind = "title" | "thumbnail" | "both";
export type VideoChange = {
  videoId: string;
  channelId: string;
  channelTitle: string | null;
  videoTitle: string | null;
  publishedAt: string | null;
  kind: VideoChangeKind;
  changedAt: string;
  discoveredAt: string;
  videoAgeDaysAtChange: number | null;
  oldTitle: string | null;
  newTitle: string | null;
  oldThumb: string | null; // storage_path; convert to a /thumbs/ URL on the client
  newThumb: string | null;
  velocity: { beforeVph: number; afterVph: number; changePct: number } | null;
  spark: AbSparkPoint[] | null;
  sparkEndIdx: number | null;
};
export type VideoChangesResp = {
  generatedAt: string;
  summary: {
    totalChanges: number;
    titleChanges: number;
    thumbnailChanges: number;
    bothChanges: number;
    medianAgeDays: number | null;
  };
  changes: VideoChange[];
};

// ---- kiosk channel visibility (dashboard settings page) ----
export type KioskChannelConfigItem = {
  id: string;
  title: string | null;
  handle: string | null;
  avatarPath: string | null;
  subscribers: number | null;
  trackedVideos: number;
  visible: boolean;
};
export type KioskChannelConfigResp = { channels: KioskChannelConfigItem[] };

export const api = {
  stats: () => get<OverallStats>("/stats"),
  engagementTiming: () => get<EngagementTiming>("/engagement-timing"),
  uploadSuccess: () => get<UploadSuccess>("/upload-success"),
  uploadRhythm: () => get<UploadRhythm>("/upload-rhythm"),
  halfLife: () => get<HalfLifeResp>("/half-life"),
  channelGrowth: () => get<ChannelGrowthResp>("/channel-growth"),
  guessVariants: (limit = 24) => get<GuessResp>(`/guess-variants?limit=${limit}`),
  viewDuel: (limit = 120) => get<ViewDuelResp>(`/view-duel?limit=${limit}`),
  stockGame: () => get<StockGameResp>("/stock-game"),
  // `limit` is per difficulty rank; the response bundles all three ranks (client filters).
  connections: (limit = 30) => get<ConnectionsResp>(`/connections?limit=${limit}`),
  abTests: () => get<AbTestsResp>("/ab-tests"),
  videoChanges: () => get<VideoChangesResp>("/video-changes"),
  sponsors: (channel?: string) =>
    get<SponsorsResp>(`/sponsors${channel ? `?channel=${encodeURIComponent(channel)}` : ""}`),
  sponsorInsights: () => get<SponsorInsightsResp>("/sponsor-insights"),
  sponsorQuiz: (limit = 20) => get<SponsorQuizResp>(`/sponsor-quiz?limit=${limit}`),
  priceQuiz: (limit = 24) => get<PriceQuizResp>(`/price-quiz?limit=${limit}`),
  statusQuiz: (limit = 24) => get<StatusQuizResp>(`/status-quiz?limit=${limit}`),
  sponsorConfig: () => get<SponsorConfigResp>("/sponsor-config"),
  kioskChannelConfig: () => get<KioskChannelConfigResp>("/kiosk-channel-config"),
  channelQuiz: (limit = 20, difficult = false) =>
    get<ChannelQuizResp>(`/channel-quiz?limit=${limit}${difficult ? "&difficult=1" : ""}`),
  commentQuiz: (limit = 20) => get<CommentQuizResp>(`/comment-quiz?limit=${limit}`),
  politics: (channel?: string) =>
    get<PoliticsResp>(`/politics${channel ? `?channel=${encodeURIComponent(channel)}` : ""}`),
  search: (q: string, scope: SearchScope = "all", limit = 200) =>
    get<SearchResult>(`/search?q=${encodeURIComponent(q)}&scope=${scope}&limit=${limit}`),
  channels: () => get<{ channels: ChannelRow[] }>("/channels"),
  channel: (id: string) =>
    get<{
      channel: Channel;
      videos: VideoRow[];
      subscriberSeries: { observed_at: string; subscribers: number | null }[];
      publishing: { n: number; peakDow: number; peakHour: number; heatmap: StatsHeatCell[] };
      publishingDetail: PublishingDetail;
    }>(`/channels/${id}`),
  video: (id: string) =>
    get<{
      video: Video;
      titles: Title[];
      thumbnails: Thumb[];
      variants: Variant[];
      stats: Stat[];
    }>(`/videos/${id}`),
  transcript: (id: string) => get<TranscriptResp>(`/videos/${id}/transcript`),
  videoComments: (id: string) => get<CommentsResp>(`/videos/${id}/comments`),
  videoCommentsAnalysis: (id: string) => get<VideoCommentsAnalysisResp>(`/videos/${id}/comments-analysis`),
  videoCommentSignals: (id: string) => get<CommentSignalsResp>(`/videos/${id}/comment-signals`),
  channelCommentsAnalysis: (id: string) => get<ChannelCommentsAnalysisResp>(`/channels/${id}/comments-analysis`),
  channelSuperfans: (id: string) => get<ChannelSuperfansResp>(`/channels/${id}/superfans`),
  superfanDetail: (id: string, authorId: string) =>
    get<SuperfanDetailResp>(`/channels/${id}/superfans/${encodeURIComponent(authorId)}`),
  videoAnalysis: (id: string) => get<VideoAnalysisResp>(`/videos/${id}/analysis`),
  videoHeatmap: (id: string) => get<VideoHeatmapResp>(`/videos/${id}/heatmap`),
  videoStoryboard: (id: string) => get<VideoStoryboardResp>(`/videos/${id}/storyboard`),
  videoMusic: (id: string) => get<VideoMusicResp>(`/videos/${id}/music`),
  channelAnalysis: (id: string) => get<ChannelAnalysisResp>(`/channels/${id}/analysis`),
  videoLlmAnalysis: (id: string) => get<LlmVideoAnalysisResp>(`/videos/${id}/llm-analysis`),
  channelLlmSummary: (id: string) => get<LlmChannelSummaryResp>(`/channels/${id}/llm-summary`),
  channelPosts: (id: string) => get<ChannelPostsResp>(`/channels/${id}/posts`),
  channelContent: (id: string, includeShorts = false) =>
    get<ChannelContentResp>(`/channels/${id}/content${includeShorts ? "?shorts=1" : ""}`),
  llmTrends: () => get<LlmTrendsResp>("/llm-trends"),
  changes: (limit = 50) => get<{ changes: Change[] }>(`/recent-changes?limit=${limit}`),
  recentActivity: (limit = 60) => get<{ activity: Activity[] }>(`/recent-activity?limit=${limit}`),
  longestWords: (limit = 50) => get<{ words: LongWord[] }>(`/longest-words?limit=${limit}`),
  longestCommentWords: (limit = 200) =>
    get<{ words: LongCommentWord[]; computedAt: string }>(`/longest-comment-words?limit=${limit}`),
  alliterations: (limit = 200) =>
    get<{ titles: Alliteration[]; comments: Alliteration[]; transcripts: Alliteration[]; computedAt: string }>(
      `/alliterations?limit=${limit}`,
    ),
  topWords: (limit = 200) => get<{ words: TopWord[]; computedAt: string }>(`/top-words?limit=${limit}`),
  commentators: (limit = 200) =>
    get<{ commenters: Commenter[]; summary: CommenterSummary }>(`/commentators?limit=${limit}`),
  commentStats: () => get<CommentStats>("/comment-stats"),
  communityEffect: () => get<CommunityEffect>("/community-effect"),
  network: () => get<NetworkResp>("/network"),
  graph: (scope: string) => get<GraphResp>(`/graph/${scope}`),
  thumbnailStats: (channel?: string) =>
    get<ThumbStats>(`/thumbnail-stats${channel ? `?channel=${encodeURIComponent(channel)}` : ""}`),
  transcriptStats: (channel?: string) =>
    get<TranscriptStats>(`/transcript-stats${channel ? `?channel=${encodeURIComponent(channel)}` : ""}`),
  keywordTrends: (q: string) => get<KeywordTrendsResult>(`/keyword-trends?q=${encodeURIComponent(q)}`),
  channelBarcode: (id: string) => get<ChannelBarcode>(`/channels/${id}/barcode`),
};

export type TranscriptStats = {
  generatedAt: string;
  counts: { analyzed: number; totalWords: number; withDuration: number };
  overall: { medianWpm: number; medianFillerPer100: number; medianWordsPerVideo: number } | null;
  correlations: Array<{ key: string; label: string; spearman: number; n: number }>;
  speedLift: { fastMedianViews: number; slowMedianViews: number; fastN: number; slowN: number; thresholdWpm: number } | null;
  channels: Array<{
    channelId: string;
    channel: string | null;
    n: number;
    wpm: number;
    wordsPerVideo: number;
    talkDensity: number | null;
    fillerPer100: number;
    richness: number;
  }>;
};

export type ThumbStats = {
  generatedAt: string;
  counts: { analyzed: number; withFace: number; withText: number };
  correlations: Array<{ key: string; label: string; spearman: number; n: number }>;
  faceLift: { withFaceMedianViews: number; noFaceMedianViews: number; withFaceN: number; noFaceN: number } | null;
  channels: Array<{
    channel: string | null;
    n: number;
    avgHex: string;
    brightness: number;
    colorfulness: number;
    faceRate: number;
    avgTextWords: number | null;
  }>;
};

export type GraphNode = {
  id: string;
  label: string;
  x: number;
  y: number;
  community: number;
  size: number;
  meta?: Record<string, string | number | null>;
};
export type GraphEdge = { source: string; target: string; weight: number };
export type GraphPayload = {
  scope: string;
  title: string;
  generatedAt: string;
  layout: { width: number; height: number };
  palette: string[];
  communities: Array<{ id: number; label: string; size: number }>;
  nodes: GraphNode[];
  edges: GraphEdge[];
};
export type GraphResp = { status: "not_ready" } | ({ status: "ok" } & GraphPayload);

export type NetworkNode = {
  id: string;
  title: string | null;
  handle: string | null;
  subscribers: number | null;
  commenters: number;
  comments: number;
  videos: number;
  community: number;
  x: number;
  y: number;
};

export type NetworkEdge = { source: string; target: string; weight: number; jaccard: number };

export type NetworkResp =
  | { status: "not_ready" }
  | {
      status: "ok";
      scope: "channels";
      generatedAt: string;
      nodes: NetworkNode[];
      edges: NetworkEdge[];
      palette: string[];
      layout: { width: number; height: number };
    };

export type CommenterHub = { id: string; title: string | null; x: number; y: number; community: number };

export type CommenterGraph = {
  status: "ok";
  scope: "commenters";
  generatedAt: string;
  minChannels: number;
  layout: { width: number; height: number };
  palette: string[];
  hubs: CommenterHub[];
  count: number;
  ids: string[];
  names: string[];
  xs: number[];
  ys: number[];
  cl: number[];
  ch: number[];
  n: number[];
};

export type CommenterResp = { status: "not_ready" } | CommenterGraph;

export type KeywordCohort = { id: number; label: string; keywords: string[]; size: number };

export type KeywordGraph = {
  status: "ok";
  scope: "keywords";
  generatedAt: string;
  minDocs: number;
  layout: { width: number; height: number };
  palette: string[];
  cohorts: KeywordCohort[];
  count: number;
  terms: string[];
  xs: number[];
  ys: number[];
  cl: number[];
  size: number[];
  n: number[];
  es: number[];
  et: number[];
  ew: number[];
};

export type KeywordResp = { status: "not_ready" } | KeywordGraph;

// ---- keyword-trends shapes (mirrors apps/api/src/keyword-trends.ts return) ----

export type TrendSource = "any" | "transcript" | "title" | "description" | "comments";

export type KeywordTrendRow = {
  month: string;
  channelId: string;
  source: TrendSource;
  videos: number;
  mentions: number;
};

export type KeywordTrendSeries = {
  keyword: string;
  totals: Record<TrendSource, { videos: number; mentions: number }>;
  debut: { month: string; videoId: string; title: string | null; channelId: string } | null;
  rows: KeywordTrendRow[];
  topVideos: Array<{ videoId: string; title: string | null; channelId: string; month: string; mentions: number }>;
};

export type KeywordTrendsBaselineRow = {
  month: string;
  channelId: string;
  videos: number;
  videosTranscript: number;
  videosDescription: number;
  videosComments: number;
};

export type KeywordTrendsResult = {
  status: "ok";
  months: string[];
  channels: Array<{ id: string; title: string | null }>;
  baselineRows: KeywordTrendsBaselineRow[];
  series: KeywordTrendSeries[];
};

// ---- comment-stats shapes (mirrors apps/api/src/comment-stats.ts return) ----

export type LorenzPoint = { p: number; q: number };
export type ParetoSlice = { topPct: number; shareOfTotal: number; count: number };
export type HistBin = { binStart: number; binEnd: number; count: number };
export type CcdfPoint = { x: number; share: number };

export type CommentStatsLikeDist = {
  n: number;
  mean: number;
  median: number;
  p90: number;
  p99: number;
  max: number;
  gini: number;
  lorenz: LorenzPoint[];
  pareto: ParetoSlice[];
  histogram: HistBin[];
  ccdf: CcdfPoint[];
};

export type CommentStatsLengthDist = {
  n: number;
  mean: number;
  median: number;
  p90: number;
  p99: number;
  max: number;
  histogram: HistBin[];
  spearmanWithLikes: number;
};

export type CommentStatsAuthors = {
  nAuthors: number;
  gini: number;
  lorenz: LorenzPoint[];
  pareto: ParetoSlice[];
  crossChannelDistribution: Array<{ channelsFollowed: number; authors: number }>;
  superfanCount: number;
  topAuthors: Array<{
    authorChannelId: string;
    authorName: string | null;
    comments: number;
    channels: number;
    totalLikes: number;
    hearted: number;
  }>;
};

export type CommentStatsEngagementTier = { count: number; totalLikes: number; meanLikes: number };

export type CommunityEffectGroup = {
  nVideos: number;
  medianComments: number;
  medianCommentsPer1k: number;
  meanCommentsPer1k: number;
};

export type CommunityEffect = {
  generatedAt: string;
  nVideos: number;
  hearted: { active: CommunityEffectGroup; passive: CommunityEffectGroup };
  replied: { active: CommunityEffectGroup; passive: CommunityEffectGroup };
};

export type CommentStats = {
  generatedAt: string;
  totals: {
    comments: number;
    uniqueAuthors: number;
    videosWithComments: number;
    channelsWithComments: number;
    totalLikes: number;
    totalReplies: number;
    hearted: number;
    fromCreator: number;
    verifiedAuthors: number;
    withReplies: number;
    topLevel: number;
    fetchedReplies: number;
    creatorReplies: number;
  };
  likes: CommentStatsLikeDist;
  length: CommentStatsLengthDist;
  authors: CommentStatsAuthors;
  engagement: {
    creator: CommentStatsEngagementTier;
    verified: CommentStatsEngagementTier;
    regular: CommentStatsEngagementTier;
  };
  replyDistribution: Array<{ label: string; count: number }>;
  lengthVsLikes: Array<{ words: number; likes: number }>;
  perChannel: Array<{
    channelId: string;
    title: string | null;
    comments: number;
    uniqueAuthors: number;
    totalLikes: number;
    avgLike: number;
    heartedPct: number;
    questionPct: number;
  }>;
  intents: Array<{ key: string; label: string; count: number }>;
  sentiment: {
    n: number;
    mean: number;
    median: number;
    p10: number;
    p90: number;
    histogram: HistBin[];
  };
  topWords: Array<{ word: string; total: number; videos: number }>;
  topBigrams: Array<{ phrase: string; total: number; videos: number }>;
  topTrigrams: Array<{ phrase: string; total: number; videos: number }>;
  topEmojis: Array<{ emoji: string; total: number }>;
  topMentions: Array<{ handle: string; total: number }>;
  topLikedComments: Array<{
    id: string;
    videoId: string;
    channelId: string;
    channelTitle: string | null;
    videoTitle: string | null;
    authorName: string | null;
    text: string;
    likes: number;
    replies: number;
    isHearted: boolean;
  }>;
  timing: {
    parsedN: number;
    totalN: number;
    hourResolutionN: number;
    dayResolutionN: number;
    monthResolutionN: number;
    granularityCounts: {
      second: number; minute: number; hour: number; day: number;
      week: number; month: number; year: number;
    };
    monthly: Array<{ month: string; count: number }>;
    hourOfDay: Array<{ hour: number; count: number }>;
    dayOfWeek: Array<{ dow: number; count: number }>;
    dowHourGrid: Array<{ dow: number; hour: number; count: number }>;
  };
  corpusSentiment: {
    n: number;
    positiveCount: number;
    negativeCount: number;
    neutralCount: number;
    positivePct: number;
    negativePct: number;
    neutralPct: number;
  };
  rankedSentiment: {
    mostPositive: CommentScored[];
    mostNegative: CommentScored[];
  };
  moodExamples: {
    positive: CommentScored[];
    negative: CommentScored[];
    mixed: CommentScored[];
    neutral: CommentScored[];
  };
};

export type CommentScored = {
  id: string;
  videoId: string;
  channelId: string;
  channelTitle: string | null;
  videoTitle: string | null;
  authorName: string | null;
  text: string;
  likes: number;
  replies: number;
  isHearted: boolean;
  sentScore: number;
  positive: number;
  negative: number;
  wordCount: number;
  postedAt: string | null;
};

export type LongWord = {
  word: string;
  len: number;
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  video_title: string | null;
  first_ts: number | null;
};

export type AlliterationSource = "title" | "comment" | "transcript";

export type Alliteration = {
  source: AlliterationSource;
  phrase: string;
  letter: string;
  degree: number;
  span: number;
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  video_title: string | null;
  first_ts: number | null;
  comment_id: string | null;
};

export type LongCommentWord = {
  word: string;
  len: number;
  count: number;
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  video_title: string | null;
  comment_id: string;
  sample: string;
};

export type CorpusItem = {
  word: string;
  score: number;
  count: number;
  len: number;
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  video_title: string | null;
  first_ts: number;
  near?: string;
  category?: string;
};

export type TopWord = {
  word: string;
  count: number;
  videos: number;
  channels: number;
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  video_title: string | null;
  first_ts: number;
};

export type CommenterChannel = {
  channel_id: string;
  channel_title: string | null;
  count: number;
};

export type Commenter = {
  commenter_key: string;
  author_name: string | null;
  author_channel_id: string | null;
  total_comments: number;
  total_likes: number;
  hearted_count: number;
  channel_count: number;
  video_count: number;
  channels: CommenterChannel[];
};

export type CommenterSummary = {
  total_commenters: number;
  single_channel: number;
  multi_channel: number;
  total_comments: number;
};
