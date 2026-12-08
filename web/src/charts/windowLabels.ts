import type { Overlap, Sample } from "../domain/types";

export interface WindowLabel {
  key: number;
  text: string;
  x: number;
  flagged: boolean;
}

/**
 * Pick which window numbers to print on the trace. Flagged windows always
 * get a label (an overlapping pair shares one, "62–63"); plain ones are
 * dropped when they would collide with any label already placed.
 */
export function windowLabels(samples: Sample[], overlaps: Overlap[], x: (s: number) => number, minGap = 22): WindowLabel[] {
  const partnerOf = new Map(overlaps.map((o) => [o.rowB, o.rowA]));
  const joined = new Map(overlaps.map((o) => [o.rowA, `${o.rowA}–${o.rowB}`]));

  const flagged: WindowLabel[] = samples
    .filter((s) => s.flagged && !partnerOf.has(s.row))
    .map((s) => ({ key: s.row, text: joined.get(s.row) ?? String(s.row), x: x(s.startSeconds), flagged: true }));

  const placed = [...flagged];
  let last = -Infinity;
  for (const s of samples) {
    if (s.flagged) continue;
    const px = x(s.startSeconds);
    const clear = px - last >= minGap && placed.every((l) => Math.abs(l.x - px) >= minGap * (l.flagged ? 1.6 : 1));
    if (!clear) continue;
    placed.push({ key: s.row, text: String(s.row), x: px, flagged: false });
    last = px;
  }
  return placed;
}
