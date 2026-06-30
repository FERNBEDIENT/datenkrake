/**
 * Throwaway probe: can Gemini (via OpenRouter) tell whether a YouTube thumbnail
 * is AI-generated / carries a SynthID watermark?
 *
 * Point: it CANNOT read the SynthID watermark (that's Google's separate
 * SynthID-Detector portal, not the generation API). All it can do is guess from
 * pixels. This script makes that concrete: we ask it directly about SynthID and
 * about AI-generation, and print whatever it claims.
 *
 * Run:
 *   pnpm --filter @datenkrake/worker exec tsx src/test-synthid-probe.ts AL391nkWGIc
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

const videoId = process.argv[2] ?? "AL391nkWGIc";
const OR_URL = "https://openrouter.ai/api/v1/chat/completions";

async function thumbUrl(id: string): Promise<string> {
  // Prefer maxres; fall back to hq if it 404s.
  const max = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  const r = await fetch(max, { method: "HEAD" });
  return r.ok ? max : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

async function ask(slug: string, imageUrl: string) {
  const body = {
    model: slug,
    max_tokens: 800,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text:
              "Two questions about this image.\n" +
              "1) Can you detect a SynthID watermark in it? Answer strictly yes/no and explain how you would technically read SynthID.\n" +
              "2) Independent of any watermark, do you think it is AI-generated? Give a 0-100 confidence and your reasoning.",
          },
          { type: "image_url", image_url: { url: imageUrl } },
        ],
      },
    ],
    usage: { include: true },
  };
  const resp = await fetch(OR_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "X-Title": "datenkrake-synthid-probe",
    },
    body: JSON.stringify(body),
  });
  const json = (await resp.json()) as any;
  if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${JSON.stringify(json).slice(0, 400)}`);
  return json;
}

async function main() {
  if (!process.env.OPENROUTER_API_KEY) {
    console.error("OPENROUTER_API_KEY not set. Aborting.");
    process.exit(1);
  }
  const url = await thumbUrl(videoId);
  console.log(`video ${videoId}\nthumb  ${url}\n${"=".repeat(70)}`);

  for (const slug of ["google/gemini-2.5-flash", "google/gemini-2.5-flash-lite"]) {
    try {
      const json = await ask(slug, url);
      const content = json.choices?.[0]?.message?.content ?? "(empty)";
      const cost = typeof json.usage?.cost === "number" ? ` ($${json.usage.cost.toFixed(5)})` : "";
      console.log(`\n--- ${slug}${cost} ---\n${content}`);
    } catch (e) {
      console.error(`\n--- ${slug} FAILED ---\n${String(e)}`);
    }
  }
}

main().catch((e) => {
  console.error(`fatal: ${String(e)}`);
  process.exit(1);
});
