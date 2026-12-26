import { create } from "zustand";

export type Theme = "dark" | "light" | "system";

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const storageKey = "app-theme";
const VALID_THEMES = new Set<Theme>(["dark", "light", "system"]);

function readStoredTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw && VALID_THEMES.has(raw as Theme)) {
      return raw as Theme;
    }
  } catch {
    // Ignore storage access errors (private browsing / restricted iframes)
  }
  return "light";
}

export function resolveEffectiveTheme(theme: Theme): "dark" | "light" {
  if (theme === "system") {
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    return "light";
  }
  return theme;
}

export const applyTheme = (theme: Theme) => {
  if (typeof window === "undefined") return;
  const root = window.document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(resolveEffectiveTheme(theme));
};

export const useThemeStore = create<ThemeState>((set) => ({
  theme: readStoredTheme(),
  setTheme: (theme) => {
    const safeTheme: Theme = VALID_THEMES.has(theme) ? theme : "light";
    try {
      window.localStorage.setItem(storageKey, safeTheme);
    } catch {
      // Ignore storage write errors
    }
    set({ theme: safeTheme });
    applyTheme(safeTheme);
  },
}));

// Apply the theme immediately on module load and react to OS preference changes
if (typeof window !== "undefined") {
  applyTheme(useThemeStore.getState().theme);
  if (typeof window.matchMedia === "function") {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      if (useThemeStore.getState().theme === "system") {
        applyTheme("system");
      }
    };
    mediaQuery.addEventListener?.("change", handleChange);
  }
}
