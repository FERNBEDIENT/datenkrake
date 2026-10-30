// Number formatting follows kiosk_nako.md (repo root).

export const NBSP = "\u00a0"; // between a number and its unit: 12 Mio., 3 Std.
export const NNBSP = "\u202f"; // narrow, before the percent sign: 12 %
const MINUS = "\u2212";
const EMPTY = "–";

type Num = number | string | null | undefined;

function toNum(n: Num): number | null {
  if (n == null) return null;
  const v = typeof n === "string" ? Number(n) : n;
  return isFinite(v) ? v : null;
}

// Prefix a real minus sign, unless the formatted magnitude rounded to zero.
function withSign(v: number, magnitude: string): string {
  return v < 0 && /[1-9]/.test(magnitude) ? MINUS + magnitude : magnitude;
}

function fixed(abs: number, digits: number): string {
  return abs.toLocaleString("de-DE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

// Exact value with thousands separators. Use wherever a number is played,
// compared or counted (game answers, ranks, sample sizes, tooltips).
export function fmtNum(n: Num): string {
  const v = toNum(n);
  if (v == null) return EMPTY;
  return withSign(v, Math.abs(v).toLocaleString("de-DE"));
}

// Rounding steps per magnitude: exact up to 999, hundreds up to 99.999,
// thousands up to 999.999, then x,x Mio. · xx Mio. · x,x Mrd. · xx Mrd.
const SHORT_STEPS = [
  { below: 1e3, step: 1 },
  { below: 1e5, step: 100 },
  { below: 1e6, step: 1e3 },
  { below: 1e7, step: 1e5 },
  { below: 1e9, step: 1e6 },
  { below: 1e10, step: 1e8 },
  { below: Infinity, step: 1e9 },
];

// Round first, then pick the class: 999.600 becomes 1 Mio., not 1.000.000.
function roundShort(abs: number): number {
  for (const s of SHORT_STEPS) {
    if (abs >= s.below) continue;
    abs = Math.round(abs / s.step) * s.step;
    if (abs < s.below) return abs;
  }
  return abs;
}

// Rounded value for tiles, axes and running text: 1.200 · 12.300 · 123.000 ·
// 1,2 Mio. · 12 Mio. · 1,3 Mrd. No "k", no "Tsd.", and "1,0 Mio." is "1 Mio.".
export function fmtShort(n: Num): string {
  const v = toNum(n);
  if (v == null) return EMPTY;
  const r = roundShort(Math.abs(v));
  const whole = (x: number) => x.toLocaleString("de-DE", { maximumFractionDigits: 0 });
  const tenth = (x: number) => x.toLocaleString("de-DE", { maximumFractionDigits: 1 });
  let s: string;
  if (r < 1e6) s = whole(r);
  else if (r < 1e7) s = tenth(r / 1e6) + NBSP + "Mio.";
  else if (r < 1e9) s = whole(r / 1e6) + NBSP + "Mio.";
  else if (r < 1e10) s = tenth(r / 1e9) + NBSP + "Mrd.";
  else s = whole(r / 1e9) + NBSP + "Mrd.";
  return withSign(v, s);
}

// German decimal formatting (comma separator) with a fixed number of fraction digits.
export function fmtDec(n: Num, digits = 1): string {
  const v = toNum(n);
  if (v == null) return EMPTY;
  return withSign(v, fixed(Math.abs(v), digits));
}

// Rates, factors and averages: one decimal below 10 (2,4), whole numbers from
// 10 (12), and the compact format from 1.000.
export function fmtRate(n: Num): string {
  const v = toNum(n);
  if (v == null) return EMPTY;
  const abs = Math.abs(v);
  if (Math.round(abs * 10) / 10 < 10) return withSign(v, fixed(abs, 1));
  return fmtShort(v);
}

// Percent from a value already in percent (12.3, not 0.123): one decimal below
// 10, whole numbers from 10, narrow no-break space before the sign. `signed`
// is for changes (+12 %, −3 %, ±0 %); `digits` pins the precision for axis
// ticks and values that are whole by construction.
export function fmtPct(n: Num, opts: { signed?: boolean; digits?: number } = {}): string {
  const v = toNum(n);
  if (v == null) return EMPTY;
  const abs = Math.abs(v);
  const digits = opts.digits ?? (Math.round(abs * 10) / 10 < 10 ? 1 : 0);
  const s = fixed(abs, digits);
  const zero = !/[1-9]/.test(s);
  const sign = zero ? (opts.signed ? "±" : "") : v < 0 ? MINUS : opts.signed ? "+" : "";
  return sign + (zero ? "0" : s) + NNBSP + "%";
}

export function fmtDuration(s: number | null | undefined): string {
  if (!s) return EMPTY;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export function fmtRelative(iso: string | null | undefined): string {
  if (!iso) return EMPTY;
  const t = new Date(iso).getTime();
  if (!isFinite(t)) return EMPTY;
  const diff = Date.now() - t;
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return `vor ${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `vor ${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `vor ${hr}h`;
  const days = Math.floor(hr / 24);
  if (days < 30) return `vor ${days}T`;
  const months = Math.floor(days / 30);
  if (months < 12) return `vor ${months}Mo`;
  return `vor ${Math.floor(months / 12)}J`;
}

// Like fmtRelative, but spelled out for the kiosk: "vor 3 Tagen", not "vor 3T".
export function fmtAgo(iso: string | null | undefined): string {
  if (!iso) return EMPTY;
  const t = new Date(iso).getTime();
  if (!isFinite(t)) return EMPTY;
  const unit = (n: number, one: string, many: string) => `vor ${n}${NBSP}${n === 1 ? one : many}`;
  const min = Math.floor((Date.now() - t) / 60_000);
  if (min < 1) return "gerade eben";
  if (min < 60) return unit(min, "Minute", "Minuten");
  const hr = Math.floor(min / 60);
  if (hr < 24) return unit(hr, "Stunde", "Stunden");
  const days = Math.floor(hr / 24);
  if (days < 30) return unit(days, "Tag", "Tagen");
  const months = Math.floor(days / 30);
  if (months < 12) return unit(months, "Monat", "Monaten");
  return unit(Math.floor(months / 12), "Jahr", "Jahren");
}

// Date and time for visitors, in Berlin time: "14. Dez. 2022, 17:00 Uhr" (kiosk_nako.md).
// fmtTs below is the raw UTC form for the admin pages.
const MONTHS_SHORT = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."];
export function fmtDateTime(iso: string | null | undefined, opts: { time?: boolean } = {}): string {
  if (!iso) return EMPTY;
  const d = new Date(iso);
  if (!isFinite(d.getTime())) return EMPTY;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("de-DE", {
      timeZone: "Europe/Berlin",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  const date = `${Number(parts.day)}.${NBSP}${MONTHS_SHORT[Number(parts.month) - 1]}${NBSP}${parts.year}`;
  return opts.time === false ? date : `${date}, ${parts.hour}:${parts.minute}${NBSP}Uhr`;
}

export function fmtTs(iso: string | null | undefined): string {
  if (!iso) return EMPTY;
  return new Date(iso).toISOString().slice(0, 19).replace("T", " ");
}
