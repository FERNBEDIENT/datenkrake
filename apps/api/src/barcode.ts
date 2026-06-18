import { createDb, sql } from "@datenkrake/db";
import { prominentHex } from "@datenkrake/yt";

// One stripe per dated video, oldest first. `hex` is the dominant (saturation-
// weighted) colour of the video's current thumbnail, or null when the thumbnail
// hasn't been through the feature pipeline yet — the client renders those grey.
export type BarcodeStripe = {
  id: string;
  published_at: string;
  title: string | null;
  hex: string | null;
};

export type ChannelBarcode = {
  generatedAt: string;
  total: number;
  colored: number;
  stripes: BarcodeStripe[];
};

function hexOf(d: Record<string, unknown> | null): string | null {
  if (!d) return null;
  if (typeof d.prominentHex === "string") return d.prominentHex;
  const dom = d.dominant as Array<{ hex: string; frac: number }> | undefined;
  if (!Array.isArray(dom) || dom.length === 0) return null;
  return prominentHex(dom);
}

export async function computeChannelBarcode(
  db: ReturnType<typeof createDb>,
  channelId: string,
): Promise<ChannelBarcode> {
  const rows = await db.execute<{
    id: string;
    published_at: string;
    title: string | null;
    data: Record<string, unknown> | null;
  }>(sql`
    SELECT v.id, v.published_at, ct.title, tf.data
    FROM videos v
    LEFT JOIN thumbnail_features tf ON tf.video_id = v.id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles
      WHERE video_id = v.id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON true
    WHERE v.channel_id = ${channelId} AND v.published_at IS NOT NULL
    ORDER BY v.published_at ASC
    LIMIT 5000
  `);

  const stripes: BarcodeStripe[] = rows.map((r) => ({
    id: r.id,
    published_at: r.published_at,
    title: r.title,
    hex: hexOf(r.data),
  }));

  return {
    generatedAt: new Date().toISOString(),
    total: stripes.length,
    colored: stripes.filter((s) => s.hex !== null).length,
    stripes,
  };
}
