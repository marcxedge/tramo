import type { ReactNode } from "react";
import "./Masthead.css";

/** Title, purpose, and the main action (download) for the current result. */
export function Masthead({ children }: { children?: ReactNode }) {
  return (
    <header className="masthead">
      <div className="brand">
        <h1>Tramo</h1>
        <p>Recorta las mediciones de CO₂ y N₂O del analizador a partir de tus horas de inicio.</p>
      </div>
      <div className="actions">{children}</div>
    </header>
  );
}
