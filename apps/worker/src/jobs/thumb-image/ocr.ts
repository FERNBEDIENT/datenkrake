import { createWorker, type Worker as TWorker } from "tesseract.js";
import sharp from "sharp";

// One reused tesseract worker (German + English). Loaded lazily; the traineddata is
// fetched once on first use and cached under the thumbs volume.
let workerP: Promise<TWorker> | null = null;
function ocrWorker(): Promise<TWorker> {
  if (!workerP) {
    const cachePath = process.env.THUMB_DIR ? `${process.env.THUMB_DIR}/.tess` : undefined;
    workerP = createWorker(["deu", "eng"], 1, cachePath ? { cachePath } : undefined);
  }
  return workerP;
}

export type OcrResult = { textCoverage: number; textWords: number };

/** Measure how much text overlay a thumbnail carries: word count and the fraction of
 * the image area covered by word bounding boxes (a clickbait-text proxy). Best-effort. */
export async function ocrTextAmount(bytes: Buffer): Promise<OcrResult | null> {
  try {
    // Downscale for speed; ~600px wide is plenty for overlay text.
    const img = await sharp(bytes).resize({ width: 600, withoutEnlargement: true }).grayscale().normalise().png().toBuffer();
    const meta = await sharp(img).metadata();
    const area = (meta.width ?? 1) * (meta.height ?? 1);

    const worker = await ocrWorker();
    const { data } = await worker.recognize(img, {}, { blocks: true });

    // tesseract.js v5 nests words under blocks → paragraphs → lines → words.
    type W = { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } };
    const words: W[] = [];
    const d = data as unknown as {
      words?: W[];
      blocks?: Array<{ paragraphs?: Array<{ lines?: Array<{ words?: W[] }> }> }>;
    };
    if (d.words?.length) words.push(...d.words);
    for (const blk of d.blocks ?? [])
      for (const par of blk.paragraphs ?? [])
        for (const line of par.lines ?? [])
          for (const w of line.words ?? []) words.push(w);

    let covered = 0;
    let count = 0;
    for (const w of words) {
      if (!w.text || w.text.trim().length < 2 || w.confidence < 55) continue;
      count++;
      covered += Math.max(0, w.bbox.x1 - w.bbox.x0) * Math.max(0, w.bbox.y1 - w.bbox.y0);
    }
    return { textCoverage: Math.min(1, Math.round((covered / area) * 1000) / 1000), textWords: count };
  } catch {
    return null;
  }
}
