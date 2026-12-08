import type { Reading, SessionResult, StartTime } from "../domain/types";
import type { LoadedFile } from "../hooks/useMeasurementSession";
import { integer } from "../lib/format";
import { FileDrop } from "./FileDrop";
import { Step } from "./Step";
import "./InputRail.css";

interface Props {
  analyzer: LoadedFile<Reading[]> | null;
  times: LoadedFile<StartTime[]> | null;
  windowSeconds: number;
  result: SessionResult | null;
  onAnalyzer: (f: File) => void;
  onTimes: (f: File) => void;
  onClearAnalyzer: () => void;
  onClearTimes: () => void;
  onWindowSeconds: (s: number) => void;
}

const clock = (t: number) => new Date(t).toISOString().slice(11, 19);
const date = (t: number) => new Date(t).toISOString().slice(0, 10).split("-").reverse().join("/");

/** The three inputs, in the order they are needed. */
export function InputRail({ analyzer, times, windowSeconds, result, onAnalyzer, onTimes, onClearAnalyzer, onClearTimes, onWindowSeconds }: Props) {
  const readings = analyzer?.data;
  const first = readings?.[0];
  const last = readings?.at(-1);
  return (
    <aside className="rail">
      <Step number={1} title="Registro del analizador">
        <p className="hint">El .txt que exporta el equipo, con Time Stamp, CO2 (ppm) y N2O (ppm).</p>
        <FileDrop accept=".txt,.csv" file={analyzer} onFile={onAnalyzer}
          clearLabel="registro del analizador" onClear={onClearAnalyzer}
          summary={readings && `${integer(readings.length)} registros`} />
      </Step>
      <Step number={2} title="Horas de inicio">
        <p className="hint">Un Excel con una hora por fila en la primera columna (hh:mm:ss).</p>
        <FileDrop accept=".xlsx,.xls,.csv,.txt" file={times} onFile={onTimes}
          clearLabel="horas de inicio" onClear={onClearTimes}
          summary={times?.data && `${times.data.length} horas`} />
      </Step>
      <Step number={3} title="Duración de cada medición">
        <div className="duration">
          <input id="window-seconds" type="number" min={1} max={3600} step={10} value={windowSeconds}
            aria-label="Duración en segundos" onChange={(e) => onWindowSeconds(Number(e.target.value))} />
          segundos
        </div>
        <p className="hint">Se toma desde la hora de inicio hasta justo antes de este segundo.</p>
      </Step>
      {readings && first && last && result && (
        <div className="facts">
          <p>Registro del <strong>{date(first.t)}</strong>, de <strong>{clock(first.t)}</strong> a{" "}
            <strong>{clock(last.t)}</strong></p>
          <p><strong>{integer(result.totalRows)}</strong> filas en {result.samples.length} mediciones</p>
        </div>
      )}
    </aside>
  );
}
