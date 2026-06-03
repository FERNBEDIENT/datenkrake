// One-off: recompute ONLY the keyword map, in its own process. The full
// recompute-network holds the large commenter map in memory at the same time, which
// OOM-kills on the memory-tight host; running keywords in isolation keeps peak low.
//   docker compose -f infra/compose.prod.yml --env-file .env run --rm recompute-keywords
import { createDb } from "@datenkrake/db";
import { createLogger, env } from "@datenkrake/shared";
import { analyzeKeywordNetwork } from "./jobs/analyze-keyword-network.js";

const log = createLogger("recompute-keywords");
const db = createDb(env.DATABASE_URL());

await analyzeKeywordNetwork(db);
log.info("done");
process.exit(0);
