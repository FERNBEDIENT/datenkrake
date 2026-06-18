/**
 * Throwaway test: run the sponsor deep-dive LLM pass on specific brands, pinned to
 * Google Vertex via OpenRouter, and print the model-picked positive/negative comments.
 * Self-contained: inlines the schema/prompt (mirroring llm-sponsor.ts) so it only needs
 * @datenkrake/db + env, and does NOT insert (no migration required).
 *
 * Run on the server:
 *   docker compose -f infra/compose.prod.yml --env-file .env run --rm \
 *     -v /opt/datenkrake/apps/worker/src/test-llm-sponsor.ts:/app/apps/worker/src/test-llm-sponsor.ts \
 *     -e LLM_MODEL=deepseek/deepseek-chat-v3.1 \
 *     worker pnpm --filter @datenkrake/worker exec tsx src/test-llm-sponsor.ts sevdesk,roborock
 */
import { createDb, sql } from "@datenkrake/db";
import { env } from "@datenkrake/shared";

const BRANDS = (process.argv[2] ?? "sevdesk,roborock").split(",").map((b) => b.trim()).filter(Boolean);
const MODEL = process.env.LLM_MODEL ?? "deepseek/deepseek-chat-v3.1";
const MAX_TOKENS = Number(process.env.LLM_MAX_TOKENS ?? 8000);
const ONLY_PROVIDER = process.env.OPENROUTER_ONLY_PROVIDER ?? "google-vertex";
const MAX_VIDEOS = 30;
const MAX_COMMENTS = 150;

const PRICING: Record<string, { in: number; out: number }> = {
  "deepseek/deepseek-chat-v3.1": { in: 0.21, out: 0.79 },
};

const strArray = { type: "array", items: { type: "string" } } as const;
const score0to5 = { type: "integer", enum: [0, 1, 2, 3, 4, 5] } as const;
const sentimentScore = { type: "integer", enum: [-2, -1, 0, 1, 2] } as const;
const scoreNeg10to10 = { type: "integer", enum: Array.from({ length: 21 }, (_, i) => i - 10) } as const;
const intArray = { type: "array", items: { type: "integer" } } as const;

const LLM_SPONSOR_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    overallScore: { ...scoreNeg10to10, description: "FINAL sponsor verdict, -10 (rejected) .. 0 (mixed) .. +10 (embraced)" },
    summary: { type: "string", description: "2-4 sentence synthesis" },
    community: {
      type: "object",
      additionalProperties: false,
      properties: {
        overallReception: { type: "string", enum: ["very positive", "positive", "mixed", "negative", "very negative"] },
        sentimentSplit: {
          type: "object",
          additionalProperties: false,
          properties: { positive: { type: "integer" }, neutral: { type: "integer" }, negative: { type: "integer" } },
          required: ["positive", "neutral", "negative"],
        },
        trustLevel: { ...score0to5 },
        skepticismLevel: { ...score0to5 },
        netRecommendation: { ...sentimentScore },
        priceSentiment: { type: "string", enum: ["too-expensive", "fair", "cheap", "mixed", "not-discussed"] },
        praise: { ...strArray },
        complaints: { ...strArray },
        qualityIssues: { ...strArray },
        commonQuestions: { ...strArray },
        competitorsMentioned: { ...strArray },
        standoutComments: { ...strArray },
        controversy: { type: "boolean" },
        controversyNote: { type: "string" },
      },
      required: [
        "overallReception", "sentimentSplit", "trustLevel", "skepticismLevel", "netRecommendation",
        "priceSentiment", "praise", "complaints", "qualityIssues", "commonQuestions",
        "competitorsMentioned", "standoutComments", "controversy", "controversyNote",
      ],
    },
    creator: {
      type: "object",
      additionalProperties: false,
      properties: {
        stance: { type: "string", enum: ["favorable", "critical", "neutral", "mixed"] },
        disclosureQuality: { type: "string", enum: ["clear", "vague", "none"] },
        promotedProducts: { ...strArray },
        claimsMade: { ...strArray },
        typicalPlacement: { type: "string", enum: ["pre-roll", "mid-roll", "integrated", "post-roll", "mixed", "unknown"] },
        recurringSponsor: { type: "boolean" },
        adReadStyle: { type: "string" },
      },
      required: ["stance", "disclosureQuality", "promotedProducts", "claimsMade", "typicalPlacement", "recurringSponsor", "adReadStyle"],
    },
    audienceVsCreator: { type: "string" },
    verdict: { type: "string" },
    positiveCommentRefs: { ...intArray, description: "[#n] indices of the most representative POSITIVE comments, up to 6" },
    negativeCommentRefs: { ...intArray, description: "[#n] indices of the most representative NEGATIVE comments, up to 6" },
  },
  required: ["overallScore", "summary", "community", "creator", "audienceVsCreator", "verdict", "positiveCommentRefs", "negativeCommentRefs"],
} as const;

const SYSTEM = [
  "You are a media analyst specialising in German-language smart-home / home-automation YouTube content.",
  "You analyse ONE sponsor brand at a time: the brand name, its sponsored videos (title, channel, description, product), and every comment across the tracked channels that names the brand.",
  "Synthesise how the COMMUNITY receives the brand and how the CREATORS frame it. Output German free-text; enum/number fields use exact allowed values.",
  "overallScore is the FINAL verdict on a -10..+10 scale, consistent with the other fields.",
  "Ground community.* fields in the COMMENTS only; creator.* fields in the videos/descriptions. Do not invent anything.",
  "Each comment is prefixed with a [#n] index. In positiveCommentRefs / negativeCommentRefs return ONLY those [#n] indices for the most representative positive and negative comments that genuinely concern the brand (most impactful first, up to 6 each). Use exact indices; never invent one.",
].join(" ");

async function callOpenRouter(model: string, system: string, user: string) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY not set");
  const post = async (useSchema: boolean) => {
    const body: Record<string, unknown> = {
      model,
      max_tokens: MAX_TOKENS,
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
      usage: { include: true },
      ...(ONLY_PROVIDER ? { provider: { only: [ONLY_PROVIDER], allow_fallbacks: false } } : {}),
      response_format: useSchema
        ? { type: "json_schema", json_schema: { name: "sponsor_analysis", strict: true, schema: LLM_SPONSOR_SCHEMA } }
        : { type: "json_object" },
    };
    const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "X-Title": "datenkrake-llm-test" },
      body: JSON.stringify(body),
    });
    const j = (await r.json()) as any;
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${JSON.stringify(j).slice(0, 400)}`);
    return j;
  };
  let j: any;
  let schemaMode = true;
  try {
    j = await post(true);
  } catch (e) {
    console.warn(`strict json_schema rejected (${String(e).slice(0, 120)}); falling back to json_object`);
    schemaMode = false;
    j = await post(false);
  }
  const provider = j.provider ?? "(unknown)";
  const text: string = j.choices?.[0]?.message?.content ?? "";
  const u = j.usage ?? {};
  return { text, provider, schemaMode, inputTokens: u.prompt_tokens ?? 0, outputTokens: u.completion_tokens ?? 0 };
}

type Cmt = { author: string | null; text: string | null; likes: number | null; channelTitle: string | null; videoId: string };

async function analyseBrand(db: ReturnType<typeof createDb>, brand: string): Promise<void> {
  const brandKey = brand.toLowerCase();
  console.log(`\n${"=".repeat(78)}\nSPONSOR: ${brand}\n${"=".repeat(78)}`);

  const videoRows = await db.execute<{ title: string | null; channel_title: string | null; description: string | null; product: string | null }>(sql`
    SELECT vt.title, c.title AS channel_title, vd.description, ad.product
    FROM (
      SELECT a.video_id, max(NULLIF(trim(s->>'product'), '')) AS product
      FROM analysis_llm_video a
      CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'adSegments', '[]'::jsonb)) s
      WHERE lower(NULLIF(trim(s->>'sponsor'), '')) = ${brandKey}
        AND COALESCE((s->>'isOwnProduct')::boolean, false) = false
      GROUP BY a.video_id
    ) ad
    JOIN videos v ON v.id = ad.video_id
    JOIN channels c ON c.id = v.channel_id
    LEFT JOIN LATERAL (SELECT title FROM video_titles WHERE video_id = v.id AND is_canonical = true ORDER BY last_seen_at DESC LIMIT 1) vt ON true
    LEFT JOIN LATERAL (SELECT description FROM video_descriptions WHERE video_id = v.id ORDER BY last_seen_at DESC LIMIT 1) vd ON true
    ORDER BY v.id
  `);

  const commentRows = await db.execute<{ author_name: string | null; text: string | null; like_count: number | null; channel_title: string | null; video_id: string }>(sql`
    SELECT c.author_name, c.text, c.like_count, ch.title AS channel_title, c.video_id
    FROM comments c
    JOIN videos v ON v.id = c.video_id
    JOIN channels ch ON ch.id = v.channel_id
    WHERE c.reply_level = 0 AND c.author_is_creator IS NOT TRUE AND c.text IS NOT NULL
      AND strpos(lower(c.text), ${brandKey}) > 0
    ORDER BY c.like_count DESC NULLS LAST
    LIMIT 400
  `);

  if (videoRows.length === 0 && commentRows.length === 0) {
    console.log("no input (no ad reads and no brand-mentioning comments) — skipping.");
    return;
  }

  const videos = videoRows.slice(0, MAX_VIDEOS);
  const videoBlock = videos
    .map((v) => {
      const head = `- [${v.channel_title ?? "?"}] ${v.title ?? "(ohne Titel)"}${v.product ? ` (Produkt: ${v.product})` : ""}`;
      const desc = (v.description ?? "").replace(/\s+/g, " ").trim().slice(0, 400);
      return desc ? `${head}\n  ${desc}` : head;
    })
    .join("\n");

  // Ordered, numbered comment list — the model's refs index into THIS array.
  const ordered: Cmt[] = commentRows
    .map((c) => ({ author: c.author_name, text: c.text, likes: c.like_count, channelTitle: c.channel_title, videoId: c.video_id }))
    .filter((c) => c.text)
    .sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0))
    .slice(0, MAX_COMMENTS);
  const commentBlock = ordered
    .map((c, i) => `[#${i}] [${c.likes ?? 0}👍] ${c.author ?? "?"}${c.channelTitle ? ` @${c.channelTitle}` : ""}: ${c.text}`)
    .join("\n");

  const user = [
    `# SPONSOR\n${brand}`,
    `# SPONSORED VIDEOS (${videos.length})\n${videoBlock || "(none)"}`,
    `# COMMENTS NAMING "${brand}" (by likes, across all channels; [#n] = index)\n${commentBlock || "(no comments)"}`,
  ].join("\n\n");

  console.log(`inputs: ${videos.length} videos, ${ordered.length} comments fed (of ${commentRows.length} matched), model=${MODEL} pinned-provider=${ONLY_PROVIDER || "(none)"}`);

  const t0 = Date.now();
  const r = await callOpenRouter(MODEL, SYSTEM, user);
  const ms = Date.now() - t0;
  const price = PRICING[MODEL] ?? { in: 0, out: 0 };
  const cost = (r.inputTokens * price.in + r.outputTokens * price.out) / 1e6;
  console.log(`served by: ${r.provider} (schemaMode=${r.schemaMode}) · ${r.inputTokens}/${r.outputTokens} tok · $${cost.toFixed(4)} · ${(ms / 1000).toFixed(1)}s`);

  let parsed: any;
  try {
    parsed = JSON.parse(r.text);
  } catch (e) {
    console.error(`PARSE ERROR: ${String(e)}\n--- raw ---\n${r.text.slice(0, 1500)}`);
    return;
  }

  const resolve = (refs: unknown): Cmt[] => {
    if (!Array.isArray(refs)) return [];
    const out: Cmt[] = [];
    const seen = new Set<number>();
    for (const x of refs) {
      const i = Number(x);
      if (!Number.isInteger(i) || i < 0 || i >= ordered.length || seen.has(i)) continue;
      seen.add(i);
      out.push(ordered[i]!);
      if (out.length >= 6) break;
    }
    return out;
  };
  const pos = resolve(parsed.positiveCommentRefs);
  const neg = resolve(parsed.negativeCommentRefs);

  console.log(`\noverallScore = ${parsed.overallScore}  ·  reception = ${parsed.community?.overallReception}`);
  console.log(`verdict: ${parsed.verdict}`);
  console.log(`\nrefs: positive=[${(parsed.positiveCommentRefs ?? []).join(", ")}]  negative=[${(parsed.negativeCommentRefs ?? []).join(", ")}]`);
  const show = (label: string, list: Cmt[]) => {
    console.log(`\n${label} (${list.length}):`);
    for (const c of list) {
      console.log(`  ▲${c.likes ?? 0}  ${(c.text ?? "").replace(/\s+/g, " ").slice(0, 160)}   [${c.videoId}]`);
    }
  };
  show("LLM-picked POSITIVE", pos);
  show("LLM-picked NEGATIVE", neg);
}

async function main(): Promise<void> {
  if (!process.env.OPENROUTER_API_KEY) {
    console.error("OPENROUTER_API_KEY not set. Aborting.");
    process.exit(1);
  }
  const db = createDb(env.DATABASE_URL());
  for (const brand of BRANDS) {
    await analyseBrand(db, brand);
  }
  process.exit(0);
}

main().catch((e) => {
  console.error(`fatal: ${String(e)}`);
  process.exit(1);
});
