/**
 * Throwaway test: run the SAME video analysis through cheap OpenRouter models
 * and compare cost/quality against the existing Claude Haiku/Sonnet outputs in
 * scratch/llm-test/.
 *
 * Reuses the canonical schema + system prompt + prompt builder from
 * @datenkrake/analysis (identical inputs to the Anthropic test), but routes the
 * call through OpenRouter's OpenAI-compatible /chat/completions endpoint.
 *
 * Inputs are fetched LIVE per videoId via @datenkrake/yt (transcript +
 * description + top comments) — no DB/Redis needed.
 *
 * Run:
 *   pnpm --filter @datenkrake/worker exec tsx src/test-llm-openrouter.ts
 *   pnpm --filter @datenkrake/worker exec tsx src/test-llm-openrouter.ts <videoId> [<videoId> ...]
 */
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import {
  fetchGermanTranscript,
  fetchTopComments,
  player,
} from "@datenkrake/yt";
import {
  LLM_VIDEO_SCHEMA,
  LLM_VIDEO_SYSTEM,
  buildLlmVideoPrompt,
  formatTimedTranscript,
} from "@datenkrake/analysis";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, "../../..");
const OUT_DIR = resolve(REPO_ROOT, "scratch/llm-test");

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

// Default to the video the user is comparing in the IDE; override via argv.
const VIDEO_IDS = process.argv.slice(2);
if (VIDEO_IDS.length === 0) VIDEO_IDS.push("FxdyZqkjgCU");

// OpenRouter slug -> { pricing $/1M, short tag for output filename }
const MODELS: { slug: string; label: string; in: number; out: number; tag: string }[] = [
  // DeepSeek V3.1 is the only model tested that honours strict json_schema for
  // this enum-heavy schema; the Gemini family silently falls back to json_object
  // and drifts off the controlled vocabulary, so we stick to DeepSeek.
  { slug: "deepseek/deepseek-chat-v3.1", label: "DeepSeek V3.1", in: 0.21, out: 0.79, tag: "deepseek-v3.1" },
];

const OR_URL = "https://openrouter.ai/api/v1/chat/completions";

type Comment = Awaited<ReturnType<typeof fetchTopComments>>["comments"][number];

async function gatherInputs(videoId: string) {
  const [trRes, plRes, cmRes] = await Promise.allSettled([
    fetchGermanTranscript(videoId),
    player(videoId),
    fetchTopComments(videoId, 100),
  ]);
  const tr = trRes.status === "fulfilled" ? trRes.value : null;
  // Timestamped transcript ([m:ss] markers) so the model can locate ad reads.
  const transcript = tr ? formatTimedTranscript(tr.segments) : "";
  const transcriptNote = tr
    ? `lang=${tr.lang} generated=${tr.isGenerated} translated=${tr.isTranslated}, ${tr.segments.length} segments, timestamped`
    : "none";
  const pl = plRes.status === "fulfilled" ? plRes.value : null;
  const description = pl?.videoDetails?.shortDescription ?? "";
  const title = pl?.videoDetails?.title ?? videoId;
  const cm = cmRes.status === "fulfilled" ? cmRes.value : null;
  const comments: Comment[] = cm?.commentsDisabled ? [] : cm?.comments ?? [];
  return { title, description, transcript, transcriptNote, comments };
}

async function callOpenRouter(slug: string, system: string, user: string, useSchema: boolean) {
  const body: Record<string, unknown> = {
    model: slug,
    max_tokens: 16000,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    // Ask OpenRouter to report actual upstream cost in usage.
    usage: { include: true },
  };
  if (useSchema) {
    body.response_format = {
      type: "json_schema",
      json_schema: { name: "video_analysis", strict: true, schema: LLM_VIDEO_SCHEMA },
    };
  } else {
    body.response_format = { type: "json_object" };
  }

  const resp = await fetch(OR_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "X-Title": "datenkrake-llm-test",
    },
    body: JSON.stringify(body),
  });
  const json = (await resp.json()) as any;
  if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${JSON.stringify(json).slice(0, 400)}`);
  return json;
}

async function analyze(model: (typeof MODELS)[number], system: string, user: string) {
  const t0 = Date.now();
  let json: any;
  let schemaUsed = true;
  try {
    json = await callOpenRouter(model.slug, system, user, true);
  } catch (e) {
    // Some models reject strict json_schema — fall back to json_object mode.
    schemaUsed = false;
    json = await callOpenRouter(model.slug, system, user, false);
  }
  const ms = Date.now() - t0;

  const content: string = json.choices?.[0]?.message?.content ?? "";
  let parsed: unknown = null;
  let parseError: string | null = null;
  try {
    parsed = JSON.parse(content);
  } catch (e) {
    parseError = String(e);
  }

  const u = json.usage ?? {};
  const inTok = u.prompt_tokens ?? 0;
  const outTok = u.completion_tokens ?? 0;
  const myCost = (inTok * model.in + outTok * model.out) / 1e6;
  const orCost = typeof u.cost === "number" ? u.cost : null; // OpenRouter-reported actual cost
  return {
    label: model.label,
    tag: model.tag,
    slug: model.slug,
    ms,
    usage: { input: inTok, output: outTok },
    cost: myCost,
    orCost,
    schemaUsed,
    finishReason: json.choices?.[0]?.finish_reason ?? null,
    parsed,
    parseError,
    raw: content,
  };
}

const fmtUsd = (n: number) => "$" + n.toFixed(4);

async function main(): Promise<void> {
  if (!process.env.OPENROUTER_API_KEY) {
    console.error("OPENROUTER_API_KEY not set (checked shell + .env). Aborting.");
    process.exit(1);
  }
  mkdirSync(OUT_DIR, { recursive: true });

  console.log(`\nOpenRouter test — ${VIDEO_IDS.length} video(s), ${MODELS.length} model(s)\n`);

  for (const videoId of VIDEO_IDS) {
    console.log(`${"=".repeat(78)}\n${videoId}\nhttps://youtu.be/${videoId}\n${"=".repeat(78)}`);
    const { title, description, transcript, transcriptNote, comments } = await gatherInputs(videoId);
    console.log(
      `inputs: transcript ${transcript.length} chars (${transcriptNote}); ` +
        `description ${description.length} chars; comments ${comments.length}`,
    );
    const user = buildLlmVideoPrompt({ title, description, transcript, transcriptNote, comments });

    for (const model of MODELS) {
      try {
        const r = await analyze(model, LLM_VIDEO_SYSTEM, user);
        const orNote = r.orCost != null ? ` (OR billed ${fmtUsd(r.orCost)})` : "";
        const schemaNote = r.schemaUsed ? "" : " [json_object fallback]";
        console.log(
          `\n--- ${r.label} --- ${r.usage.input} in / ${r.usage.output} out tok, ` +
            `${fmtUsd(r.cost)}${orNote}, ${(r.ms / 1000).toFixed(1)}s, finish=${r.finishReason}${schemaNote}` +
            (r.parseError ? `  PARSE ERROR: ${r.parseError}` : ""),
        );
        if (r.parsed) console.log(JSON.stringify(r.parsed, null, 2).slice(0, 2500));
        else console.log(r.raw.slice(0, 1500));

        writeFileSync(
          resolve(OUT_DIR, `${videoId}.${r.tag}.json`),
          JSON.stringify(
            { videoId, title, model: r.slug, usage: r.usage, cost: r.cost, orCost: r.orCost, ms: r.ms, schemaUsed: r.schemaUsed, analysis: r.parsed ?? r.raw },
            null,
            2,
          ),
        );
      } catch (e) {
        console.error(`  ${model.label} FAILED: ${String(e)}`);
      }
    }
    console.log("");
  }
  console.log(`JSON written to ${OUT_DIR}`);
}

main().catch((e) => {
  console.error(`fatal: ${String(e)}`);
  process.exit(1);
});
