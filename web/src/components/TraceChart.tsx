import { useMemo, useState } from "react";
import { GasPanel } from "../charts/GasPanel";
import { linear } from "../charts/scale";
import { windowLabels } from "../charts/windowLabels";
import { useElementSize } from "../hooks/useElementSize";
import type { Sample, SessionResult } from "../domain/types";
import { decimal, hms } from "../lib/format";
import "./TraceChart.css";

interface Props {
  result: SessionResult;
  selected: number | null;
  onSelect: (row: number) => void;
}

const LEFT = 52;
const MAX_POINTS = 3000;
const DAY_MS = 86_400_000;

/** The whole session: CO2 and N2O traces with every measurement window marked. */
export function TraceChart({ result, selected, onSelect }: Props) {
  const { ref, width, height } = useElementSize<HTMLDivElement>();
  const [hover, setHover] = useState<{ sample: Sample; left: number; top: number } | null>(null);
  const { samples, overlaps, windowSeconds } = result;

  // Seconds since midnight of the first day; thinned to keep the SVG light.
  const trace = useMemo(() => {
    const r = result.readings;
    const day = Math.floor(r[0]!.t / DAY_MS) * DAY_MS;
    const step = Math.max(1, Math.ceil(r.length / MAX_POINTS));
    const xs: number[] = [], co2: number[] = [], n2o: number[] = [];
    for (let i = 0; i < r.length; i += step) {
      xs.push((r[i]!.t - day) / 1000);
      co2.push(r[i]!.co2);
      n2o.push(r[i]!.n2o);
    }
    return { xs, co2, n2o };
  }, [result.readings]);

  const t0 = Math.min(trace.xs[0] ?? 0, samples[0]?.startSeconds ?? Infinity);
  const t1 = Math.max(trace.xs[trace.xs.length - 1] ?? 1, (samples[samples.length - 1]?.startSeconds ?? 0) + windowSeconds);
  const right = width - 12;
  const x = linear([t0, t1], [LEFT, right]);
  const panelHeight = (height - 60) / 2;
  const tickStep = t1 - t0 > 6 * 3600 ? 3600 : width < 520 ? 3600 : 1800;
  const hours: number[] = [];
  for (let h = Math.ceil(t0 / tickStep) * tickStep; h <= t1; h += tickStep) hours.push(h);
  const labels = width > 0 ? windowLabels(samples, overlaps, x) : [];

  return (
    <div className="fig trace-fig" ref={ref} onMouseLeave={() => setHover(null)}>
      {width > 0 && (
        <svg role="img" aria-label="Registro de CO2 y N2O con las ventanas de medición marcadas">
          {samples.map((s) => (
            <rect
              key={s.row}
              className={`window${s.flagged ? " flagged" : ""}${s.row === selected ? " selected" : ""}`}
              x={x(s.startSeconds)}
              y={18}
              width={Math.max(1.5, x(s.startSeconds + windowSeconds) - x(s.startSeconds))}
              height={height - 42}
              onClick={() => onSelect(s.row)}
              onMouseMove={(e) => {
                const box = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
                setHover({ sample: s, left: e.clientX - box.left, top: e.clientY - box.top });
              }}
            />
          ))}
          {labels.map((l) => (
            <text key={l.key} className={`window-label${l.flagged ? " flagged" : ""}`} x={l.x} y={13}>{l.text}</text>
          ))}
          <GasPanel gas="co2" label="CO₂ (ppm)" xs={trace.xs} ys={trace.co2} x={x}
            top={22} height={panelHeight - 10} left={LEFT} right={right} formatY={(v) => String(Math.round(v))} />
          <GasPanel gas="n2o" label="N₂O (ppm)" xs={trace.xs} ys={trace.n2o} x={x}
            top={22 + panelHeight + 10} height={panelHeight - 10} left={LEFT} right={right} formatY={(v) => decimal(v, 3)} />
          {hours.map((h) => (
            <text key={h} className="axis" x={x(h)} y={height - 6} textAnchor="middle">{hms(h % 86400).slice(0, 5)}</text>
          ))}
        </svg>
      )}
      {hover && (
        <div className="tip" style={{ left: Math.max(0, Math.min(hover.left + 12, width - 280)), top: hover.top + 12 }}>
          N.º {hover.sample.row} · {hms(hover.sample.startSeconds)} · {hover.sample.count} datos
          {hover.sample.note && ` · ${hover.sample.note}`}
        </div>
      )}
    </div>
  );
}
