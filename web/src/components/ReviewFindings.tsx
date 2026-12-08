import type { SessionResult } from "../domain/types";
import { hms, integer } from "../lib/format";
import "./ReviewFindings.css";

/** Overlaps, short windows and out-of-order samples, in that order of severity. */
export function ReviewFindings({ result }: { result: SessionResult }) {
  const { windowSeconds: win, samples, overlaps, gaps } = result;
  const short = samples.filter((s) => !s.countOk);
  const late = samples.filter((s) => s.late);
  const gapText =
    gaps.length === 0
      ? " El registro no tiene huecos de más de 2 s."
      : ` El registro tiene ${gaps.length} hueco(s) de más de 2 s; el primero, de ${Math.round(gaps[0]!.seconds)} s, a las ${gaps[0]!.from.slice(11, 19)}.`;

  return (
    <section>
      <h2>Revisión</h2>
      {overlaps.map((o) => (
        <div key={`${o.rowA}-${o.rowB}`} className="finding alert">
          <h4>Las muestras {o.rowA} y {o.rowB} se solapan {o.seconds} s</h4>
          <p>
            La {o.rowA} empieza a las {hms(o.startA)} y la {o.rowB} a las {hms(o.startB)}, antes de que termine la
            primera. No se ha recortado nada: los datos compartidos aparecen en los dos bloques.
          </p>
        </div>
      ))}
      {short.map((s) => (
        <div key={s.row} className="finding alert">
          <h4>La muestra {s.row} tiene {s.count} datos</h4>
          <p>
            Se esperaban entre {win} y {win + 1}.{" "}
            {s.count === 0
              ? `El registro no tiene datos a las ${hms(s.startSeconds)}: revisa la hora o el archivo.`
              : `Revisa si el analizador dejó de registrar a partir de las ${hms(s.startSeconds)}.`}
          </p>
        </div>
      ))}
      {late.map((s) => (
        <div key={s.row} className="finding note">
          <h4>La muestra {s.row} se midió fuera del orden de la lista</h4>
          <p>
            Se midió después que las filas {s.measuredAfter.join(", ")}. En el resultado aparece en el momento en que
            se midió, con su N.º Excel.
          </p>
        </div>
      ))}
      {short.length === 0 && (
        <div className="finding ok">
          <h4>Todas las ventanas tienen {win}–{win + 1} datos</h4>
          <p>{samples.length} muestras, {integer(result.totalRows)} filas en la hoja «Datos».{gapText}</p>
        </div>
      )}
    </section>
  );
}
