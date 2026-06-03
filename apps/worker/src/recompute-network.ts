// One-off: recompute the channel + commenter network caches immediately, bypassing
// the scheduler's 30-minute dedup bucket. Run on demand:
//   docker compose -f infra/compose.prod.yml --env-file .env run --rm recompute-network
import { createDb } from "@datenkrake/db";
import { createLogger, env } from "@datenkrake/shared";
import { analyzeNetwork } from "./jobs/analyze-network.js";
import { analyzeCommenterNetwork } from "./jobs/analyze-commenter-network.js";
import { analyzeKeywordNetwork } from "./jobs/analyze-keyword-network.js";
import { analyzeBrandNetwork } from "./jobs/analyze-brand-network.js";
import { analyzeTranscriptNetwork } from "./jobs/analyze-transcript-network.js";
import { analyzeThumbnailNetwork } from "./jobs/analyze-thumbnail-network.js";

const log = createLogger("recompute-network");
const db = createDb(env.DATABASE_URL());

await analyzeNetwork(db);
await analyzeCommenterNetwork(db);
await analyzeKeywordNetwork(db);
await analyzeBrandNetwork(db);
await analyzeTranscriptNetwork(db);
await analyzeThumbnailNetwork(db);
// Per-channel variants are filled by the scheduler's analyze-channel-graphs queue
// (one channel per job) to keep memory bounded — not here.
log.info("done");
process.exit(0);
