function req(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined) throw new Error(`missing env ${name}`);
  return v;
}

function int(name: string, fallback: number): number {
  const v = process.env[name];
  if (!v) return fallback;
  const n = parseInt(v, 10);
  if (!isFinite(n)) throw new Error(`invalid int env ${name}=${v}`);
  return n;
}

function bool(name: string, fallback: boolean): boolean {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  return v === "1" || v.toLowerCase() === "true";
}

export const env = {
  DATABASE_URL: () => req("DATABASE_URL", "postgres://datenkrake:datenkrake@localhost:5433/datenkrake"),
  REDIS_URL: () => req("REDIS_URL", "redis://localhost:6380"),
  API_PORT: () => int("API_PORT", 3011),
  WEB_PORT: () => int("WEB_PORT", 3010),
  PUBLIC_URL: () => req("PUBLIC_URL", "http://localhost:3010"),
  YOUTUBE_API_KEY: () => process.env.YOUTUBE_API_KEY ?? "",
  ADMIN_USER: () => req("ADMIN_USER", "admin"),
  ADMIN_PASS: () => req("ADMIN_PASS", "change-me"),
  THUMB_DIR: () => req("THUMB_DIR", "./data/thumbs"),
  DISCOVER_INTERVAL_MS: () => int("DISCOVER_INTERVAL_MS", 5 * 60 * 1000),
  HOT_INTERVAL_MS: () => int("HOT_INTERVAL_MS", 5 * 60 * 1000),
  WARM_INTERVAL_MS: () => int("WARM_INTERVAL_MS", 60 * 60 * 1000),
  COOL_INTERVAL_MS: () => int("COOL_INTERVAL_MS", 6 * 60 * 60 * 1000),
  COLD_INTERVAL_MS: () => int("COLD_INTERVAL_MS", 24 * 60 * 60 * 1000),
  VARIANT_SEARCH_REPEATS: () => int("VARIANT_SEARCH_REPEATS", 10),
  // Videos older than this no longer run the A/B variant search loop (title/thumbnail
  // experiments only happen shortly after upload); we just refresh the canonical thumbnail.
  VARIANT_MAX_AGE_DAYS: () => int("VARIANT_MAX_AGE_DAYS", 15),
  MAX_VIDEOS_PER_CHANNEL: () => int("MAX_VIDEOS_PER_CHANNEL", 2000),
  COMMENTS_PER_VIDEO: () => int("COMMENTS_PER_VIDEO", 500),
  // Heavy network/keyword/thumbnail map recomputation. Disable to relieve memory
  // pressure on the swap-less box; the kiosk keeps serving the last computed maps.
  MAPS_ENABLED: () => bool("MAPS_ENABLED", true),
};

export function nowIso(): string {
  return new Date().toISOString();
}
