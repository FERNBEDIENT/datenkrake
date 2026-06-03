export function fmtNum(n: number | string | null | undefined): string {
  if (n == null) return "-";
  const v = typeof n === "string" ? Number(n) : n;
  if (!isFinite(v)) return "-";
  return v.toLocaleString("de-DE");
}

export function fmtShort(n: number | string | null | undefined): string {
  if (n == null) return "-";
  const v = typeof n === "string" ? Number(n) : n;
  if (!isFinite(v)) return "-";
  if (v < 1000) return String(v);
  if (v < 1_000_000) return (v / 1000).toFixed(v < 10_000 ? 1 : 0) + "K";
  if (v < 1_000_000_000) return (v / 1_000_000).toFixed(v < 10_000_000 ? 1 : 0) + "M";
  return (v / 1_000_000_000).toFixed(1) + "B";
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
