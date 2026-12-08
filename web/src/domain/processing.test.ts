import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { parseAnalyzer, parseStamp } from "./analyzer";
import { startTimesFromCells, startTimesFromText, toSecondsOfDay } from "./startTimes";
import { extractWindows, findOverlaps, processSession } from "./windows";
import { OUTPUT_COLUMNS, readStartTimes, workbookBytes } from "./workbook";

// Same fixture as tests/testthat: one record per second from 10:00:00.250,
// with extra columns that must be discarded and an optional gap.
function analyzerText(seconds = range(0, 599), gap: number[] = []): string {
  const base = Date.UTC(2026, 5, 19, 10, 0, 0);
  const lines = ["Time Stamp,Inlet Number,P (mbars),CO2 (ppm),H2O (ppm),N2O (ppm),Latitude"];
  for (const s of seconds.filter((x) => !gap.includes(x))) {
    const d = new Date(base + s * 1000);
    const p = (n: number) => String(n).padStart(2, "0");
    const stamp = `06/19/2026 ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}.250`;
    lines.push(`${stamp},0,140.0,${(400 + s / 10).toFixed(3)},17000,${(0.33 + s / 1e5).toFixed(6)},No Data`);
  }
  return lines.join("\n");
}

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

describe("analyzer file", () => {
  it("keeps only time stamp, CO2 and N2O", () => {
    const r = parseAnalyzer(analyzerText(range(0, 4)));
    expect(Object.keys(r[0]!)).toEqual(["t", "stamp", "co2", "n2o"]);
    expect(r[0]!.stamp).toBe("06/19/2026 10:00:00.250");
    expect(r[1]!.co2).toBe(400.1);
  });

  it("reports missing columns by name", () => {
    expect(() => parseAnalyzer("Time Stamp,CO2 (ppm)\n06/19/2026 10:00:00.000,400")).toThrow("N2O (ppm)");
  });

  it("reports an unreadable time stamp with its row", () => {
    expect(() => parseAnalyzer("Time Stamp,CO2 (ppm),N2O (ppm)\n19-06-2026,400,0.3")).toThrow("fila 2");
  });

  it("parses milliseconds", () => {
    expect(parseStamp("06/19/2026 09:57:55.287") % 1000).toBe(287);
  });
});

describe("start times", () => {
  it("accept Excel fractions, dates and text", () => {
    expect(toSecondsOfDay(0.42291666666666666)).toBe(36540);
    expect(toSecondsOfDay(new Date(Date.UTC(1899, 11, 31, 10, 9, 0)))).toBe(36540);
    expect(toSecondsOfDay("10:09:00")).toBe(36540);
    expect(toSecondsOfDay("9:05")).toBe(32700);
    expect(toSecondsOfDay("Hora")).toBeNull();
  });

  it("skip a header row and keep sheet row numbers", () => {
    expect(startTimesFromText("Hora\n10:01:00\n\n10:05:00\n")).toEqual([
      { row: 2, seconds: 36060 },
      { row: 4, seconds: 36300 },
    ]);
  });

  it("stop on non-time cells with their row numbers", () => {
    expect(() => startTimesFromCells(["10:01:00", "mañana"])).toThrow("filas: 2");
  });

  it("read the first column of an Excel file with its real row numbers", () => {
    const sheet = XLSX.utils.aoa_to_sheet([]);
    XLSX.utils.sheet_add_aoa(sheet, [[0.42291666666666666], [null], [0.425]], { origin: "A3" });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Sheet1");
    const bytes = XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
    expect(readStartTimes("Time.xlsx", bytes)).toEqual([
      { row: 3, seconds: 36540 },
      { row: 5, seconds: 36720 },
    ]);
  });
});

describe("windows", () => {
  const readings = parseAnalyzer(analyzerText());

  it("span 120 s from the start, excluding second 120", () => {
    const [w] = extractWindows(readings, [{ row: 1, seconds: 36060 }], 120);
    expect(w!.readings).toHaveLength(120);
    expect(w!.readings[0]!.stamp).toBe("06/19/2026 10:01:00.250");
    expect(w!.readings[119]!.stamp).toBe("06/19/2026 10:02:59.250");
  });

  it("are ordered by real time and keep their Excel row", () => {
    const res = processSession(readings, [
      { row: 1, seconds: 36000 }, { row: 2, seconds: 36300 }, { row: 3, seconds: 36150 },
    ], 120);
    expect(res.windows.map((w) => w.row)).toEqual([1, 3, 2]);
    expect(res.samples.map((s) => s.late)).toEqual([false, false, true]);
    expect(res.samples[2]!.measuredAfter).toEqual([3]);
  });

  it("that overlap are reported, not trimmed", () => {
    const starts = [{ row: 1, seconds: 36000 }, { row: 2, seconds: 36090 }, { row: 3, seconds: 36300 }];
    expect(findOverlaps(starts, 120)).toEqual([{ rowA: 1, rowB: 2, startA: 36000, startB: 36090, seconds: 30 }]);
    expect(processSession(readings, starts, 120).windows.map((w) => w.readings.length)).toEqual([120, 120, 120]);
  });

  it("with gaps are flagged by their record count", () => {
    const gapped = parseAnalyzer(analyzerText(range(0, 599), range(30, 39)));
    const res = processSession(gapped, [{ row: 1, seconds: 36000 }, { row: 2, seconds: 36200 }], 120);
    expect(res.samples.map((s) => [s.count, s.countOk])).toEqual([[110, false], [120, true]]);
    expect(res.gaps).toHaveLength(1);
  });

  it("outside the data are empty and flagged", () => {
    const short = parseAnalyzer(analyzerText(range(0, 200)));
    const res = processSession(short, [{ row: 1, seconds: 36000 }, { row: 2, seconds: 50000 }], 120);
    expect(res.samples.map((s) => [s.count, s.countOk])).toEqual([[120, true], [0, false]]);
  });
});

describe("Excel output", () => {
  it("has one 'Datos' sheet with numeric gas columns and the original stamp", () => {
    const res = processSession(parseAnalyzer(analyzerText()), [{ row: 7, seconds: 36000 }], 120);
    const bytes = workbookBytes(res.windows);
    const wb = XLSX.read(bytes, { type: "array" });
    expect(wb.SheetNames).toEqual(["Datos"]);
    const rows = XLSX.utils.sheet_to_json<(string | number)[]>(wb.Sheets.Datos!, { header: 1 });
    expect(rows[0]).toEqual([...OUTPUT_COLUMNS]);
    expect(rows).toHaveLength(121);
    expect(rows[1]).toEqual([7, 36000 / 86400, "06/19/2026 10:00:00.250", 400, 0.33]);
    const start = XLSX.read(bytes, { type: "array", cellNF: true }).Sheets.Datos!.B2 as XLSX.CellObject;
    expect(start.z).toBe("hh:mm:ss");
  });
});
