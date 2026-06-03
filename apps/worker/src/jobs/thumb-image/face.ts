import * as ort from "onnxruntime-node";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

// Ultra-Light-Fast-Generic-Face-Detector (RFB-320). Input 1x3x240x320 RGB,
// normalised (x-127)/128. Outputs scores [1,N,2] and boxes [1,N,4] (normalised).
const MODEL = fileURLToPath(new URL("../../../assets/ultraface-RFB-320.onnx", import.meta.url));
const IN_W = 320;
const IN_H = 240;
const SCORE_THRESH = 0.7;
const IOU_THRESH = 0.3;

let sessionP: Promise<ort.InferenceSession> | null = null;
function session(): Promise<ort.InferenceSession> {
  if (!sessionP) sessionP = ort.InferenceSession.create(MODEL, { intraOpNumThreads: 1, interOpNumThreads: 1 });
  return sessionP;
}

type Box = { x1: number; y1: number; x2: number; y2: number; score: number };

function iou(a: Box, b: Box): number {
  const x1 = Math.max(a.x1, b.x1);
  const y1 = Math.max(a.y1, b.y1);
  const x2 = Math.min(a.x2, b.x2);
  const y2 = Math.min(a.y2, b.y2);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const areaA = (a.x2 - a.x1) * (a.y2 - a.y1);
  const areaB = (b.x2 - b.x1) * (b.y2 - b.y1);
  return inter / (areaA + areaB - inter + 1e-9);
}

function nms(boxes: Box[]): Box[] {
  const sorted = [...boxes].sort((a, b) => b.score - a.score);
  const keep: Box[] = [];
  for (const box of sorted) {
    if (keep.every((k) => iou(k, box) < IOU_THRESH)) keep.push(box);
  }
  return keep;
}

export type FaceResult = { faces: number; biggestFaceFrac: number };

/** Detect faces in a thumbnail; returns count and the area fraction of the biggest
 * face (0..1 of the image). Returns null if inference fails (kept best-effort). */
export async function detectFaces(bytes: Buffer): Promise<FaceResult | null> {
  try {
    const { data } = await sharp(bytes)
      .removeAlpha()
      .resize(IN_W, IN_H, { fit: "fill" })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const n = IN_W * IN_H;
    const input = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) {
      input[i] = (data[i * 3]! - 127) / 128; // R plane
      input[n + i] = (data[i * 3 + 1]! - 127) / 128; // G plane
      input[2 * n + i] = (data[i * 3 + 2]! - 127) / 128; // B plane
    }

    const sess = await session();
    const tensor = new ort.Tensor("float32", input, [1, 3, IN_H, IN_W]);
    const out = await sess.run({ [sess.inputNames[0]!]: tensor });

    let scores: ort.Tensor | undefined;
    let boxes: ort.Tensor | undefined;
    for (const name of sess.outputNames) {
      const t = out[name]!;
      if (t.dims[2] === 2) scores = t;
      else if (t.dims[2] === 4) boxes = t;
    }
    if (!scores || !boxes) return null;

    const sd = scores.data as Float32Array;
    const bd = boxes.data as Float32Array;
    const num = scores.dims[1]!;
    const cand: Box[] = [];
    for (let i = 0; i < num; i++) {
      const p = sd[i * 2 + 1]!; // face class probability
      if (p < SCORE_THRESH) continue;
      const x1 = bd[i * 4]!;
      const y1 = bd[i * 4 + 1]!;
      const x2 = bd[i * 4 + 2]!;
      const y2 = bd[i * 4 + 3]!;
      if (x2 <= x1 || y2 <= y1) continue;
      cand.push({ x1, y1, x2, y2, score: p });
    }
    const kept = nms(cand);
    let biggest = 0;
    for (const k of kept) biggest = Math.max(biggest, (k.x2 - k.x1) * (k.y2 - k.y1));
    return { faces: kept.length, biggestFaceFrac: Math.min(1, Math.round(biggest * 1000) / 1000) };
  } catch {
    return null;
  }
}
