/**
 * Estimate whether an image is AI-generated, via a Gemini vision model on
 * OpenRouter. Returns a structured verdict (likelihood 0-100 + reasoning).
 *
 * IMPORTANT: this is a HEURISTIC from visual cues, NOT a watermark check. For an
 * actual provenance verdict on OpenAI-generated images (C2PA + SynthID — OpenAI
 * embeds both since ~May 2026), use verify-openai-provenance.ts against OpenAI's
 * Verify tool. Treat this Gemini score as a soft signal only.
 *
 * Run:
 *   # YouTube video id (uses its thumbnail):
 *   pnpm --filter @datenkrake/worker exec tsx src/detect-ai-image.ts AL391nkWGIc
 *   # any image URL:
 *   pnpm --filter @datenkrake/worker exec tsx src/detect-ai-image.ts https://example.com/pic.jpg
 *   # local file:
 *   pnpm --filter @datenkrake/worker exec tsx src/detect-ai-image.ts ./pic.png
 */
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { readFileSync, existsSync } from "node:fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, "../../..");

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

const OR_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = process.env.AI_DETECT_MODEL ?? "google/gemini-2.5-flash";

const VERDICT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["ai_generated_likelihood", "verdict", "signals", "reasoning"],
  properties: {
    ai_generated_likelihood: { type: "integer", minimum: 0, maximum: 100 },
    verdict: { type: "string", enum: ["likely_ai", "uncertain", "likely_real"] },
    signals: {
      type: "array",
      items: { type: "string" },
      description: "Concrete visual cues that drove the score (e.g. 'warped hands', 'plastic skin', 'gibberish text').",
    },
    reasoning: { type: "string" },
  },
};

const SYSTEM =
  "You are a forensic image analyst. Judge ONLY from visible pixel cues whether an image is fully or partly AI-generated " +
  "(diffusion/GAN). You CANNOT read provenance watermarks like SynthID — do not claim to. Be calibrated: a normal " +
  "photograph with text/logo overlays (e.g. a YouTube thumbnail) is NOT by itself AI-generated. Reserve high scores for " +
  "concrete generation artifacts: anatomically wrong hands/teeth/eyes, melted/incoherent text, impossible geometry, " +
  "plastic over-smoothed skin, nonsensical background detail, mismatched lighting/shadows.";

async function resolveImage(arg: string): Promise<string> {
  // 1) bare YouTube video id (11 chars, url-safe) -> thumbnail
  if (/^[A-Za-z0-9_-]{11}$/.test(arg)) {
    const max = `https://i.ytimg.com/vi/${arg}/maxresdefault.jpg`;
    const r = await fetch(max, { method: "HEAD" });
    return r.ok ? max : `https://i.ytimg.com/vi/${arg}/hqdefault.jpg`;
  }
  // 2) remote URL -> pass through
  if (/^https?:\/\//i.test(arg)) return arg;
  // 3) local file -> data URL
  const buf = readFileSync(resolve(process.cwd(), arg));
  const ext = arg.toLowerCase().endsWith(".png") ? "png" : arg.toLowerCase().endsWith(".webp") ? "webp" : "jpeg";
  return `data:image/${ext};base64,${buf.toString("base64")}`;
}

async function detect(imageUrl: string) {
  const body = {
    model: MODEL,
    max_tokens: 700,
    messages: [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: [
          { type: "text", text: "Assess this image. Return the structured verdict." },
          { type: "image_url", image_url: { url: imageUrl } },
        ],
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: "ai_image_verdict", strict: true, schema: VERDICT_SCHEMA },
    },
    usage: { include: true },
  };
  const resp = await fetch(OR_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "X-Title": "datenkrake-ai-detect",
    },
    body: JSON.stringify(body),
  });
  const json = (await resp.json()) as any;
  if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${JSON.stringify(json).slice(0, 400)}`);
  const content = json.choices?.[0]?.message?.content ?? "{}";
  return { verdict: JSON.parse(content), cost: json.usage?.cost ?? null };
}

async function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.error("usage: detect-ai-image.ts <youtubeVideoId | imageUrl | localPath>");
    process.exit(1);
  }
  if (!process.env.OPENROUTER_API_KEY) {
    console.error("OPENROUTER_API_KEY not set. Aborting.");
    process.exit(1);
  }
  const imageUrl = await resolveImage(arg);
  console.log(`model  ${MODEL}\nimage  ${imageUrl.slice(0, 100)}\n${"=".repeat(70)}`);
  const { verdict, cost } = await detect(imageUrl);
  console.log(JSON.stringify(verdict, null, 2));
  if (cost != null) console.log(`\n(OpenRouter billed $${cost.toFixed(5)})`);
  console.log("\nNote: heuristic from pixels — NOT a SynthID watermark verdict.");
}

main().catch((e) => {
  console.error(`fatal: ${String(e)}`);
  process.exit(1);
});
