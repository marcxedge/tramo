import { useId, useState, type DragEvent } from "react";
import type { LoadedFile } from "../hooks/useMeasurementSession";
import "./FileDrop.css";

interface Props {
  accept: string;
  file: LoadedFile<unknown> | null;
  summary?: string;
  onFile: (file: File) => void;
  /** Names what the remove button discards, e.g. "registro del analizador". */
  clearLabel: string;
  onClear: () => void;
}

const kb = (bytes: number) =>
  bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.ceil(bytes / 1024)} KB`;

/** Click or drop a file. Shows its name, what was read from it, or why it failed, and lets it be removed. */
export function FileDrop({ accept, file, summary, onFile, clearLabel, onClear }: Props) {
  const id = useId();
  const [over, setOver] = useState(false);
  const state = !file ? "empty" : file.error ? "error" : file.data ? "ok" : "loading";

  function drop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    const f = e.dataTransfer.files[0];
    if (f) onFile(f);
  }

  return (
    <div className={`drop drop-${state}${over ? " drop-over" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}>
      <input id={id} type="file" accept={accept} className="visually-hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
      <div className="drop-row">
        <label htmlFor={id}>
          {file ? (
            <>
              <span className="drop-name">{file.name}</span>
              <small>{state === "loading" ? "Leyendo…" : state === "ok" ? `${kb(file.size)} · ${summary ?? ""}` : kb(file.size)}</small>
            </>
          ) : (
            <>
              <span className="drop-name">Elegir archivo</span>
              <small>o arrástralo aquí ({accept.replaceAll(",", ", ")})</small>
            </>
          )}
        </label>
        {file && (
          <button type="button" className="drop-clear" onClick={onClear}
            aria-label={`Quitar ${clearLabel}`} title={`Quitar ${clearLabel}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
              strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        )}
      </div>
      {file?.error && <p className="drop-message" role="alert">{file.error}</p>}
    </div>
  );
}
