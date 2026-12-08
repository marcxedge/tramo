import "./HowItsBuilt.css";

/** The processing rules, stated once, so the output can be trusted and checked. */
export function HowItsBuilt() {
  return (
    <section>
      <h2>Cómo se procesa</h2>
      <div className="how">
        <ol>
          <li>Del registro se conservan solo Time Stamp, CO2 (ppm) y N2O (ppm).</li>
          <li>De cada hora de inicio se toman los datos desde esa hora durante la duración elegida (120 s por defecto, sin incluir el segundo final), con la fecha del registro.</li>
          <li>Los bloques se ordenan por la hora real de medición y conservan su fila del Excel en «N.º Excel».</li>
          <li>Si dos ventanas se pisan o una no tiene los datos esperados (uno por segundo, p. ej. 120–121), se avisa sin recortar nada.</li>
        </ol>
        <p className="hint">
          El Excel tiene una sola hoja, «Datos». CO₂ y N₂O son números reales: Excel los muestra con coma decimal si
          está en español. El Time Stamp va como texto para conservar el punto de los milisegundos. Las mismas reglas
          están en la app de R (R/gas_windows.R), y ambas dan el mismo resultado.
        </p>
      </div>
    </section>
  );
}
