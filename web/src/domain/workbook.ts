import * as XLSX from "xlsx";
import type { Window } from "./types";
import { startTimesFromCells, startTimesFromText, type CellValue } from "./startTimes";
import type { StartTime } from "./types";

export const OUTPUT_COLUMNS = ["N.º Excel", "Hora inicio", "Time Stamp", "CO2 (ppm)", "N2O (ppm)"] as const;

/** Read start times from an .xlsx/.xls (first column of the first sheet) or a .csv/.txt. */
export function readStartTimes(name: string, data: ArrayBuffer): StartTime[] {
  if (!/\.(xlsx|xlsm|xls)$/i.test(name)) return startTimesFromText(new TextDecoder().decode(data));
  const wb = XLSX.read(data, { type: "array", cellDates: false });
  const sheet = wb.Sheets[wb.SheetNames[0] ?? ""];
  if (!sheet || !sheet["!ref"]) throw new Error("El Excel de horas está vacío.");
  const range = XLSX.utils.decode_range(sheet["!ref"]);
  const cells: CellValue[] = [];
  for (let r = range.s.r; r <= range.e.r; r++) {
    const cell = sheet[XLSX.utils.encode_cell({ r, c: range.s.c })] as XLSX.CellObject | undefined;
    cells.push(cell?.v as CellValue);
  }
  return startTimesFromCells(cells, range.s.r + 1);
}

/**
 * Build the single-sheet "Datos" workbook. CO2 and N2O are real numbers (Excel
 * shows them with the reader's decimal separator); Time Stamp stays text so the
 * "." before the milliseconds is kept; Hora inicio is an Excel time.
 */
export function buildWorkbook(windows: Window[]): XLSX.WorkBook {
  const rows: (string | number)[][] = [[...OUTPUT_COLUMNS]];
  for (const w of windows) {
    for (const r of w.readings) rows.push([w.row, w.startSeconds / 86400, r.stamp, r.co2, r.n2o]);
  }
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  for (let r = 1; r < rows.length; r++) {
    const cell = sheet[XLSX.utils.encode_cell({ r, c: 1 })] as XLSX.CellObject | undefined;
    if (cell) cell.z = "hh:mm:ss";
  }
  sheet["!cols"] = [{ wch: 10 }, { wch: 12 }, { wch: 25 }, { wch: 12 }, { wch: 12 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, "Datos");
  return wb;
}

export function workbookBytes(windows: Window[]): ArrayBuffer {
  return XLSX.write(buildWorkbook(windows), { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}
