"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export const THEMES = ["light", "dark", "terminal", "amber"] as const;
export type ThemeName = (typeof THEMES)[number];

const STORAGE_KEY = "rollentz-theme";

interface ThemeContextValue {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  themes: readonly ThemeName[];
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>("dark");

  // Runs once on mount, after the inline anti-flash script (in layout.tsx)
  // has already set the correct data-theme attribute — this just syncs
  // React state to match what's already on the page.
  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY) as ThemeName | null;
    if (stored && THEMES.includes(stored)) {
      setThemeState(stored);
    }
  }, []);

  const setTheme = (next: ThemeName) => {
    setThemeState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.setAttribute("data-theme", next);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes: THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}
