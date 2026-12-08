import type { ReactElement } from "react";
import type { Theme } from "../hooks/useTheme";
import "./AppBar.css";

interface Props {
  theme: Theme;
  onTheme: (theme: Theme) => void;
  canReset: boolean;
  onReset: () => void;
}

const ICON_PROPS = {
  width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true,
} as const;

const MOON = (
  <svg {...ICON_PROPS}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
);

const SUN = (
  <svg {...ICON_PROPS}>
    <circle cx="12" cy="12" r="4.5" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);

const THEMES: { value: Theme; label: string; icon: ReactElement }[] = [
  { value: "dark", label: "Modo oscuro", icon: MOON },
  { value: "light", label: "Modo claro", icon: SUN },
];

/** Always-visible bar: start a new processing run and pick the colour mode. */
export function AppBar({ theme, onTheme, canReset, onReset }: Props) {
  return (
    <nav className="app-bar" aria-label="Opciones">
      <div className="app-bar-inner">
        <img className="app-bar-mark" src="./favicon.svg" alt="Tramo" width={28} height={28} />
        <div className="app-bar-actions">
          <button className="btn-reset" type="button" onClick={onReset} disabled={!canReset}>
            Nuevo procesamiento
          </button>
          <div className="mode-switch" role="radiogroup" aria-label="Modo de color">
            {THEMES.map((t) => (
              <button key={t.value} type="button" role="radio" aria-checked={theme === t.value}
                aria-label={t.label} title={t.label}
                className={theme === t.value ? "active" : undefined} onClick={() => onTheme(t.value)}>
                {t.icon}
              </button>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
