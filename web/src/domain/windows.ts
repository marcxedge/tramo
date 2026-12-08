import type { Gap, Overlap, Reading, Sample, SessionResult, StartTime, Window } from "./types";

const DAY_MS = 86_400_000;

/** First index whose time is >= t (readings sorted by time). */
function lowerBound(readings: Reading[], t: number): number {
  let lo = 0;
  let hi = readings.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (readings[mid]!.t < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Cut [start, start + windowSeconds) for every start time, using the date of
 * the first reading, and order the windows by real start time.
 * Mirrors extract_windows().
 */
export function extractWindows(readings: Reading[], starts: StartTime[], windowSeconds: number): Window[] {
  const day = Math.floor((readings[0]?.t ?? 0) / DAY_MS) * DAY_MS;
  return [...starts]
    .sort((a, b) => a.seconds - b.seconds || a.row - b.row)
    .map((s) => {
      const start = day + s.seconds * 1000;
      const from = lowerBound(readings, start);
      const to = lowerBound(readings, start + windowSeconds * 1000);
      return { row: s.row, start, startSeconds: s.seconds, readings: readings.slice(from, to) };
    });
}

/** Consecutive windows (chronological) that overlap. Mirrors find_overlaps(). */
export function findOverlaps(starts: StartTime[], windowSeconds: number): Overlap[] {
  const s = [...starts].sort((a, b) => a.seconds - b.seconds || a.row - b.row);
  const out: Overlap[] = [];
  for (let i = 1; i < s.length; i++) {
    const a = s[i - 1]!;
    const b = s[i]!;
    if (b.seconds < a.seconds + windowSeconds) {
      out.push({ rowA: a.row, rowB: b.row, startA: a.seconds, startB: b.seconds,
        seconds: a.seconds + windowSeconds - b.seconds });
    }
  }
  return out;
}

/** Gaps longer than `minSeconds` between consecutive readings. */
export function findGaps(readings: Reading[], minSeconds = 2): Gap[] {
  const gaps: Gap[] = [];
  for (let i = 1; i < readings.length; i++) {
    const dt = (readings[i]!.t - readings[i - 1]!.t) / 1000;
    if (dt > minSeconds) gaps.push({ from: readings[i - 1]!.stamp, to: readings[i]!.stamp, seconds: dt });
  }
  return gaps;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** Per-window counts, means and warnings. Mirrors summarise_windows(). */
export function summarise(windows: Window[], overlaps: Overlap[], windowSeconds: number): Sample[] {
  const overlapRows = new Set(overlaps.flatMap((o) => [o.rowA, o.rowB]));
  let maxSeen = -Infinity;
  return windows.map((w, i) => {
    const count = w.readings.length;
    const countOk = count >= windowSeconds && count <= windowSeconds + 1;
    // Measured out of list order: a later-listed row was already measured.
    const late = w.row < maxSeen;
    maxSeen = Math.max(maxSeen, w.row);
    const inOverlap = overlapRows.has(w.row);
    return {
      row: w.row,
      start: w.start,
      startSeconds: w.startSeconds,
      count,
      co2Mean: mean(w.readings.map((r) => r.co2)),
      n2oMean: mean(w.readings.map((r) => r.n2o)),
      countOk,
      late,
      measuredAfter: late ? windows.slice(0, i).filter((p) => p.row > w.row).map((p) => p.row) : [],
      overlaps: inOverlap,
      flagged: !countOk || inOverlap,
      note: !countOk
        ? `${count} datos (se esperaban ${windowSeconds}–${windowSeconds + 1})`
        : inOverlap
          ? "Se solapa con otra ventana"
          : late
            ? "Medida después que filas posteriores"
            : "",
    };
  });
}

/** Run the whole pipeline. Mirrors process_measurements(). */
export function processSession(readings: Reading[], starts: StartTime[], windowSeconds: number): SessionResult {
  const windows = extractWindows(readings, starts, windowSeconds);
  const overlaps = findOverlaps(starts, windowSeconds);
  return {
    readings,
    windows,
    samples: summarise(windows, overlaps, windowSeconds),
    overlaps,
    gaps: findGaps(readings),
    windowSeconds,
    totalRows: windows.reduce((n, w) => n + w.readings.length, 0),
  };
}
