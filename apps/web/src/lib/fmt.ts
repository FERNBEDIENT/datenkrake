export function fmtNum(n: number | string | null | undefined): string {
  if (n == null) return "-";
  const v = typeof n === "string" ? Number(n) : n;
  if (!isFinite(v)) return "-";
  return v.toLocaleString("de-DE");
}

// German-style compact notation, matching how German YouTube abbreviates:
// 1,2 Tsd. · 12 Tsd. · 1,2 Mio. · 1,3 Mrd. (comma decimal, space before unit).
export function fmtShort(n: number | string | null | undefined): string {
  if (n == null) return "-";
  const v = typeof n === "string" ? Number(n) : n;
  if (!isFinite(v)) return "-";
  const sign = v < 0 ? "-" : "";
  const abs = Math.abs(v);
  if (abs < 1000) return sign + fmtDec(abs, 0);
  if (abs < 1_000_000) return sign + fmtDec(abs / 1000, abs < 10_000 ? 1 : 0) + " Tsd.";
  if (abs < 1_000_000_000) return sign + fmtDec(abs / 1_000_000, abs < 10_000_000 ? 1 : 0) + " Mio.";
  return sign + fmtDec(abs / 1_000_000_000, abs < 10_000_000_000 ? 1 : 0) + " Mrd.";
}

// German decimal formatting (comma separator) with a fixed number of fraction digits.
export function fmtDec(n: number | string | null | undefined, digits = 1): string {
  if (n == null) return "-";
  const v = typeof n === "string" ? Number(n) : n;
  if (!isFinite(v)) return "-";
  return v.toLocaleString("de-DE", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function fmtDuration(s: number | null | undefined): string {
  if (!s) return "-";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export function fmtRelative(iso: string | null | undefined): string {
  if (!iso) return "-";
  const t = new Date(iso).getTime();
  if (!isFinite(t)) return "-";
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

export function fmtTs(iso: string | null | undefined): string {
  if (!iso) return "-";
  return new Date(iso).toISOString().slice(0, 19).replace("T", " ");
}
