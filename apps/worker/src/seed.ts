import { createDb, channels } from "@datenkrake/db";
import { env, createLogger } from "@datenkrake/shared";

const log = createLogger("seed");

const SEED_CHANNELS = [
  "UCM1jNA8DM90LE4ywxBe8RmA",
  "UCd-TcFifNC20TrnEiESNumw",
  "UCO7l1F-8kyiveCXyqlj96CA",
  "UCmFmdM1ZMo0xJW-A4vMrcfw",
  "UCNvXHh8fiVdYo4NkbHph-9w",
  "UC6tOdC66bmw1PTYZ9Mxup0g",
  "UC9GhECy9pXpEnzedm_w07wA",
  "UCe06G4hqXjUlYhB-rDmns4g",
  "UCoOZ8x60iJYz8aqpKZJ5Mkw",
  "UCiU--5PKQOMdfMTG7dTKc7g",
  "UCvgSyOl0NdnpBEYF7fX7Y_A",
  "UCkwdS6Kc2yibIyjM04A0bFQ",
  "UC9rJWdu8-jyyxo73DPevpKg",
  "UCYh0OOdITnYFgkO_vjuvupA",
  // batch 2 (2026-05-27)
  "UC0rgZGosPuTxo2sWM-8KLOg",
  "UCkiS_mf8Y6YkkVThPIn8uDQ",
  "UCRDCsZvUg75Bibp9qYbHivw",
  "UCaI0fhScgG93rrjX0J5hr9w",
  "UCgqVMEUtOJTby0udjMA_PYA",
  "UCDkSQpc1PUXPY0ipXTDUKjA",
  "UC0zj_ofOhrOkkXgLCRpOiBw",
  "UCOyx07uWVpEgQClNRz2x-gA",
  "UCPpzG1lA071gQegxfKoKiqQ",
  // batch 3 (2026-06-01)
  "UCl-yo1WhrZcGeCJF90jlUvg",
  // batch 4 (2026-06-02)
  "UCrtm7z0VFSjLSMMgjHTOcGA",
  "UC1t9VFj-O6YUDPQxaVg-NkQ",
  "UCXKmTBTiP4rH3hjGgyDH98Q",
  "UCz2tJ0QDNx8uA189xvMyMfA",
  "UCGhqHo8Qfv1WSqFvK2eLugA",
  "UCM7eEwh4LABV-lnG2yRdVFA",
  "UCVYMlBWR5WRXQBRwWeFLn0A",
  "UC8RvGxjoMXrUj5g6TTkJMEw",
  "UC-y96Krw0FjF9nJpF4Nbh9g",
  "UCiIVot3G9fFiKBTQB9THP7w",
  // batch 5 (2026-06-04)
  "UCQFKC_zmRnhR3DcGL4JtWuQ",
  // batch 6 (2026-06-05)
  "UCGzvjCcqc9U6KkmgNx9t6VA",
  // batch 7 (2026-06-19)
  "UC66phreQvczj6k74rwLCqLQ",
  "UCUCb8xPz36YBQrwlixHrZfw",
  "UCvU3GpIlqhoO64SKM53LEYw",
  "UC78B-KYk8lu9wCpJrMfY6aA",
  "UC5skEvfXKjNRnxtd5M5Yv9Q",
  "UCJyUUL1IvGZCMTKK_nAIINA",
  "UCbyW8m3hBRICIf4Oi4ZXN1g",
  "UCKubwNhhZgd7tn9K8VdwxkQ",
  "UCJJ0fiqPkZ3obx-JWU13YJQ",
  "UC-5KmnMSdcO0w1ignxi4Ofw",
  // batch 8 (2026-06-28)
  "UCXHn09U_ix_Lk4URSoAiDig",
];

const db = createDb(env.DATABASE_URL());

let inserted = 0;
for (const id of SEED_CHANNELS) {
  const r = await db.insert(channels).values({ id }).onConflictDoNothing();
  if ((r as unknown as { count?: number }).count !== 0) inserted++;
}
log.info(`seeded (or already present): ${SEED_CHANNELS.length} channels`);
process.exit(0);
