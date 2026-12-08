import type { Reading } from "./types";

export const ANALYZER_COLUMNS = ["Time Stamp", "CO2 (ppm)", "N2O (ppm)"] as const;
const STAMP = /^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2}):(\d{2})(?:\.(\d{1,6}))?$/;

/** Parse "MM/DD/YYYY hh:mm:ss.mmm" as UTC milliseconds, or NaN. */
export function parseStamp(text: string): number {
  const m = STAMP.exec(text.trim());
  if (!m) return NaN;
  const [, mo, d, y, h, mi, s, frac = "0"] = m;
  const ms = Math.round(Number(`0.${frac}`) * 1000);
  return Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s), ms);
}

const clean = (cell: string) => cell.trim().replace(/^"(.*)"$/, "$1");

/**
 * Read the analyzer CSV export and keep only Time Stamp, CO2 and N2O.
 * Mirrors read_analyzer() in R/gas_windows.R. Returns readings sorted by time.
 */
export function parseAnalyzer(text: string): Reading[] {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/);
  const header = (lines[0] ?? "").split(",").map(clean);
  const missing = ANALYZER_COLUMNS.filter((c) => !header.includes(c));
  if (missing.length > 0) {
    throw new Error(`El archivo del analizador no tiene las columnas: ${missing.join(", ")}.`);
  }
  const [iT, iC, iN] = ANALYZER_COLUMNS.map((c) => header.indexOf(c)) as [number, number, number];

  const readings: Reading[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || !line.trim()) continue;
    const cells = line.split(",");
    const stamp = clean(cells[iT] ?? "");
    const t = parseStamp(stamp);
    if (Number.isNaN(t)) {
      throw new Error(
        `No se pudo leer el Time Stamp en la fila ${i + 1} ("${stamp}"). Formato esperado: MM/DD/AAAA hh:mm:ss.mmm.`,
      );
    }
    readings.push({ t, stamp, co2: Number(clean(cells[iC] ?? "")), n2o: Number(clean(cells[iN] ?? "")) });
  }
  if (readings.length === 0) throw new Error("El archivo del analizador no tiene filas de datos.");
  return readings.sort((a, b) => a.t - b.t);
}
