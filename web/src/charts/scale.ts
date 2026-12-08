export type Scale = (value: number) => number;

export function linear(domain: [number, number], range: [number, number]): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  return (v) => r0 + ((v - d0) / span) * (r1 - r0);
}

/** Min/max with 8 % padding so lines never touch the panel edge. */
export function paddedExtent(values: number[]): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of values) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const pad = (hi - lo) * 0.08 || 1;
  return [lo - pad, hi + pad];
}

export function linePath(xs: number[], ys: number[], x: Scale, y: Scale): string {
  return xs.map((v, i) => `${i ? "L" : "M"}${x(v).toFixed(1)} ${y(ys[i] ?? 0).toFixed(1)}`).join("");
}

export function ticks([lo, hi]: [number, number], count: number): number[] {
  return Array.from({ length: count + 1 }, (_, i) => lo + ((hi - lo) * i) / count);
}
