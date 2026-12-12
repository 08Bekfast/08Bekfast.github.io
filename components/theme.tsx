"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export const THEMES = ["paper", "dark", "lcd"] as const;
export type Theme = (typeof THEMES)[number];

const ThemeCtx = createContext<{ theme: Theme; setTheme: (t: Theme) => void; ready: boolean }>({
  theme: "paper",
  setTheme: () => {},
  ready: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("paper");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = document.documentElement.dataset.theme as Theme;
    if (THEMES.includes(t)) setThemeState(t);
    setReady(true);
  }, []);

  const setTheme = useCallback((t: Theme) => {
    const root = document.documentElement;
    root.classList.add("theme-switching");
    root.dataset.theme = t;
    try {
      localStorage.setItem("theme", t);
    } catch {}
    setThemeState(t);
    window.setTimeout(() => root.classList.remove("theme-switching"), 350);
  }, []);

  return <ThemeCtx.Provider value={{ theme, setTheme, ready }}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);
