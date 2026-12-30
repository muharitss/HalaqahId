import { create } from "zustand";
import {
  DARK_SURFACE_THEME_COLOR,
  LIGHT_SURFACE_THEME_COLOR,
} from "@/utils/brand-theme";

export type Theme = "dark" | "light" | "system";
export type EffectiveTheme = "dark" | "light";

interface ThemeState {
  theme: Theme;
  effectiveTheme: EffectiveTheme;
  setTheme: (theme: Theme) => void;
}

export const THEME_STORAGE_KEY = "app-theme-v2";
const LEGACY_STORAGE_KEY = "app-theme";
const VALID_THEMES = new Set<Theme>(["dark", "light", "system"]);

function readStoredTheme(): Theme {
  if (typeof window === "undefined") return "system";
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw && VALID_THEMES.has(raw as Theme)) {
      return raw as Theme;
    }
  } catch {
    // Ignore storage access errors (private browsing / restricted iframes)
  }
  return "system";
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

export function getSurfaceThemeColor(effective: "dark" | "light"): string {
  return effective === "dark" ? DARK_SURFACE_THEME_COLOR : LIGHT_SURFACE_THEME_COLOR;
}

function syncThemeColorMeta(effective: "dark" | "light") {
  const doc = window.document;
  if (!doc || typeof doc.querySelectorAll !== "function") return;
  const color = getSurfaceThemeColor(effective);
  const metas = doc.querySelectorAll("meta[name='theme-color']");
  if (metas.length === 0) {
    if (doc.head && typeof doc.createElement === "function") {
      const meta = doc.createElement("meta");
      meta.setAttribute("name", "theme-color");
      meta.setAttribute("content", color);
      doc.head.appendChild(meta);
    }
    return;
  }
  metas.forEach((meta) => {
    meta.setAttribute("content", color);
  });
}

export const applyTheme = (theme: Theme) => {
  if (typeof window === "undefined") return;
  const effective = resolveEffectiveTheme(theme);
  const root = window.document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(effective);
  if (root.style) {
    root.style.colorScheme = effective;
  }
  syncThemeColorMeta(effective);
};

const initialTheme = readStoredTheme();

export const useThemeStore = create<ThemeState>((set) => ({
  theme: initialTheme,
  effectiveTheme: resolveEffectiveTheme(initialTheme),
  setTheme: (theme) => {
    const safeTheme: Theme = VALID_THEMES.has(theme) ? theme : "system";
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore storage write errors
    }
    const effective = resolveEffectiveTheme(safeTheme);
    set({ theme: safeTheme, effectiveTheme: effective });
    applyTheme(safeTheme);
  },
}));

export function syncSystemTheme() {
  if (useThemeStore.getState().theme !== "system") return;
  const effective = resolveEffectiveTheme("system");
  if (useThemeStore.getState().effectiveTheme !== effective) {
    useThemeStore.setState({ effectiveTheme: effective });
  }
  applyTheme("system");
}

// Apply the theme immediately on module load and react to OS preference changes
if (typeof window !== "undefined") {
  applyTheme(useThemeStore.getState().theme);
  if (typeof window.matchMedia === "function") {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", syncSystemTheme);
    } else if (typeof mediaQuery.addListener === "function") {
      mediaQuery.addListener(syncSystemTheme);
    }
  }
  window.addEventListener?.("focus", syncSystemTheme);
  window.addEventListener?.("pageshow", syncSystemTheme);
  window.document?.addEventListener?.("visibilitychange", () => {
    if (window.document.visibilityState === "visible") {
      syncSystemTheme();
    }
  });
}
