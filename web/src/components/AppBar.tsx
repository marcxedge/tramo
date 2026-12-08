import type { Theme } from "../hooks/useTheme";
import "./AppBar.css";

interface Props {
  theme: Theme;
  onTheme: (theme: Theme) => void;
  canReset: boolean;
  onReset: () => void;
}

const THEMES: { value: Theme; label: string }[] = [
  { value: "dark", label: "Oscuro" },
  { value: "light", label: "Claro" },
];

/** Always-visible bar: start a new processing run and pick the colour mode. */
export function AppBar({ theme, onTheme, canReset, onReset }: Props) {
  return (
    <nav className="app-bar" aria-label="Opciones">
      <div className="app-bar-inner">
        <span className="app-bar-name">Tramo</span>
        <div className="app-bar-actions">
          <button className="btn-reset" type="button" onClick={onReset} disabled={!canReset}>
            Nuevo procesamiento
          </button>
          <div className="mode-switch" role="radiogroup" aria-label="Modo de color">
            {THEMES.map((t) => (
              <button key={t.value} type="button" role="radio" aria-checked={theme === t.value}
                className={theme === t.value ? "active" : undefined} onClick={() => onTheme(t.value)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
