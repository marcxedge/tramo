import { linear, linePath, paddedExtent, ticks, type Scale } from "./scale";
import "./charts.css";

export type Gas = "co2" | "n2o";

interface Props {
  gas: Gas;
  label?: string;
  xs: number[];
  ys: number[];
  x: Scale;
  top: number;
  height: number;
  left: number;
  right: number;
  formatY: (v: number) => string;
}

/** One gas on a shared time axis: grid, y labels and the line. */
export function GasPanel({ gas, label, xs, ys, x, top, height, left, right, formatY }: Props) {
  const domain = paddedExtent(ys);
  const y = linear(domain, [top + height, top]);
  return (
    <g className={`panel panel-${gas}`}>
      {ticks(domain, 3).map((v) => (
        <g key={v}>
          <line className="grid" x1={left} x2={right} y1={y(v)} y2={y(v)} />
          <text className="axis" x={left - 6} y={y(v) + 4} textAnchor="end">
            {formatY(v)}
          </text>
        </g>
      ))}
      <path className="line" d={linePath(xs, ys, x, y)} />
      {label && (
        <text className="panel-label" x={left + 6} y={top + 14}>
          {label}
        </text>
      )}
    </g>
  );
}
