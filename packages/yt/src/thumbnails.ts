import sharp from "sharp";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

export type DownloadedThumb = {
  bytes: Buffer;
  contentLength: number;
  etag: string | null;
  width: number;
  height: number;
  phash: Buffer;
  storagePath: string;
};

/** Block-mean perceptual hash, 8x8 -> 64-bit Buffer. Fast, robust to JPEG re-encoding. */
export async function perceptualHash(bytes: Buffer): Promise<Buffer> {
  const gray = await sharp(bytes).greyscale().resize(8, 8, { fit: "fill" }).raw().toBuffer();
  let total = 0;
  for (const b of gray) total += b;
  const avg = total / gray.length;
  const out = Buffer.alloc(8);
  for (let i = 0; i < 64; i++) {
    if ((gray[i] ?? 0) >= avg) out[i >> 3]! |= 1 << (7 - (i & 7));
  }
  return out;
}

export async function downloadThumbnail(url: string, baseDir: string, videoId: string): Promise<DownloadedThumb> {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`thumb ${url} -> ${res.status}`);
  const ab = await res.arrayBuffer();
  const bytes = Buffer.from(ab);

  const meta = await sharp(bytes).metadata();
  const phash = await perceptualHash(bytes);

  const phashHex = phash.toString("hex");
  const dir = join(baseDir, videoId);
  await mkdir(dir, { recursive: true });
  const fileName = `${phashHex}.jpg`;
  const storagePath = join(dir, fileName);
  await writeFile(storagePath, bytes);

  return {
    bytes,
    contentLength: bytes.byteLength,
    etag: res.headers.get("etag"),
    width: meta.width ?? 0,
    height: meta.height ?? 0,
    phash,
    storagePath,
  };
}

/** Mirror a channel avatar or banner to disk. Files land under
 * `<baseDir>/channels/<channelId>/<kind>-<urlhash>.jpg`, inside the same tree
 * fastify-static already serves as /thumbs/ — so the browser URL falls out for
 * free. The URL hash in the name means a changed image (new googleusercontent
 * path) gets a new file and old versions stay on disk. */
export async function downloadChannelImage(
  url: string,
  baseDir: string,
  channelId: string,
  kind: "avatar" | "banner",
): Promise<{ storagePath: string; bytes: number }> {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`channel ${kind} ${url} -> ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  const dir = join(baseDir, "channels", channelId);
  await mkdir(dir, { recursive: true });
  const storagePath = join(dir, `${kind}-${quickHash(url)}.jpg`);
  await writeFile(storagePath, bytes);
  return { storagePath, bytes: bytes.byteLength };
}

export async function headEtag(url: string): Promise<string | null> {
  const res = await fetch(url, { method: "HEAD", headers: { "User-Agent": UA } });
  if (!res.ok) return null;
  return res.headers.get("etag");
}

export function thumbnailUrlFor(videoId: string, size: "max" | "hq" | "mq" | "sd" | "default" = "max"): string {
  const file = size === "max" ? "maxresdefault" : size === "hq" ? "hqdefault" : size === "mq" ? "mqdefault" : size === "sd" ? "sddefault" : "default";
  return `https://i.ytimg.com/vi/${videoId}/${file}.jpg`;
}

export function hammingDistance(a: Buffer, b: Buffer): number {
  let d = 0;
  for (let i = 0; i < a.length; i++) {
    let x = (a[i] ?? 0) ^ (b[i] ?? 0);
    while (x) {
      d += x & 1;
      x >>= 1;
    }
  }
  return d;
}

/** Generate a fake content hash from a string. Used when we don't have bytes yet. */
export function quickHash(s: string): string {
  return createHash("sha256").update(s).digest("hex").slice(0, 16);
}
