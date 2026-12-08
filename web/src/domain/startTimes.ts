import type { StartTime } from "./types";

/** A cell value as it comes from a spreadsheet or a text line. */
export type CellValue = number | string | Date | boolean | null | undefined;

const HMS = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

/**
 * Convert one cell (Excel day fraction, Date or "hh:mm[:ss]" text) to seconds
 * since midnight, or null when it is not a time. Mirrors to_seconds_of_day().
 */
export function toSecondsOfDay(value: CellValue): number | null {
  if (value === null || value === undefined || typeof value === "boolean") return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? null
      : value.getUTCHours() * 3600 + value.getUTCMinutes() * 60 + value.getUTCSeconds();
  }
  if (typeof value === "number") return Number.isFinite(value) ? Math.round((value % 1) * 86400) : null;
  const m = HMS.exec(value.trim());
  if (!m) return null;
  const [h, mi, s] = [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
  if (h > 23 || mi > 59 || s > 59) return null;
  return h * 3600 + mi * 60 + s;
}

const isBlank = (v: CellValue) => v === null || v === undefined || (typeof v === "string" && v.trim() === "");

/**
 * Turn the first column into start times. A non-time first cell is a header;
 * blank rows are skipped but keep their position. `firstRow` is the sheet row
 * number of cells[0]. Mirrors read_start_times().
 */
export function startTimesFromCells(cells: CellValue[], firstRow = 1): StartTime[] {
  const parsed = cells.map((v, i) => ({ row: firstRow + i, value: v, seconds: toSecondsOfDay(v) }));
  const invalid = parsed.filter((p) => p.seconds === null && !isBlank(p.value));
  if (invalid[0] && invalid[0] === parsed[0]) invalid.shift(); // header row
  if (invalid.length > 0) {
    throw new Error(
      `Hay celdas que no son horas en las filas: ${invalid.map((p) => p.row).join(", ")}. Usa el formato hh:mm:ss.`,
    );
  }
  const times = parsed
    .filter((p) => p.seconds !== null)
    .map((p) => ({ row: p.row, seconds: p.seconds as number }));
  if (times.length === 0) throw new Error("No se encontró ninguna hora en la primera columna.");
  return times;
}

/** Start times from a .csv/.txt with one time per line (first field). */
export function startTimesFromText(text: string): StartTime[] {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).map((l) => l.split(/[,;\t]/)[0] ?? "");
  while (lines.length > 0 && lines[lines.length - 1]!.trim() === "") lines.pop();
  return startTimesFromCells(lines);
}
