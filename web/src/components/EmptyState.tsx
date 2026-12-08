import "./EmptyState.css";

const ANALYZER_SAMPLE = `Time Stamp,Inlet Number,...,CO2 (ppm),H2O (ppm),N2O (ppm),...
06/19/2026 09:57:55.287,0,...,556.262,17725.7,0.345331,...`;

const TIMES_SAMPLE = `10:09:00
10:11:30
10:13:30`;

/** Shown until both files are loaded: what to upload and what comes back. */
export function EmptyState() {
  return (
    <section className="empty">
      <h2>Sube los dos archivos para ver la sesión completa</h2>
      <p>
        Verás el registro del analizador con cada ventana de medición marcada, los avisos de solapes o huecos y el
        Excel listo para descargar. Todo se procesa en tu navegador: los archivos no se envían a ningún sitio.
      </p>
      <div className="formats">
        <figure>
          <figcaption>Registro del analizador (.txt)</figcaption>
          <pre>{ANALYZER_SAMPLE}</pre>
        </figure>
        <figure>
          <figcaption>Horas de inicio (.xlsx, primera columna)</figcaption>
          <pre>{TIMES_SAMPLE}</pre>
        </figure>
      </div>
    </section>
  );
}
