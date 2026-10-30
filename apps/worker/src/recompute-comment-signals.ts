/**
 * Rebuild analysis_comment_signals from comment_labels: per-video counts, the brands,
 * products and moments commenters name, example comments per kind, and the thumbnail
 * badges, which rank every video against all others (so this always runs over all videos).
 *
 * Run after backfill-comment-labels.ts:
 *   sudo docker compose -f infra/compose.prod.yml --env-file .env run --rm --no-deps \
 *     worker pnpm --filter @datenkrake/worker exec tsx src/recompute-comment-signals.ts
 */
import { createDb, analysisCommentSignals, sql } from "@datenkrake/db";
import {
  badgeDistribution,
  scoreCommentSignals,
  emptyKindCounts,
  COMMENT_KINDS,
  EXAMPLE_KINDS,
  type CommentKind,
  type CommentSignalCounts,
  type VideoCommentSignals,
  type ExampleKind,
} from "@datenkrake/analysis";
import { env, createLogger } from "@datenkrake/shared";

const log = createLogger("recompute-comment-signals");

const TOP_NAMES = 8;
const TOP_MOMENTS = 5;
const MOMENT_BIN_S = 30;
const EXAMPLES_PER_KIND = 5;
const WRITE_ROWS = 500;

type Base = Omit<VideoCommentSignals, "generatedAt" | "scores" | "badges">;

async function main(): Promise<void> {
  const db = createDb(env.DATABASE_URL());
  const t0 = Date.now();

  const counts = await db.execute<{
    video_id: string;
    labelled: number;
    questions: number;
    open_questions: number;
    answered_creator: number;
    answered_community: number;
    positive: number;
    negative: number;
    sentiment_mean: number;
    rude: number;
    hate: number;
    ad_comments: number;
    ad_sentiment: number | null;
  }>(sql`
    SELECT video_id,
      count(*)::int AS labelled,
      count(*) FILTER (WHERE 'question' = ANY(kinds))::int AS questions,
      count(*) FILTER (WHERE answered = 'open')::int AS open_questions,
      count(*) FILTER (WHERE answered = 'creator')::int AS answered_creator,
      count(*) FILTER (WHERE answered = 'community')::int AS answered_community,
      count(*) FILTER (WHERE sentiment > 0)::int AS positive,
      count(*) FILTER (WHERE sentiment < 0)::int AS negative,
      avg(sentiment)::float AS sentiment_mean,
      -- Scam spam often reads as aggressive; it is spam, not a rude or hateful viewer.
      count(*) FILTER (WHERE toxicity = 1 AND NOT 'spam' = ANY(kinds))::int AS rude,
      count(*) FILTER (WHERE toxicity = 2 AND NOT 'spam' = ANY(kinds))::int AS hate,
      count(*) FILTER (WHERE about_ad)::int AS ad_comments,
      (avg(sentiment) FILTER (WHERE about_ad))::float AS ad_sentiment
    FROM comment_labels
    GROUP BY video_id
  `);
  const videos = new Map<string, Base>();
  for (const r of counts) {
    videos.set(r.video_id, {
      labelled: r.labelled,
      kinds: emptyKindCounts(),
      questions: r.questions,
      openQuestions: r.open_questions,
      answeredByCreator: r.answered_creator,
      answeredByCommunity: r.answered_community,
      positive: r.positive,
      negative: r.negative,
      rude: r.rude,
      hate: r.hate,
      creatorComments: 0,
      sentimentMean: Math.round(r.sentiment_mean * 100) / 100,
      adComments: r.ad_comments,
      adSentiment: r.ad_sentiment === null ? null : Math.round(r.ad_sentiment * 100) / 100,
      brands: [],
      products: [],
      moments: [],
      examples: {},
    });
  }

  const kinds = await db.execute<{ video_id: string; kind: string; n: number }>(sql`
    SELECT video_id, k AS kind, count(*)::int AS n
    FROM comment_labels, unnest(kinds) AS k
    GROUP BY 1, 2
  `);
  const known = new Set<string>(COMMENT_KINDS);
  for (const r of kinds) {
    const v = videos.get(r.video_id);
    if (v && known.has(r.kind)) v.kinds[r.kind as CommentKind] = r.n;
  }

  const creator = await db.execute<{ video_id: string; n: number }>(sql`
    SELECT video_id, count(*)::int AS n FROM comments WHERE author_is_creator GROUP BY 1
  `);
  for (const r of creator) {
    const v = videos.get(r.video_id);
    if (v) v.creatorComments = r.n;
  }

  // Names grouped case-insensitively, shown in their most common spelling.
  for (const field of ["brands", "products"] as const) {
    const names = await db.execute<{ video_id: string; name: string; n: number }>(sql`
      SELECT video_id, mode() WITHIN GROUP (ORDER BY x) AS name, count(*)::int AS n
      FROM comment_labels, unnest(${sql.raw(field)}) AS x
      GROUP BY video_id, lower(x)
      ORDER BY video_id, n DESC, name
    `);
    for (const r of names) {
      const list = videos.get(r.video_id)?.[field];
      if (list && list.length < TOP_NAMES) list.push({ name: r.name, n: r.n });
    }
  }

  const moments = await db.execute<{ video_id: string; t: number; n: number }>(sql`
    SELECT video_id, (t / ${MOMENT_BIN_S}) * ${MOMENT_BIN_S} AS t, count(*)::int AS n
    FROM comment_labels, unnest(times) AS t
    GROUP BY 1, 2
    HAVING count(*) >= 2
    ORDER BY video_id, n DESC, t
  `);
  for (const r of moments) {
    const list = videos.get(r.video_id)?.moments;
    if (list && list.length < TOP_MOMENTS) list.push({ t: r.t, n: r.n });
  }

  const examples = await db.execute<{ video_id: string; kind: string; comment_id: string }>(sql`
    SELECT video_id, kind, comment_id FROM (
      SELECT l.video_id, x.kind, l.comment_id,
        row_number() OVER (PARTITION BY l.video_id, x.kind ORDER BY c.like_count DESC NULLS LAST, c.id) AS rn
      FROM comment_labels l
      JOIN comments c ON c.id = l.comment_id
      CROSS JOIN LATERAL (VALUES
        ('open', l.answered = 'open'),
        ('correction', 'correction' = ANY(l.kinds)),
        ('info', 'info' = ANY(l.kinds)),
        ('request', 'request' = ANY(l.kinds)),
        ('problem', 'problem' = ANY(l.kinds)),
        ('experience', 'experience' = ANY(l.kinds)),
        ('purchase', 'purchase' = ANY(l.kinds))
      ) AS x(kind, hit)
      WHERE x.hit AND l.toxicity = 0 AND NOT ('spam' = ANY(l.kinds))
    ) s
    WHERE rn <= ${EXAMPLES_PER_KIND}
    ORDER BY video_id, kind, rn
  `);
  const exampleKinds = new Set<string>(EXAMPLE_KINDS);
  for (const r of examples) {
    const v = videos.get(r.video_id);
    if (!v || !exampleKinds.has(r.kind)) continue;
    (v.examples[r.kind as ExampleKind] ??= []).push(r.comment_id);
  }

  const dist = badgeDistribution([...videos.values()] as CommentSignalCounts[]);
  const generatedAt = new Date().toISOString();
  const rows = [...videos].map(([videoId, base]) => {
    const { scores, badges } = scoreCommentSignals(base, dist);
    const data: VideoCommentSignals = { generatedAt, ...base, scores, badges };
    return { videoId, data, generatedAt: new Date(generatedAt) };
  });

  for (let i = 0; i < rows.length; i += WRITE_ROWS) {
    await db
      .insert(analysisCommentSignals)
      .values(rows.slice(i, i + WRITE_ROWS))
      .onConflictDoUpdate({
        target: analysisCommentSignals.videoId,
        set: { data: sql`excluded.data`, generatedAt: sql`excluded.generated_at` },
      });
  }

  const withBadges = rows.filter((r) => r.data.badges.length > 0).length;
  const perBadge = new Map<string, number>();
  for (const r of rows) for (const b of r.data.badges) perBadge.set(b.key, (perBadge.get(b.key) ?? 0) + 1);
  log.info(
    `done: videos=${rows.length} with badges=${withBadges} ` +
      `[${[...perBadge].map(([k, n]) => `${k}=${n}`).join(" ")}] in ${((Date.now() - t0) / 1000).toFixed(1)}s`,
  );
  process.exit(0);
}

main().catch((e) => {
  log.error(`fatal: ${String(e)}`);
  process.exit(1);
});
