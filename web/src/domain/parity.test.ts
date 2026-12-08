import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { parseAnalyzer } from "./analyzer";
import { processSession } from "./windows";
import { readStartTimes, workbookBytes } from "./workbook";

// Optional check against real files and the Excel produced by the R app:
//   PARITY_ANALYZER=... PARITY_TIMES=... PARITY_R_XLSX=... npm test
const { PARITY_ANALYZER, PARITY_TIMES, PARITY_R_XLSX } = process.env;
const enabled = Boolean(PARITY_ANALYZER && PARITY_TIMES && PARITY_R_XLSX);

describe.skipIf(!enabled)("parity with the R implementation", () => {
  it("produces the same 'Datos' rows as R", () => {
    const readings = parseAnalyzer(readFileSync(PARITY_ANALYZER!, "utf8"));
    const timesBuf = readFileSync(PARITY_TIMES!);
    const starts = readStartTimes(PARITY_TIMES!, timesBuf.buffer.slice(timesBuf.byteOffset, timesBuf.byteOffset + timesBuf.byteLength));
    const res = processSession(readings, starts, 120);
    const rowsOf = (data: ArrayBuffer | Buffer) =>
      XLSX.utils.sheet_to_json<unknown[]>(XLSX.read(data, { type: Buffer.isBuffer(data) ? "buffer" : "array" }).Sheets.Datos!, { header: 1 });
    const ts = rowsOf(workbookBytes(res.windows));
    const r = rowsOf(readFileSync(PARITY_R_XLSX!));
    expect(ts.length).toBe(r.length);
    expect(ts[0]).toEqual(r[0]);
    ts.slice(1).forEach((row, j) => {
      const i = j + 1;
      const other = r[i]!;
      expect(row[0]).toBe(other[0]);
      expect(row[1] as number).toBeCloseTo(other[1] as number, 9);
      expect(row.slice(2)).toEqual(other.slice(2));
    });
  });
});
