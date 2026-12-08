import type { SessionResult } from "../domain/types";
import { decimal, hms } from "../lib/format";
import "./SamplesTable.css";

interface Props {
  result: SessionResult;
  selected: number | null;
  onSelect: (row: number) => void;
}

export function SamplesTable({ result, selected, onSelect }: Props) {
  const { samples, windowSeconds } = result;
  const outOfRange = samples.filter((s) => !s.countOk).length;
  return (
    <section>
      <div className="section-head">
        <h2>Muestras en orden de medición</h2>
        <p>
          {outOfRange === 0
            ? `Todas tienen entre ${windowSeconds} y ${windowSeconds + 1} datos.`
            : `${outOfRange} muestra(s) fuera del rango de datos esperado.`}
        </p>
      </div>
      <div className="table-scroll">
        <table className="samples">
          <thead>
            <tr>
              <th className="num">N.º Excel</th>
              <th>Hora inicio</th>
              <th className="num">Datos</th>
              <th className="num">CO₂ medio (ppm)</th>
              <th className="num">N₂O medio (ppm)</th>
              <th>Aviso</th>
            </tr>
          </thead>
          <tbody>
            {samples.map((s) => (
              <tr key={s.row} className={s.row === selected ? "selected" : undefined} onClick={() => onSelect(s.row)}>
                <td className="num">{s.row}</td>
                <td>{hms(s.startSeconds)}</td>
                <td className="num">{s.count}</td>
                <td className="num">{s.co2Mean === null ? "—" : decimal(s.co2Mean, 2)}</td>
                <td className="num">{s.n2oMean === null ? "—" : decimal(s.n2oMean, 5)}</td>
                <td className="warning">{s.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
