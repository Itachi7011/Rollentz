"use client";

import { Sun, Moon, Terminal, Flame, type LucideIcon } from "lucide-react";
import { useTheme, type ThemeName } from "@/context/ThemeContext";

const THEME_META: Record<ThemeName, { label: string; icon: LucideIcon }> = {
  light: { label: "Day", icon: Sun },
  dark: { label: "Night", icon: Moon },
  terminal: { label: "Terminal", icon: Terminal },
  amber: { label: "Amber", icon: Flame },
};

export function ThemeSwitcher() {
  const { theme, setTheme, themes } = useTheme();

  return (
    <div
      className="rollentz-theme-switcher inline-flex items-center gap-1 rounded-rlz border border-border bg-surface p-1"
      role="radiogroup"
      aria-label="Choose a color theme"
    >
      {themes.map((name) => {
        const meta = THEME_META[name];
        const Icon = meta.icon;
        const active = theme === name;
        return (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={meta.label}
            onClick={() => setTheme(name)}
            className={`rollentz-theme-switcher-btn flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-sm transition-colors duration-200 ${
              active ? "bg-primary text-primary-foreground" : "text-text-muted hover:text-text hover:bg-surface-alt"
            }`}
          >
            <Icon size={15} />
            <span className="hidden sm:inline">{meta.label}</span>
          </button>
        );
      })}
    </div>
  );
}
