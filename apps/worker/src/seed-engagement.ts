import { createDb, channels, videos, videoStats, inArray } from "@datenkrake/db";
import { env, createLogger } from "@datenkrake/shared";

// -----------------------------------------------------------------------------
// Local-only seeder for the kiosk "Aktivität" tab.
//
// The engagement-timing endpoint derives "when is being viewed/liked/commented"
// from the *gain between consecutive `video_stats` snapshots*. To exercise it
// without the real poller we fabricate a dense 5-minute snapshot series whose
// cumulative counters grow faster during weekday evenings (Europe/Berlin), so the
// resulting heatmaps show an obvious, recognisable pattern.
//
// Run against the local dev DB (compose.dev.yml):  pnpm dev:seed:engagement
// Idempotent: it wipes the test videos' prior stats before regenerating.
// -----------------------------------------------------------------------------

const log = createLogger("seed-engagement");
const db = createDb(env.DATABASE_URL());

const DAYS = 21;
const STEP_MS = 5 * 60 * 1000; // matches the 5-min hot-poll cadence

const TEST_CHANNELS = [
  { id: "UCtestALPHA0000000000aa", title: "Test Kanal Alpha", handle: "@test-alpha" },
  { id: "UCtestBETA00000000000bb", title: "Test Kanal Beta", handle: "@test-beta" },
];

// Per-video scale → roughly how many views each 5-min step adds at peak.
const TEST_VIDEOS = [
  { id: "vtest_alpha_01", channelId: TEST_CHANNELS[0]!.id, scale: 28 },
  { id: "vtest_alpha_02", channelId: TEST_CHANNELS[0]!.id, scale: 14 },
  { id: "vtest_alpha_03", channelId: TEST_CHANNELS[0]!.id, scale: 6 },
  { id: "vtest_beta_01", channelId: TEST_CHANNELS[1]!.id, scale: 22 },
  { id: "vtest_beta_02", channelId: TEST_CHANNELS[1]!.id, scale: 9 },
];

// Berlin-local weekday (1=Mon..7=Sun) + hour for a given instant, DST-safe.
const berlinDowHour = (d: Date): { dow: number; hour: number } => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin",
    weekday: "short",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const wd = parts.find((p) => p.type === "weekday")!.value;
  const hour = Number(parts.find((p) => p.type === "hour")!.value) % 24;
  const map: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  return { dow: map[wd] ?? 1, hour };
};

// Engagement is low overnight, moderate by day, and peaks 18:00–22:00.
const hourWeight = (h: number): number => {
  if (h >= 18 && h <= 22) return 1.0;
  if (h >= 11 && h <= 17) return 0.55;
  if (h >= 7 && h <= 10) return 0.35;
  if (h >= 23 || h <= 1) return 0.18;
  return 0.06; // 02:00–06:00
};
// Weekdays busier than weekends.
const dowWeight = (d: number): number => (d <= 5 ? 1.0 : 0.6);

async function main() {
  // 1) channels
  for (const c of TEST_CHANNELS) {
    await db
      .insert(channels)
      .values({ id: c.id, title: c.title, handle: c.handle })
      .onConflictDoNothing();
  }

  // 2) videos
  const now = Date.now();
  const publishedAt = new Date(now - (DAYS + 3) * 86400_000);
  for (const v of TEST_VIDEOS) {
    await db
      .insert(videos)
      .values({
        id: v.id,
        channelId: v.channelId,
        publishedAt,
        durationS: 600,
        isShort: false,
        tier: "hot",
        lastPolledAt: new Date(now),
      })
      .onConflictDoNothing();
  }

  // 3) fresh synthetic stats series
  const ids = TEST_VIDEOS.map((v) => v.id);
  await db.delete(videoStats).where(inArray(videoStats.videoId, ids));

  const start = now - DAYS * 86400_000;
  let totalRows = 0;
  for (const v of TEST_VIDEOS) {
    // Views + likes — mirrors the real poller (views from /player, likes from /next).
    // Comments stay null: comment timing comes from the comments table, not snapshots.
    let views = 500 + Math.floor(Math.random() * 4000);
    let likes = Math.floor(views * 0.04);
    const batch: { videoId: string; observedAt: Date; views: number; likes: number; comments: null }[] = [];
    for (let t = start; t <= now; t += STEP_MS) {
      const { dow, hour } = berlinDowHour(new Date(t));
      const w = hourWeight(hour) * dowWeight(dow);
      const vInc = Math.round(v.scale * w * (0.4 + Math.random() * 1.2));
      views += vInc;
      likes += Math.round(vInc * (0.02 + Math.random() * 0.03));
      batch.push({ videoId: v.id, observedAt: new Date(t), views, likes, comments: null });
    }
    for (let i = 0; i < batch.length; i += 500) {
      await db.insert(videoStats).values(batch.slice(i, i + 500)).onConflictDoNothing();
    }
    totalRows += batch.length;
    log.info(`  ${v.id}: ${batch.length} snapshots, final views=${views}`);
  }

  log.info(`seeded ${TEST_VIDEOS.length} videos / ${totalRows} stat rows across ${TEST_CHANNELS.length} channels`);
  process.exit(0);
}

main().catch((err) => {
  log.error(err instanceof Error ? err.stack ?? err.message : String(err));
  process.exit(1);
});
