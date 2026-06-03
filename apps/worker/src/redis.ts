import IORedis from "ioredis";
import { env } from "@datenkrake/shared";

export function createRedis() {
  return new IORedis(env.REDIS_URL(), { maxRetriesPerRequest: null });
}
