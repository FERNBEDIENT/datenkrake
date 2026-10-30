// Share of the total that the top `t` (0..1) of items hold, read off a Lorenz curve
// (points ascending: p = share of items, q = share of the total they hold). This is how the
// kiosk says "1 % der Kommentare hat 40 % aller Likes" instead of showing a Gini coefficient.
export function topShare(points: { p: number; q: number }[], t: number): number | null {
  if (points.length < 2) return null;
  const at = 1 - t;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    if (b.p >= at) {
      const q = b.p === a.p ? b.q : a.q + ((at - a.p) / (b.p - a.p)) * (b.q - a.q);
      return Math.max(0, Math.min(1, 1 - q));
    }
  }
  return null;
}
