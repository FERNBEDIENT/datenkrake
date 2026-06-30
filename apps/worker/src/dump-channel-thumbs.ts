/**
 * Dump a channel's last-N videos and EVERY captured thumbnail variant to a local
 * dir, with a manifest.json. Feeds the headful-Chrome OpenAI-verify driver
 * (scratch/synthid-verify/browser-verify.mjs) so the browser can upload each file.
 *
 * Run (DB tunnel up, e.g. via `npm run local-dev` or the manual ssh -L):
 *   DATABASE_URL=postgres://... \
 *   pnpm --filter @datenkrake/worker exec tsx src/dump-channel-thumbs.ts spielundzeug 10 ./scratch/synthid-verify/thumbs
 */
import { fileURLToPath } from "node:url";
import { dirname, resolve, join } from "node:path";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createDb, sql } from "@datenkrake/db";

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

const THUMBS_BASE = (process.env.THUMBS_URL ?? "https://kiosk.datenkrake.gastspiel.rath.li").replace(/\/$/, "");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

const CHANNEL_QUERY = (process.argv[2] ?? "spielundzeug").toLowerCase();
const VIDEO_LIMIT = Number(process.argv[3] ?? 10);
const OUT_DIR = resolve(process.cwd(), process.argv[4] ?? "./scratch/synthid-verify/thumbs");

function thumbUrl(storagePath: string): string {
  const norm = storagePath.replace(/\\/g, "/");
  return `${THUMBS_BASE}/thumbs/${norm.split("/").slice(-2).join("/")}`;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL not set (need the SSH tunnel to the prod DB). Aborting.");
    process.exit(1);
  }
  const db = createDb(process.env.DATABASE_URL);

  const rows = (await db.execute(sql`
    WITH ch AS (
      SELECT id FROM channels
      WHERE lower(handle) LIKE ${"%" + CHANNEL_QUERY + "%"}
         OR lower(title)  LIKE ${"%" + CHANNEL_QUERY + "%"}
      ORDER BY (lower(handle) = ${CHANNEL_QUERY}) DESC NULLS LAST
      LIMIT 1
    ),
    vids AS (
      SELECT v.id,
             (SELECT vt.title FROM video_titles vt
               WHERE vt.video_id = v.id
               ORDER BY vt.is_canonical DESC, vt.last_seen_at DESC NULLS LAST
               LIMIT 1) AS title,
             v.published_at
      FROM videos v JOIN ch ON ch.id = v.channel_id
      ORDER BY v.published_at DESC NULLS LAST
      LIMIT ${VIDEO_LIMIT}
    )
    SELECT vids.id AS video_id, vids.title AS video_title, vids.published_at,
           t.id AS thumb_id, t.storage_path, t.width, t.height
    FROM vids
    JOIN thumbnails t ON t.video_id = vids.id
    ORDER BY vids.published_at DESC NULLS LAST, t.first_seen_at ASC
  `)) as unknown as Array<{
    video_id: string;
    video_title: string | null;
    published_at: string | null;
    thumb_id: number;
    storage_path: string;
    width: number | null;
    height: number | null;
  }>;

  if (rows.length === 0) {
    console.error(`No videos/thumbnails found for "${CHANNEL_QUERY}".`);
    process.exit(1);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  const manifest: Array<{
    thumb_id: number;
    video_id: string;
    video_title: string | null;
    published_at: string | null;
    file: string;
    width: number | null;
    height: number | null;
  }> = [];

  for (const r of rows) {
    const url = thumbUrl(r.storage_path);
    const file = `${r.thumb_id}.jpg`;
    try {
      const resp = await fetch(url, { headers: { "User-Agent": UA } });
      if (!resp.ok) throw new Error(`fetch ${resp.status}`);
      const bytes = Buffer.from(await resp.arrayBuffer());
      writeFileSync(join(OUT_DIR, file), bytes);
      manifest.push({
        thumb_id: r.thumb_id,
        video_id: r.video_id,
        video_title: r.video_title,
        published_at: r.published_at,
        file,
        width: r.width,
        height: r.height,
      });
      console.log(`saved ${file}  ${r.video_id}  ${(r.video_title ?? "").slice(0, 50)}`);
    } catch (e) {
      console.error(`SKIP ${r.thumb_id} (${url}): ${String(e).slice(0, 100)}`);
    }
  }

  const manifestPath = join(OUT_DIR, "manifest.json");
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  const videos = new Set(manifest.map((m) => m.video_id)).size;
  console.log(`\nmanifest: ${manifestPath}`);
  console.log(`${videos} videos · ${manifest.length} variant thumbnails dumped to ${OUT_DIR}`);
  process.exit(0);
}

main().catch((e) => {
  console.error(`fatal: ${String(e)}`);
  process.exit(1);
});
