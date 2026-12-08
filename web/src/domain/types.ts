/** One analyzer record, reduced to the columns the study uses. */
export interface Reading {
  /** Milliseconds since 1970-01-01, read as UTC (the analyzer has no zone). */
  t: number;
  /** Original "Time Stamp" text, kept so the "." before ms is preserved. */
  stamp: string;
  co2: number;
  n2o: number;
}

export interface StartTime {
  /** Row number in the spreadsheet (1-based), shown as "N.º Excel". */
  row: number;
  /** Seconds since midnight. */
  seconds: number;
}

/** One measurement window and the readings inside it. */
export interface Window {
  row: number;
  /** Absolute start, ms (UTC). */
  start: number;
  /** Seconds since midnight, for display. */
  startSeconds: number;
  readings: Reading[];
}

export interface Overlap {
  rowA: number;
  rowB: number;
  startA: number;
  startB: number;
  seconds: number;
}

export interface Gap {
  from: string;
  to: string;
  seconds: number;
}

export interface Sample {
  row: number;
  start: number;
  startSeconds: number;
  count: number;
  co2Mean: number | null;
  n2oMean: number | null;
  countOk: boolean;
  late: boolean;
  /** Rows listed after this one that were measured before it. */
  measuredAfter: number[];
  overlaps: boolean;
  flagged: boolean;
  note: string;
}

export interface SessionResult {
  readings: Reading[];
  windows: Window[];
  samples: Sample[];
  overlaps: Overlap[];
  gaps: Gap[];
  windowSeconds: number;
  totalRows: number;
}
