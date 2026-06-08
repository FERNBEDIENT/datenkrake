// Shared helpers for the Upload-Rhythmus page (server + client).

// Stable per-channel accent colour, identical to the sidebar's `dot()` so a
// channel keeps the same swatch everywhere on the kiosk.
export function chanColor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
  return `hsl(${h}, 45%, 60%)`;
}

// Decimal hour (e.g. 14.5) → "14:30".
export function fmtClock(hour: number): string {
  let h = Math.floor(hour) % 24;
  let m = Math.round((hour - Math.floor(hour)) * 60);
  if (m === 60) {
    m = 0;
    h = (h + 1) % 24;
  }
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export const DOW_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
export const DOW_FULL = [
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
  "Sonntag",
];
