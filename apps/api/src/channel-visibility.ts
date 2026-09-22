import { sql, channels, kioskChannelConfig, type DB } from "@datenkrake/db";

// Which channels the public kiosk shows. The dashboard settings page writes the
// choices; everything kiosk-facing reads them from here. A channel with no row
// counts as visible, so the table only ever lists explicit decisions.
//
// The games hit this on every deal, so the hidden set is cached in-process. The
// API runs as a single container (infra/compose.prod.yml), and the save path
// invalidates the cache directly, so the TTL is only a safety net for the day
// there is a second process.
const TTL_MS = 30_000;
let cache: { at: number; ids: Set<string> } | null = null;

export function invalidateChannelVisibility(): void {
  cache = null;
}

export async function getHiddenChannelIds(db: DB): Promise<Set<string>> {
  const now = Date.now();
  if (cache && now - cache.at < TTL_MS) return cache.ids;
  const rows = await db.execute<{ channel_id: string }>(sql`
    SELECT channel_id FROM ${kioskChannelConfig} WHERE visible = false
  `);
  // The empty set is cached too — "nothing hidden" is the normal state and the
  // one we must not pay a round-trip for on every game round.
  const ids = new Set(rows.map((r) => r.channel_id));
  cache = { at: now, ids };
  return ids;
}

// Persist a selection. The ids are taken from `channels`, never from the caller,
// so a stale or hand-made request can't write rows the FK would reject — and we
// write an explicit row for every channel so the state is unambiguous regardless
// of which channels existed when it was first saved.
export async function setChannelVisibility(
  db: DB,
  visibleIds: Set<string>,
): Promise<{ visible: number; hidden: number }> {
  const all = await db.select({ id: channels.id }).from(channels);
  if (all.length === 0) return { visible: 0, hidden: 0 };

  const rows = all.map((c) => sql`(${c.id}, ${visibleIds.has(c.id)}, now())`);
  await db.execute(sql`
    INSERT INTO ${kioskChannelConfig} (channel_id, visible, updated_at)
    VALUES ${sql.join(rows, sql`, `)}
    ON CONFLICT (channel_id) DO UPDATE
      SET visible = EXCLUDED.visible, updated_at = now()
  `);
  invalidateChannelVisibility();

  const visible = all.filter((c) => visibleIds.has(c.id)).length;
  return { visible, hidden: all.length - visible };
}
