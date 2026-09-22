import { sql, type createDb } from "@datenkrake/db";

// -----------------------------------------------------------------------------
// "Wer zahlt?" — the monetization deep-dive behind the kiosk "Werbung" tab.
//
// Everything here is rolled up from `analysis_llm_video.data` (the per-video
// Claude analysis, see packages/analysis/src/llm.ts). That JSON carries the
// commercial layer the raw YouTube data never exposes:
//
//   videoStats.hasSponsor / sponsorCount / commercialIntent — per-video flags
//   adSegments[]   — located sponsored ad reads (sponsor, placement, seconds,
//                    isOwnProduct=true when the creator plugs their OWN shop)
//   discounts[]    — promo/discount codes with brand + type
//   selfPromo[]    — non-paid self-promotion (membership, merch, patreon, …)
//
// Only LLM-analysed videos contribute, so the whole tab gates on
// analyzedVideos > 0 and fills in as the backfill runner processes more videos
// (mirrors /llm-trends). adSegments are filtered to EXTERNAL sponsors
// (isOwnProduct = false) for the sponsor leaderboard / placement / second
// counts — own-shop plugs live in selfPromo instead.
// -----------------------------------------------------------------------------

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

// Compact LLM deep-dive summary shown in the leaderboard tap-out (the "short" card
// from Unter der Lupe). Pulled from analysis_llm_sponsor; null if the brand has no
// deep-dive (no community data).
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
  /** Compact LLM deep-dive summary for the tap-out; null if not analysed. */
  llm: SponsorLlm | null;
  /** Most-liked positive comments that actually name this sponsor's brand. */
  positiveComments: SponsorComment[];
  /** Most-liked negative comments that actually name this sponsor's brand. */
  negativeComments: SponsorComment[];
  examples: ExampleVideo[];
};

export type DiscountCode = {
  brand: string | null;
  code: string;
  type: string;
  detail: string | null;
  videoId: string;
  channelId: string;
  channelTitle: string | null;
  publishedAt: string | null;
};

export type PlacementBucket = { placement: string; count: number; avgSeconds: number };

export type ChannelSponsorRate = {
  channelId: string;
  title: string | null;
  analyzed: number;
  sponsored: number;
  sponsoredPct: number;
  avgCommercialIntent: number;
};

export type SelfPromoBucket = { type: string; count: number; examples: ExampleVideo[] };

export type IntentBucket = {
  intent: number;
  videos: number;
  examples: ExampleVideo[];
};

// Median lifetime views of sponsored vs. non-sponsored videos — the "does an ad
// read cost reach?" answer. Audience-side numbers (views), so it speaks to whether
// monetising hurts distribution, not whether YouTube punishes it.
export type SponsorViewLift = {
  sponsoredMedianViews: number;
  nonSponsoredMedianViews: number;
  sponsoredN: number;
  nonSponsoredN: number;
};

export type Sponsors =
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
      /** Median views with vs. without a sponsor; null if either side is empty. */
      viewLift: SponsorViewLift | null;
      topSponsors: SponsorAgg[];
      codes: DiscountCode[];
      placements: PlacementBucket[];
      perChannel: ChannelSponsorRate[];
      selfPromo: SelfPromoBucket[];
      commercialIntentHistogram: IntentBucket[];
    };

export async function computeSponsors(
  db: ReturnType<typeof createDb>,
  channelId?: string,
): Promise<Sponsors> {
  // Optional per-channel scope. Every query below aliases `videos` as `v`, so the
  // same filter fragment can be appended to each WHERE; empty for the global view.
  const onChan = channelId ? sql`AND v.channel_id = ${channelId}` : sql``;

  const head = (await db.execute<{
    analyzed: number;
    with_sponsor: number;
    avg_ci: number;
  }>(sql`
    SELECT
      count(*)::int AS analyzed,
      count(*) FILTER (
        WHERE COALESCE((a.data->'videoStats'->>'hasSponsor')::boolean, false)
      )::int AS with_sponsor,
      COALESCE(avg((a.data->'videoStats'->>'commercialIntent')::numeric), 0)::float AS avg_ci
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    WHERE TRUE ${onChan}
  `))[0];

  const analyzedVideos = Number(head?.analyzed ?? 0);
  if (analyzedVideos === 0) return { status: "not_ready" };

  // External ad reads: leaderboard, total reads + seconds, distinct sponsors.
  const topSponsorRows = await db.execute<{
    sponsor: string;
    videos: number;
    channels: number;
    ad_reads: number;
    total_seconds: number;
  }>(sql`
    WITH seg AS (
      SELECT a.video_id, v.channel_id,
        NULLIF(trim(s->>'sponsor'), '') AS sponsor,
        COALESCE((s->>'approxSeconds')::numeric, 0) AS secs,
        COALESCE((s->>'isOwnProduct')::boolean, false) AS own
      FROM analysis_llm_video a
      JOIN videos v ON v.id = a.video_id
      CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'adSegments', '[]'::jsonb)) s
      WHERE TRUE ${onChan}
    )
    SELECT max(sponsor) AS sponsor,
      count(DISTINCT video_id)::int AS videos,
      count(DISTINCT channel_id)::int AS channels,
      count(*)::int AS ad_reads,
      COALESCE(sum(secs), 0)::int AS total_seconds
    FROM seg
    WHERE sponsor IS NOT NULL AND own = false
    GROUP BY lower(sponsor)
    ORDER BY videos DESC, ad_reads DESC
  `);

  // Up to 6 example videos per sponsor (most-viewed first), keyed by lower(sponsor)
  // to match the leaderboard above — so tapping a sponsor bar can show its videos.
  const sponsorExampleRows = await db.execute<{
    skey: string;
    video_id: string;
    title: string | null;
    channel_id: string;
    channel_title: string | null;
    views: number;
  }>(sql`
    WITH latest_views AS (
      SELECT DISTINCT ON (video_id) video_id, views
      FROM video_stats
      ORDER BY video_id, observed_at DESC
    ),
    vids AS (
      SELECT DISTINCT lower(NULLIF(trim(s->>'sponsor'), '')) AS skey, a.video_id
      FROM analysis_llm_video a
      JOIN videos v ON v.id = a.video_id
      CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'adSegments', '[]'::jsonb)) s
      WHERE NULLIF(trim(s->>'sponsor'), '') IS NOT NULL
        AND COALESCE((s->>'isOwnProduct')::boolean, false) = false ${onChan}
    ),
    ranked AS (
      SELECT vd.skey, vd.video_id, COALESCE(lv.views, 0) AS views,
        row_number() OVER (
          PARTITION BY vd.skey
          ORDER BY COALESCE(lv.views, 0) DESC, vd.video_id
        ) AS rn
      FROM vids vd
      LEFT JOIN latest_views lv ON lv.video_id = vd.video_id
    )
    SELECT r.skey, r.video_id, r.views::bigint AS views,
      vt.title AS title,
      v.channel_id, c.title AS channel_title
    FROM ranked r
    JOIN videos v ON v.id = r.video_id
    JOIN channels c ON c.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles WHERE video_id = r.video_id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) vt ON true
    WHERE r.rn <= 6
    ORDER BY r.skey, r.views DESC
  `);

  const examplesBySponsor = new Map<string, ExampleVideo[]>();
  for (const r of sponsorExampleRows) {
    const list = examplesBySponsor.get(r.skey) ?? [];
    list.push({
      videoId: r.video_id,
      title: r.title,
      channelId: r.channel_id,
      channelTitle: r.channel_title,
      views: Number(r.views),
    });
    examplesBySponsor.set(r.skey, list);
  }

  // What each sponsor actually plugs: distinct promoted products per sponsor, with
  // a video count, so tapping a sponsor can reveal the content of its ad reads.
  // Keyed by lower(sponsor) to line up with the leaderboard; external reads only.
  const sponsorProductRows = await db.execute<{
    skey: string;
    product: string;
    videos: number;
  }>(sql`
    SELECT lower(NULLIF(trim(s->>'sponsor'), '')) AS skey,
      max(trim(s->>'product')) AS product,
      count(DISTINCT a.video_id)::int AS videos
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'adSegments', '[]'::jsonb)) s
    WHERE NULLIF(trim(s->>'sponsor'), '') IS NOT NULL
      AND NULLIF(trim(s->>'product'), '') IS NOT NULL
      AND COALESCE((s->>'isOwnProduct')::boolean, false) = false ${onChan}
    GROUP BY lower(NULLIF(trim(s->>'sponsor'), '')), lower(trim(s->>'product'))
    ORDER BY videos DESC, product
  `);

  const productsBySponsor = new Map<string, SponsorProduct[]>();
  for (const r of sponsorProductRows) {
    const list = productsBySponsor.get(r.skey) ?? [];
    list.push({ product: r.product, videos: Number(r.videos) });
    productsBySponsor.set(r.skey, list);
  }

  // Per-brand LLM deep-dive (analysis_llm_sponsor, populated by backfill-llm-sponsors):
  // the model-picked positive/negative comments (resolved to real clickable rows by the
  // worker) plus the FINAL verdict — overallScore (-10..10) and reception. Only brands
  // with real community data (comments_analyzed > 0); others have no reliable verdict.
  // Keyed by brand_key = lower(sponsor) so it lines up with the leaderboard.
  const pickedRows = await db.execute<{
    brand_key: string;
    pos: SponsorComment[] | null;
    neg: SponsorComment[] | null;
    score: number | null;
    reception: string | null;
    summary: string | null;
    verdict: string | null;
    net_rec: number | null;
    trust: number | null;
    skepticism: number | null;
    price: string | null;
  }>(sql`
    SELECT brand_key,
      data->'pickedPositiveComments' AS pos,
      data->'pickedNegativeComments' AS neg,
      (data->>'overallScore')::numeric AS score,
      data->'community'->>'overallReception' AS reception,
      data->>'summary' AS summary,
      data->>'verdict' AS verdict,
      (data->'community'->>'netRecommendation')::numeric AS net_rec,
      (data->'community'->>'trustLevel')::numeric AS trust,
      (data->'community'->>'skepticismLevel')::numeric AS skepticism,
      data->'community'->>'priceSentiment' AS price
    FROM analysis_llm_sponsor
    WHERE comments_analyzed > 0
  `);

  const num = (v: number | null) => (v == null ? null : Number(v));
  const posBySponsor = new Map<string, SponsorComment[]>();
  const negBySponsor = new Map<string, SponsorComment[]>();
  const llmBySponsor = new Map<string, SponsorLlm>();
  for (const r of pickedRows) {
    if (Array.isArray(r.pos) && r.pos.length > 0) posBySponsor.set(r.brand_key, r.pos);
    if (Array.isArray(r.neg) && r.neg.length > 0) negBySponsor.set(r.brand_key, r.neg);
    llmBySponsor.set(r.brand_key, {
      score: num(r.score),
      reception: r.reception ?? null,
      summary: r.summary ?? null,
      verdict: r.verdict ?? null,
      netRecommendation: num(r.net_rec),
      trustLevel: num(r.trust),
      skepticismLevel: num(r.skepticism),
      priceSentiment: r.price ?? null,
    });
  }

  const adTot = (await db.execute<{ reads: number; secs: number; sponsors: number }>(sql`
    SELECT
      count(*)::int AS reads,
      COALESCE(sum(COALESCE((s->>'approxSeconds')::numeric, 0)), 0)::int AS secs,
      count(DISTINCT lower(NULLIF(trim(s->>'sponsor'), '')))::int AS sponsors
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'adSegments', '[]'::jsonb)) s
    WHERE NULLIF(trim(s->>'sponsor'), '') IS NOT NULL
      AND COALESCE((s->>'isOwnProduct')::boolean, false) = false ${onChan}
  `))[0];

  // Promo / discount codes — one representative row per distinct brand+code, kept
  // as its MOST RECENT sighting (published_at) so the wall can split fresh codes
  // from stale ones. Newest first overall.
  const codeRows = await db.execute<{
    brand: string | null;
    code: string;
    type: string;
    detail: string | null;
    video_id: string;
    channel_id: string;
    channel_title: string | null;
    published_at: string | null;
  }>(sql`
    SELECT * FROM (
      SELECT DISTINCT ON (lower(coalesce(brand, '')), lower(code))
        brand, code, type, detail, video_id, channel_title, published_at
      FROM (
        SELECT
          NULLIF(trim(d->>'brand'), '') AS brand,
          NULLIF(trim(d->>'code'), '') AS code,
          COALESCE(NULLIF(trim(d->>'type'), ''), 'unknown') AS type,
          NULLIF(trim(d->>'detail'), '') AS detail,
          a.video_id,
          v.channel_id, c.title AS channel_title,
          COALESCE(v.published_at, v.uploaded_at) AS published_at
        FROM analysis_llm_video a
        JOIN videos v ON v.id = a.video_id
        JOIN channels c ON c.id = v.channel_id
        CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'discounts', '[]'::jsonb)) d
        WHERE TRUE ${onChan}
      ) q
      WHERE code IS NOT NULL
      ORDER BY lower(coalesce(brand, '')), lower(code), published_at DESC NULLS LAST
    ) dedup
    ORDER BY published_at DESC NULLS LAST
    LIMIT 160
  `);

  // Where the ad reads sit in the video (external sponsors only).
  const placementRows = await db.execute<{ placement: string; count: number; avg_seconds: number }>(sql`
    SELECT
      COALESCE(NULLIF(trim(s->>'placement'), ''), 'unknown') AS placement,
      count(*)::int AS count,
      COALESCE(avg(NULLIF((s->>'approxSeconds')::numeric, 0)), 0)::int AS avg_seconds
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'adSegments', '[]'::jsonb)) s
    WHERE COALESCE((s->>'isOwnProduct')::boolean, false) = false ${onChan}
    GROUP BY 1
    ORDER BY count DESC
  `);

  // Per-channel sponsored share (≥3 analysed videos to rank fairly).
  const perChannelRows = await db.execute<{
    channel_id: string;
    title: string | null;
    analyzed: number;
    sponsored: number;
    avg_ci: number;
  }>(sql`
    SELECT v.channel_id, c.title,
      count(*)::int AS analyzed,
      count(*) FILTER (
        WHERE COALESCE((a.data->'videoStats'->>'hasSponsor')::boolean, false)
      )::int AS sponsored,
      COALESCE(avg((a.data->'videoStats'->>'commercialIntent')::numeric), 0)::float AS avg_ci
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    JOIN channels c ON c.id = v.channel_id
    WHERE TRUE ${onChan}
    GROUP BY v.channel_id, c.title
    HAVING count(*) >= 3
    ORDER BY
      (count(*) FILTER (WHERE COALESCE((a.data->'videoStats'->>'hasSponsor')::boolean, false)))::float
        / count(*) DESC,
      analyzed DESC
    LIMIT 14
  `);

  const selfPromoRows = await db.execute<{ type: string; count: number }>(sql`
    SELECT COALESCE(NULLIF(trim(sp->>'type'), ''), 'other') AS type, count(*)::int AS count
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'selfPromo', '[]'::jsonb)) sp
    WHERE TRUE ${onChan}
    GROUP BY 1
    ORDER BY count DESC
  `);

  // Up to 6 example videos per self-promo type (most-viewed first) so tapping a
  // bar in the Eigenwerbung chart reveals what e.g. a "Merch"-Plug looks like.
  const selfPromoExampleRows = await db.execute<{
    type: string;
    video_id: string;
    title: string | null;
    channel_id: string;
    channel_title: string | null;
    views: number;
  }>(sql`
    WITH latest_views AS (
      SELECT DISTINCT ON (video_id) video_id, views
      FROM video_stats
      ORDER BY video_id, observed_at DESC
    ),
    vids AS (
      SELECT DISTINCT COALESCE(NULLIF(trim(sp->>'type'), ''), 'other') AS type, a.video_id
      FROM analysis_llm_video a
      JOIN videos v ON v.id = a.video_id
      CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'selfPromo', '[]'::jsonb)) sp
      WHERE TRUE ${onChan}
    ),
    ranked AS (
      SELECT vd.type, vd.video_id, COALESCE(lv.views, 0) AS views,
        row_number() OVER (
          PARTITION BY vd.type
          ORDER BY COALESCE(lv.views, 0) DESC, vd.video_id
        ) AS rn
      FROM vids vd
      LEFT JOIN latest_views lv ON lv.video_id = vd.video_id
    )
    SELECT r.type, r.video_id, r.views::bigint AS views,
      vt.title AS title,
      v.channel_id, c.title AS channel_title
    FROM ranked r
    JOIN videos v ON v.id = r.video_id
    JOIN channels c ON c.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles WHERE video_id = r.video_id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) vt ON true
    WHERE r.rn <= 6
    ORDER BY r.type, r.views DESC
  `);

  const examplesBySelfPromo = new Map<string, ExampleVideo[]>();
  for (const r of selfPromoExampleRows) {
    const list = examplesBySelfPromo.get(r.type) ?? [];
    list.push({
      videoId: r.video_id,
      title: r.title,
      channelId: r.channel_id,
      channelTitle: r.channel_title,
      views: Number(r.views),
    });
    examplesBySelfPromo.set(r.type, list);
  }

  const ciRows = await db.execute<{ intent: number; videos: number }>(sql`
    SELECT (a.data->'videoStats'->>'commercialIntent')::int AS intent, count(*)::int AS videos
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    WHERE a.data->'videoStats'->>'commercialIntent' IS NOT NULL ${onChan}
    GROUP BY 1
    ORDER BY 1
  `);

  // Up to 6 example videos per intent level (most-viewed first) so tapping a bar
  // in the histogram can reveal what "Verkaufsdruck 3" actually looks like.
  const ciExampleRows = await db.execute<{
    intent: number;
    video_id: string;
    title: string | null;
    channel_id: string;
    channel_title: string | null;
    views: number;
  }>(sql`
    WITH latest_views AS (
      SELECT DISTINCT ON (video_id) video_id, views
      FROM video_stats
      ORDER BY video_id, observed_at DESC
    ),
    ranked AS (
      SELECT
        a.video_id,
        (a.data->'videoStats'->>'commercialIntent')::int AS intent,
        COALESCE(lv.views, 0) AS views,
        row_number() OVER (
          PARTITION BY (a.data->'videoStats'->>'commercialIntent')::int
          ORDER BY COALESCE(lv.views, 0) DESC, a.video_id
        ) AS rn
      FROM analysis_llm_video a
      LEFT JOIN latest_views lv ON lv.video_id = a.video_id
      JOIN videos v ON v.id = a.video_id
      WHERE a.data->'videoStats'->>'commercialIntent' IS NOT NULL ${onChan}
    )
    SELECT r.intent, r.video_id, r.views::bigint AS views,
      vt.title AS title,
      v.channel_id, c.title AS channel_title
    FROM ranked r
    JOIN videos v ON v.id = r.video_id
    JOIN channels c ON c.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles WHERE video_id = r.video_id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) vt ON true
    WHERE r.rn <= 6
    ORDER BY r.intent, r.views DESC
  `);

  const examplesByIntent = new Map<number, ExampleVideo[]>();
  for (const r of ciExampleRows) {
    const intent = Number(r.intent);
    const list = examplesByIntent.get(intent) ?? [];
    list.push({
      videoId: r.video_id,
      title: r.title,
      channelId: r.channel_id,
      channelTitle: r.channel_title,
      views: Number(r.views),
    });
    examplesByIntent.set(intent, list);
  }

  const codeCount = (await db.execute<{ n: number }>(sql`
    SELECT count(*)::int AS n
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'discounts', '[]'::jsonb)) d
    WHERE NULLIF(trim(d->>'code'), '') IS NOT NULL ${onChan}
  `))[0];

  // Median views, split by whether the video carries a sponsor read. Uses each
  // video's latest snapshot; only videos with a real view count contribute.
  const viewLiftRows = await db.execute<{ sponsored: boolean; n: number; median_views: number | null }>(sql`
    WITH latest_views AS (
      SELECT DISTINCT ON (video_id) video_id, views
      FROM video_stats
      ORDER BY video_id, observed_at DESC
    )
    SELECT
      COALESCE((a.data->'videoStats'->>'hasSponsor')::boolean, false) AS sponsored,
      count(*)::int AS n,
      percentile_cont(0.5) WITHIN GROUP (ORDER BY lv.views)::float AS median_views
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    JOIN latest_views lv ON lv.video_id = a.video_id
    WHERE lv.views IS NOT NULL AND lv.views > 0 ${onChan}
    GROUP BY 1
  `);
  const sponRow = viewLiftRows.find((r) => r.sponsored === true);
  const nonRow = viewLiftRows.find((r) => r.sponsored === false);
  const viewLift: SponsorViewLift | null =
    sponRow && nonRow && Number(sponRow.n) > 0 && Number(nonRow.n) > 0
      ? {
          sponsoredMedianViews: Math.round(Number(sponRow.median_views ?? 0)),
          nonSponsoredMedianViews: Math.round(Number(nonRow.median_views ?? 0)),
          sponsoredN: Number(sponRow.n),
          nonSponsoredN: Number(nonRow.n),
        }
      : null;

  const withSponsor = Number(head?.with_sponsor ?? 0);

  return {
    status: "ok",
    generatedAt: new Date().toISOString(),
    analyzedVideos,
    totals: {
      videosWithSponsor: withSponsor,
      sponsoredPct: (withSponsor / analyzedVideos) * 100,
      adReads: Number(adTot?.reads ?? 0),
      totalAdSeconds: Number(adTot?.secs ?? 0),
      distinctSponsors: Number(adTot?.sponsors ?? 0),
      discountCodes: Number(codeCount?.n ?? 0),
      avgCommercialIntent: Number(head?.avg_ci ?? 0),
    },
    viewLift,
    topSponsors: topSponsorRows.map((r) => ({
      sponsor: r.sponsor,
      videos: Number(r.videos),
      channels: Number(r.channels),
      adReads: Number(r.ad_reads),
      totalSeconds: Number(r.total_seconds),
      products: (productsBySponsor.get(r.sponsor?.toLowerCase() ?? "") ?? []).slice(0, 12),
      llm: llmBySponsor.get(r.sponsor?.toLowerCase() ?? "") ?? null,
      positiveComments: posBySponsor.get(r.sponsor?.toLowerCase() ?? "") ?? [],
      negativeComments: negBySponsor.get(r.sponsor?.toLowerCase() ?? "") ?? [],
      examples: examplesBySponsor.get(r.sponsor?.toLowerCase() ?? "") ?? [],
    })),
    codes: codeRows.map((r) => ({
      brand: r.brand,
      code: r.code,
      type: r.type,
      detail: r.detail,
      videoId: r.video_id,
      channelId: r.channel_id,
      channelTitle: r.channel_title,
      publishedAt: r.published_at ? new Date(r.published_at).toISOString() : null,
    })),
    placements: placementRows.map((r) => ({
      placement: r.placement,
      count: Number(r.count),
      avgSeconds: Number(r.avg_seconds),
    })),
    perChannel: perChannelRows.map((r) => {
      const analyzed = Number(r.analyzed);
      const sponsored = Number(r.sponsored);
      return {
        channelId: r.channel_id,
        title: r.title,
        analyzed,
        sponsored,
        sponsoredPct: analyzed > 0 ? (sponsored / analyzed) * 100 : 0,
        avgCommercialIntent: Number(r.avg_ci),
      };
    }),
    selfPromo: selfPromoRows.map((r) => ({
      type: r.type,
      count: Number(r.count),
      examples: examplesBySelfPromo.get(r.type) ?? [],
    })),
    commercialIntentHistogram: ciRows.map((r) => ({
      intent: Number(r.intent),
      videos: Number(r.videos),
      examples: examplesByIntent.get(Number(r.intent)) ?? [],
    })),
  };
}
