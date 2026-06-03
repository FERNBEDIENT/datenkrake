import sharp from "sharp";

export type DominantColor = { hex: string; frac: number };

export type ColorFeatures = {
  width: number;
  height: number;
  brightness: number; // mean luminance 0..1
  contrast: number; // stddev of luminance 0..1
  saturation: number; // mean HSV saturation 0..1
  colorfulness: number; // Hasler-Süsstrunk, ~0..1 (normalised)
  busyness: number; // mean gradient magnitude 0..1 (visual clutter)
  warmRatio: number; // fraction of pixels with warm hue (reds/oranges/yellows)
  avgHex: string;
  prominentHex: string; // eye-catching colour (area × saturation)
  dominant: DominantColor[]; // up to 5, by population
};

function toHex(r: number, g: number, b: number): string {
  const h = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return [128, 128, 128];
  const v = parseInt(m[1]!, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

/** The visually prominent colour of a dominant-palette: the swatch that maximises
 * area × saturation, so we get the eye-catching colour rather than a dark/neutral
 * background (which is usually the single largest swatch). */
export function prominentHex(dominant: Array<{ hex: string; frac: number }> | undefined | null): string {
  if (!dominant || dominant.length === 0) return "#808080";
  let best = dominant[0]!.hex;
  let bestScore = -Infinity;
  for (const d of dominant) {
    const [r, g, b] = hexToRgb(d.hex);
    const { s } = rgbToHsv(r, g, b);
    const score = d.frac * (0.2 + s);
    if (score > bestScore) {
      bestScore = score;
      best = d.hex;
    }
  }
  return best;
}

function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

/** k-means over a downsampled pixel set; returns clusters sorted by population. */
function kmeans(pixels: number[][], k: number, iters = 8): Array<{ c: number[]; frac: number }> {
  if (pixels.length === 0) return [];
  k = Math.min(k, pixels.length);
  // deterministic seeding: spread across the sorted-by-luminance pixels
  const sorted = [...pixels].sort((a, b) => a[0]! + a[1]! + a[2]! - (b[0]! + b[1]! + b[2]!));
  const centers: number[][] = [];
  for (let i = 0; i < k; i++) centers.push(sorted[Math.floor(((i + 0.5) / k) * sorted.length)]!.slice());
  const assign = new Array<number>(pixels.length).fill(0);
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < pixels.length; i++) {
      const px = pixels[i]!;
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const cc = centers[c]!;
        const dr = px[0]! - cc[0]!;
        const dg = px[1]! - cc[1]!;
        const db = px[2]! - cc[2]!;
        const d = dr * dr + dg * dg + db * db;
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      assign[i] = best;
    }
    const sums = Array.from({ length: k }, () => ({ r: 0, g: 0, b: 0, n: 0 }));
    for (let i = 0; i < pixels.length; i++) {
      const px = pixels[i]!;
      const s = sums[assign[i]!]!;
      s.r += px[0]!;
      s.g += px[1]!;
      s.b += px[2]!;
      s.n++;
    }
    for (let c = 0; c < k; c++) {
      const s = sums[c]!;
      if (s.n > 0) centers[c] = [s.r / s.n, s.g / s.n, s.b / s.n];
    }
  }
  const counts = new Array<number>(k).fill(0);
  for (const a of assign) counts[a] = (counts[a] ?? 0) + 1;
  return centers
    .map((c, i) => ({ c, frac: (counts[i] ?? 0) / pixels.length }))
    .sort((a, b) => b.frac - a.frac);
}

/** Compute colour/structure features from a thumbnail's bytes. Cheap (sharp only). */
export async function imageColorFeatures(bytes: Buffer): Promise<ColorFeatures> {
  const meta = await sharp(bytes).metadata();
  // Downscale to a small fixed grid for stable, fast stats.
  const W = 64;
  const H = 36;
  const { data } = await sharp(bytes).removeAlpha().resize(W, H, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });

  const n = W * H;
  let sumL = 0;
  let sumL2 = 0;
  let sumS = 0;
  let warm = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  const rg: number[] = [];
  const yb: number[] = [];
  const lum = new Float64Array(n);
  const pixels: number[][] = [];
  for (let i = 0; i < n; i++) {
    const r = data[i * 3]!;
    const g = data[i * 3 + 1]!;
    const b = data[i * 3 + 2]!;
    sumR += r;
    sumG += g;
    sumB += b;
    const L = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    lum[i] = L;
    sumL += L;
    sumL2 += L * L;
    const { h, s } = rgbToHsv(r, g, b);
    sumS += s;
    if ((h < 60 || h >= 330) && s > 0.25) warm++;
    rg.push(r - g);
    yb.push(0.5 * (r + g) - b);
    pixels.push([r, g, b]);
  }
  const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  const std = (a: number[], m: number) => Math.sqrt(a.reduce((s, x) => s + (x - m) * (x - m), 0) / a.length);
  const mRg = mean(rg);
  const mYb = mean(yb);
  const colorfulnessRaw = Math.sqrt(std(rg, mRg) ** 2 + std(yb, mYb) ** 2) + 0.3 * Math.sqrt(mRg * mRg + mYb * mYb);

  // busyness: mean absolute luminance gradient across the grid
  let grad = 0;
  let gradN = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (x + 1 < W) {
        grad += Math.abs(lum[i]! - lum[i + 1]!);
        gradN++;
      }
      if (y + 1 < H) {
        grad += Math.abs(lum[i]! - lum[i + W]!);
        gradN++;
      }
    }
  }

  const brightness = sumL / n;
  const km = kmeans(pixels, 5);
  const dominant = km.map((d) => ({ hex: toHex(d.c[0]!, d.c[1]!, d.c[2]!), frac: Math.round(d.frac * 1000) / 1000 }));

  return {
    width: meta.width ?? 0,
    height: meta.height ?? 0,
    brightness,
    contrast: Math.sqrt(Math.max(0, sumL2 / n - brightness * brightness)),
    saturation: sumS / n,
    colorfulness: Math.min(1, colorfulnessRaw / 150),
    busyness: Math.min(1, (grad / gradN) * 4),
    warmRatio: warm / n,
    avgHex: toHex(sumR / n, sumG / n, sumB / n),
    prominentHex: prominentHex(dominant),
    dominant,
  };
}
