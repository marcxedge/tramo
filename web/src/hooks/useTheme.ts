import { useEffect, useState } from "react";

export type Theme = "dark" | "light";

/**
 * Colour mode. Every visit starts dark; the switch in the app bar changes it
 * for the current visit. It uses its own attribute (data-tramo-theme) because
 * a host page may set data-theme on the root element by itself.
 */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    document.documentElement.dataset.tramoTheme = theme;
  }, [theme]);

  return { theme, setTheme };
}
