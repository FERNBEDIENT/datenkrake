import { sql, type createDb } from "@datenkrake/db";
import type { LlmSponsorAnalysis } from "@datenkrake/analysis";

// -----------------------------------------------------------------------------
// Read-side of the sponsor deep-dive pass (see apps/worker/src/backfill-llm-
// sponsors.ts). Each analysis_llm_sponsor row is one brand's community-reception
// + creator-framing synthesis; this just lists them for the kiosk Werbung tab,
// busiest (most comments analysed) first. The heavy lifting already happened in
// the worker, so this is a plain SELECT — gated to "ok" only once a row exists.
// -----------------------------------------------------------------------------

export type SponsorInsight = {
  brand: string;
  videosAnalyzed: number;
  commentsAnalyzed: number;
  generatedAt: string;
  model: string | null;
  data: LlmSponsorAnalysis;
};

export type SponsorInsights =
  | { status: "not_ready" }
  | { status: "ok"; generatedAt: string; sponsors: SponsorInsight[] };

export async function computeSponsorInsights(db: ReturnType<typeof createDb>): Promise<SponsorInsights> {
  const rows = await db.execute<{
    brand: string;
    videos_analyzed: number;
    comments_analyzed: number;
    generated_at: string | Date;
    model: string | null;
    data: LlmSponsorAnalysis;
  }>(sql`
    SELECT brand, videos_analyzed, comments_analyzed, generated_at, model, data
    FROM analysis_llm_sponsor
    WHERE comments_analyzed > 0
    ORDER BY comments_analyzed DESC, videos_analyzed DESC, brand
  `);

  if (rows.length === 0) return { status: "not_ready" };

  return {
    status: "ok",
    generatedAt: new Date().toISOString(),
    sponsors: rows.map((r) => ({
      brand: r.brand,
      videosAnalyzed: Number(r.videos_analyzed),
      commentsAnalyzed: Number(r.comments_analyzed),
      generatedAt: new Date(r.generated_at).toISOString(),
      model: r.model,
      data: r.data,
    })),
  };
}
