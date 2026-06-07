/**
 * Throwaway test: LLM analysis of the last N videos of a channel, comparing
 * Claude Haiku 4.5 vs Sonnet 4.6 on cost and output quality.
 *
 * Fetches everything LIVE from @datenkrake/yt — no DB / Redis / Docker needed.
 * For each video it gathers transcript + description + top comments, then asks
 * each model for a single structured-JSON analysis (products/brands, comment
 * insights, summary/takeaways, description/monetization).
 *
 * Prints results + token usage + cost per model and writes JSON to
 * scratch/llm-test/<videoId>.<model>.json.
 *
 * Run:
 *   pnpm --filter @datenkrake/worker exec tsx src/test-llm-analysis.ts
 *   pnpm --filter @datenkrake/worker exec tsx src/test-llm-analysis.ts <channelId> <count>
 */
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import {
  listChannelVideos,
  fetchGermanTranscript,
  fetchTopComments,
  player,
} from "@datenkrake/yt";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, "../../..");

// --- minimal .env loader (no dependency); only fills vars not already set ---
function loadDotenv(): void {
  const p = resolve(REPO_ROOT, ".env");
  if (!existsSync(p)) return;
  for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (!(k in process.env)) process.env[k] = v;
  }
}
loadDotenv();

const CHANNEL_ID = process.argv[2] ?? "UCM1jNA8DM90LE4ywxBe8RmA";
const COUNT = Number(process.argv[3] ?? 5);

// $ per 1M tokens (input, output) — from the model catalog.
const PRICING: Record<string, { in: number; out: number; label: string }> = {
  "claude-haiku-4-5": { in: 1.0, out: 5.0, label: "Haiku 4.5" },
  "claude-sonnet-4-6": { in: 3.0, out: 15.0, label: "Sonnet 4.6" },
};
const MODELS = ["claude-haiku-4-5", "claude-sonnet-4-6"] as const;

const OUT_DIR = resolve(REPO_ROOT, "scratch/llm-test");

// ---------------------------------------------------------------------------
// Structured-output schema. Note Claude structured-output limits: every object
// needs additionalProperties:false; no minLength/maxLength/min/max constraints.
// ---------------------------------------------------------------------------
const strArray = { type: "array", items: { type: "string" } } as const;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    summary: { type: "string", description: "2-3 sentence summary of the video" },
    topics: { ...strArray, description: "Main themes/topics covered" },
    keyTakeaways: { ...strArray, description: "Concrete takeaways or tips a viewer learns" },
    notableClaims: { ...strArray, description: "Specific factual or opinionated claims worth flagging" },
    targetAudience: { type: "string" },
    videoTone: { type: "string", description: "e.g. enthusiastic, critical, tutorial, review" },
    products: {
      type: "array",
      description: "Smart-home products, brands, tools, or integrations mentioned (video AND comments)",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          brand: { type: "string" },
          category: { type: "string", description: "e.g. sensor, hub, light, software, voice assistant" },
          context: { type: "string", description: "How/why it was mentioned; praised, criticised, recommended?" },
          source: { type: "string", enum: ["video", "comments", "both"] },
        },
        required: ["name", "brand", "category", "context", "source"],
      },
    },
    description: {
      type: "object",
      additionalProperties: false,
      properties: {
        links: { ...strArray, description: "URLs in the description" },
        sponsors: { ...strArray, description: "Sponsors or paid partnerships mentioned" },
        affiliateOrDiscountCodes: { ...strArray, description: "Affiliate links, promo/discount codes" },
        callsToAction: { ...strArray, description: "CTAs e.g. subscribe, join Patreon, buy X" },
      },
      required: ["links", "sponsors", "affiliateOrDiscountCodes", "callsToAction"],
    },
    comments: {
      type: "object",
      additionalProperties: false,
      properties: {
        overallSentiment: { type: "string", enum: ["very positive", "positive", "mixed", "negative", "very negative"] },
        themes: { ...strArray, description: "Main discussion themes in the comments" },
        commonQuestions: { ...strArray, description: "Recurring questions viewers ask" },
        praise: { ...strArray },
        criticism: { ...strArray },
        standoutComments: { ...strArray, description: "Notable, funny, or insightful individual comments (quote briefly)" },
        videoRequests: { ...strArray, description: "Topics viewers want covered next" },
      },
      required: ["overallSentiment", "themes", "commonQuestions", "praise", "criticism", "standoutComments", "videoRequests"],
    },
    crossSource: {
      type: "object",
      additionalProperties: false,
      properties: {
        unansweredQuestions: { ...strArray, description: "Viewer questions the video doesn't answer" },
        contradictions: { ...strArray, description: "Where comments dispute or extend the video's claims" },
      },
      required: ["unansweredQuestions", "contradictions"],
    },
  },
  required: [
    "summary", "topics", "keyTakeaways", "notableClaims", "targetAudience", "videoTone",
    "products", "description", "comments", "crossSource",
  ],
} as const;

const SYSTEM = [
  "You are a media analyst specialising in German-language smart-home / home-automation YouTube content.",
  "You receive a video's transcript, its description, and its top comments.",
  "Extract a rigorous, specific analysis. Prefer concrete names, numbers, and quotes over vague statements.",
  "Output in German (match the source content). If a field has no data, return an empty array or an empty string.",
  "Do not invent products or claims that are not actually present in the provided text.",
].join(" ");

type Comment = Awaited<ReturnType<typeof fetchTopComments>>["comments"][number];

function buildUserPrompt(opts: {
  title: string;
  description: string;
  transcript: string;
  transcriptNote: string;
  comments: Comment[];
}): string {
  const topComments = [...opts.comments]
    .filter((c) => c.text)
    .sort((a, b) => (b.likeCount ?? 0) - (a.likeCount ?? 0))
    .slice(0, 80)
    .map((c) => {
      const tag = c.authorIsCreator ? " [CREATOR]" : c.isHearted ? " [❤ by creator]" : "";
      const lvl = c.replyLevel > 0 ? "  ↳ " : "";
      return `${lvl}[${c.likeCount ?? 0}👍 ${c.replyCount ?? 0}↩] ${c.authorName ?? "?"}${tag}: ${c.text}`;
    })
    .join("\n");

  return [
    `# VIDEO TITLE\n${opts.title}`,
    `# DESCRIPTION\n${opts.description || "(none)"}`,
    `# TRANSCRIPT (${opts.transcriptNote})\n${opts.transcript || "(no transcript available)"}`,
    `# TOP COMMENTS (by likes; ↳ = reply)\n${topComments || "(no comments)"}`,
  ].join("\n\n");
}

async function analyze(client: Anthropic, model: string, system: string, user: string) {
  const t0 = Date.now();
  const resp = await client.messages.create({
    model,
    max_tokens: 8000,
    system,
    messages: [{ role: "user", content: user }],
    output_config: { format: { type: "json_schema", schema: SCHEMA as unknown as Record<string, unknown> } },
  });
  const ms = Date.now() - t0;

  const textBlock = resp.content.find((b): b is Anthropic.TextBlock => b.type === "text");
  let parsed: unknown = null;
  let parseError: string | null = null;
  try {
    parsed = textBlock ? JSON.parse(textBlock.text) : null;
  } catch (e) {
    parseError = String(e);
  }

  const u = resp.usage;
  const price = PRICING[model]!;
  const cost = (u.input_tokens * price.in + u.output_tokens * price.out) / 1e6;
  return {
    model,
    label: price.label,
    ms,
    usage: { input: u.input_tokens, output: u.output_tokens },
    cost,
    stopReason: resp.stop_reason,
    parsed,
    parseError,
    raw: textBlock?.text ?? "",
  };
}

function fmtUsd(n: number): string {
  return "$" + n.toFixed(4);
}

async function main(): Promise<void> {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("ANTHROPIC_API_KEY not set (checked shell + .env). Aborting.");
    process.exit(1);
  }
  mkdirSync(OUT_DIR, { recursive: true });
  const client = new Anthropic();

  console.log(`\nChannel ${CHANNEL_ID} — analysing last ${COUNT} video(s)\n`);
  const videos = await listChannelVideos(CHANNEL_ID, COUNT, 2);
  if (videos.length === 0) {
    console.error("No videos found for channel (rate-limited or wrong id?).");
    process.exit(1);
  }
  const picked = videos.slice(0, COUNT);
  console.log(`Found ${videos.length}, using ${picked.length}:`);
  for (const v of picked) console.log(`  - ${v.id}  ${v.title}`);

  const totals: Record<string, { cost: number; in: number; out: number; ms: number }> = {};
  for (const m of MODELS) totals[m] = { cost: 0, in: 0, out: 0, ms: 0 };

  for (const v of picked) {
    console.log(`\n${"=".repeat(78)}\n${v.id}  —  ${v.title}\nhttps://youtu.be/${v.id}\n${"=".repeat(78)}`);

    const [trRes, plRes, cmRes] = await Promise.allSettled([
      fetchGermanTranscript(v.id),
      player(v.id),
      fetchTopComments(v.id, 100),
    ]);

    const tr = trRes.status === "fulfilled" ? trRes.value : null;
    const transcript = tr ? tr.segments.map((s) => s.text).join(" ") : "";
    const transcriptNote = tr
      ? `lang=${tr.lang} generated=${tr.isGenerated} translated=${tr.isTranslated}, ${tr.segments.length} segments`
      : "none";

    const description =
      plRes.status === "fulfilled" ? plRes.value.videoDetails?.shortDescription ?? "" : "";

    const cm = cmRes.status === "fulfilled" ? cmRes.value : null;
    const comments = cm?.commentsDisabled ? [] : cm?.comments ?? [];

    console.log(
      `inputs: transcript ${transcript.length} chars (${transcriptNote}); ` +
        `description ${description.length} chars; comments ${comments.length}` +
        (cm?.commentsDisabled ? " (DISABLED)" : ""),
    );

    const user = buildUserPrompt({ title: v.title, description, transcript, transcriptNote, comments });

    for (const model of MODELS) {
      try {
        const r = await analyze(client, model, SYSTEM, user);
        totals[model]!.cost += r.cost;
        totals[model]!.in += r.usage.input;
        totals[model]!.out += r.usage.output;
        totals[model]!.ms += r.ms;

        console.log(
          `\n--- ${r.label} --- ${r.usage.input} in / ${r.usage.output} out tok, ` +
            `${fmtUsd(r.cost)}, ${(r.ms / 1000).toFixed(1)}s, stop=${r.stopReason}` +
            (r.parseError ? `  PARSE ERROR: ${r.parseError}` : ""),
        );
        if (r.parsed) console.log(JSON.stringify(r.parsed, null, 2));
        else console.log(r.raw.slice(0, 2000));

        const tag = model.includes("haiku") ? "haiku" : "sonnet";
        writeFileSync(
          resolve(OUT_DIR, `${v.id}.${tag}.json`),
          JSON.stringify({ videoId: v.id, title: v.title, model, usage: r.usage, cost: r.cost, ms: r.ms, analysis: r.parsed ?? r.raw }, null, 2),
        );
      } catch (e) {
        console.error(`  ${model} FAILED: ${String(e)}`);
      }
    }
  }

  console.log(`\n${"#".repeat(78)}\nTOTALS (${picked.length} videos)\n${"#".repeat(78)}`);
  for (const m of MODELS) {
    const t = totals[m]!;
    console.log(
      `${PRICING[m]!.label.padEnd(12)} ${fmtUsd(t.cost)}  ` +
        `(${t.in} in / ${t.out} out tok, ${(t.ms / 1000).toFixed(1)}s total)`,
    );
  }
  const h = totals["claude-haiku-4-5"]!.cost;
  const s = totals["claude-sonnet-4-6"]!.cost;
  if (h > 0) console.log(`\nSonnet costs ${(s / h).toFixed(1)}x Haiku on this run.`);
  console.log(`\nJSON written to ${OUT_DIR}`);
}

main().catch((e) => {
  console.error(`fatal: ${String(e)}`);
  process.exit(1);
});
