import { createLogger } from "@datenkrake/shared";
import { tick } from "./scheduler.js";

const log = createLogger("main");

const TICK_MS = 30_000;

async function loop() {
  while (true) {
    try {
      await tick();
    } catch (e) {
      log.error(`tick failed: ${String(e)}`);
    }
    await new Promise((r) => setTimeout(r, TICK_MS));
  }
}

log.info("worker starting");
loop().catch((e) => {
  log.error(`fatal: ${String(e)}`);
  process.exit(1);
});

process.on("SIGTERM", () => {
  log.info("SIGTERM, shutting down");
  process.exit(0);
});
