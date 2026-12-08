import { GasPanel } from "../charts/GasPanel";
import { linear } from "../charts/scale";
import { useElementSize } from "../hooks/useElementSize";
import type { SessionResult } from "../domain/types";
import { decimal, hms } from "../lib/format";
import "./SampleDetail.css";

interface Props {
  result: SessionResult;
  selected: number | null;
  onSelect: (row: number) => void;
}

const LEFT = 52;

/** One measurement window, second by second. */
export function SampleDetail({ result, selected, onSelect }: Props) {
  const { ref, width, height } = useElementSize<HTMLDivElement>();
  const { samples, windows, windowSeconds } = result;
  const win = windows.find((w) => w.row === selected);
  const readings = win?.readings ?? [];
  const secs = win ? readings.map((r) => (r.t - win.start) / 1000) : [];
  const x = linear([0, windowSeconds], [LEFT, width - 12]);
  const panelHeight = (height - 36) / 2;
  const step = windowSeconds > 600 ? 120 : 30;
  const marks = Array.from({ length: Math.floor(windowSeconds / step) + 1 }, (_, i) => i * step);

  return (
    <section className="sheet detail">
      <h2>Una medición de cerca</h2>
      <label className="visually-hidden" htmlFor="sample-pick">Muestra</label>
      <select id="sample-pick" value={selected ?? ""} onChange={(e) => onSelect(Number(e.target.value))}>
        {samples.map((s) => (
          <option key={s.row} value={s.row}>
            N.º {s.row} · {hms(s.startSeconds)} · {s.count} datos
          </option>
        ))}
      </select>
      <div className="fig fig-sm" ref={ref}>
        {width > 0 && (
          <svg role="img" aria-label={`Detalle de la muestra ${selected ?? ""}`}>
            {readings.length === 0 ? (
              <text className="empty-chart" x={12} y={30}>Esta medición no tiene datos en el registro.</text>
            ) : (
              <>
                <GasPanel gas="co2" xs={secs} ys={readings.map((r) => r.co2)} x={x} top={6} height={panelHeight - 6}
                  left={LEFT} right={width - 12} formatY={(v) => String(Math.round(v))} />
                <GasPanel gas="n2o" xs={secs} ys={readings.map((r) => r.n2o)} x={x} top={6 + panelHeight + 4}
                  height={panelHeight - 6} left={LEFT} right={width - 12} formatY={(v) => decimal(v, 4)} />
                {marks.map((m) => (
                  <text key={m} className="axis" x={x(m)} y={height - 6} textAnchor="middle">{m} s</text>
                ))}
              </>
            )}
          </svg>
        )}
      </div>
    </section>
  );
}
