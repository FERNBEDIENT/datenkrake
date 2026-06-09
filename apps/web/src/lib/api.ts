const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get<T>(path: string): Promise<T> {
  // The API closes idle keep-alive sockets; undici can reuse a pooled connection
  // just after that, surfacing as `UND_ERR_SOCKET: other side closed` and an
  // intermittent 500 on navigation. The dropped socket is discarded on failure,
  // so a quick retry gets a fresh one. Only retry transient socket drops — real
  // HTTP errors (4xx/5xx) surface immediately.
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${API}${path}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`api ${path} -> ${res.status}`);
      return res.json() as Promise<T>;
    } catch (err) {
      lastErr = err;
      const code = (err as { cause?: { code?: string } })?.cause?.code;
      if (code !== "UND_ERR_SOCKET" && code !== "ECONNRESET") throw err;
      if (attempt < 2) await sleep(40);
    }
  }
  throw lastErr;
}

export type ChannelRow = {
  id: string;
  handle: string | null;
  title: string | null;
  subscribers: number | null;
  total_views: number | null;
  video_count: number | null;
  tracked_videos: number;
};

export type VideoRow = {
  id: string;
  title: string | null;
  published_at: string | null;
  duration_s: number | null;
  is_short: boolean | null;
  tier: string;
  views: number | null;
  variant_count: number;
  thumb_count: number;
  has_ai: boolean;
  is_sponsored: boolean;
  sponsor_name: string | null;
};

export type Channel = {
  id: string;
  handle: string | null;
  title: string | null;
  description: string | null;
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

export type UploadRhythm = {
  generatedAt: string;
  minUploads: number;
  channels: UploadRhythmChannel[];
};

// ---- sponsors / monetization (mirrors apps/api/src/sponsors.ts) ----
export type ExampleVideo = {
  videoId: string;
  title: string | null;
  channelTitle: string | null;
  views: number;
};
export type SponsorAgg = {
  sponsor: string;
  videos: number;
  channels: number;
  adReads: number;
  totalSeconds: number;
  examples: ExampleVideo[];
};
export type SponsorDiscountCode = {
  brand: string | null;
  code: string;
  type: string;
  detail: string | null;
  videoId: string;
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
export type SponsorSelfPromoBucket = { type: string; count: number };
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
      topSponsors: SponsorAgg[];
      codes: SponsorDiscountCode[];
      placements: SponsorPlacementBucket[];
      perChannel: SponsorChannelRate[];
      selfPromo: SponsorSelfPromoBucket[];
      commercialIntentHistogram: IntentBucket[];
    };

// ---- politics (mirrors apps/api/src/politics.ts) ----
export type PoliticsExampleVideo = {
  videoId: string;
  title: string | null;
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
  variants: GuessVariant[];
};
export type GuessResp = { rounds: GuessRound[] };

export const api = {
  stats: () => get<OverallStats>("/stats"),
  engagementTiming: () => get<EngagementTiming>("/engagement-timing"),
  uploadRhythm: () => get<UploadRhythm>("/upload-rhythm"),
  guessVariants: (limit = 24) => get<GuessResp>(`/guess-variants?limit=${limit}`),
  sponsors: (channel?: string) =>
    get<SponsorsResp>(`/sponsors${channel ? `?channel=${encodeURIComponent(channel)}` : ""}`),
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
  channelCommentsAnalysis: (id: string) => get<ChannelCommentsAnalysisResp>(`/channels/${id}/comments-analysis`),
  videoAnalysis: (id: string) => get<VideoAnalysisResp>(`/videos/${id}/analysis`),
  channelAnalysis: (id: string) => get<ChannelAnalysisResp>(`/channels/${id}/analysis`),
  videoLlmAnalysis: (id: string) => get<LlmVideoAnalysisResp>(`/videos/${id}/llm-analysis`),
  channelLlmSummary: (id: string) => get<LlmChannelSummaryResp>(`/channels/${id}/llm-summary`),
  llmTrends: () => get<LlmTrendsResp>("/llm-trends"),
  changes: (limit = 50) => get<{ changes: Change[] }>(`/recent-changes?limit=${limit}`),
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
  network: () => get<NetworkResp>("/network"),
  graph: (scope: string) => get<GraphResp>(`/graph/${scope}`),
  thumbnailStats: (channel?: string) =>
    get<ThumbStats>(`/thumbnail-stats${channel ? `?channel=${encodeURIComponent(channel)}` : ""}`),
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
