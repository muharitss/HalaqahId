import { describe, it, expect, vi } from "vitest";
import fs from "fs";
import path from "path";
import {
  applyTheme,
  getSurfaceThemeColor,
  resolveEffectiveTheme,
  syncSystemTheme,
  useThemeStore,
} from "@/store/useThemeStore";

describe("Feature 69: PWA offline page & service worker", () => {
  it("public/offline.html and public/sw.js have valid markup/CSS and exclude authenticated bootstrap cache", () => {
    const offlineHtml = fs.readFileSync(
      path.resolve(__dirname, "../public/offline.html"),
      "utf8"
    );
    expect(offlineHtml).not.toContain("className=");
    expect(offlineHtml).toContain('class="container"');
    expect(offlineHtml).not.toContain("1px border border");
    expect(offlineHtml).toContain("prefers-color-scheme: dark");

    const swJs = fs.readFileSync(
      path.resolve(__dirname, "../public/sw.js"),
      "utf8"
    );
    expect(swJs).not.toContain("/api/sync/bootstrap");
    expect(swJs).toContain("halaqahid-offline-cache-v3");
    expect(swJs).toContain("status: 503");
  });

  it("uses surface-blended theme-color in manifest, index.html, and applyTheme", () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, "../public/manifest.json"), "utf8")
    ) as { theme_color?: string };
    expect(manifest.theme_color).toBe("#ffffff");
    expect(JSON.stringify(manifest)).not.toMatch(/#0284c7/i);

    const indexHtml = fs.readFileSync(
      path.resolve(__dirname, "../index.html"),
      "utf8"
    );
    expect(indexHtml).toContain('<meta name="theme-color" content="#ffffff" />');
    expect(indexHtml).toContain('<meta name="color-scheme" content="light dark" />');
    expect(indexHtml).toContain("viewport-fit=cover");
    expect(indexHtml).not.toMatch(/#0284c7/i);

    expect(getSurfaceThemeColor("light")).toBe("#ffffff");
    expect(getSurfaceThemeColor("dark")).toBe("#09090b");

    const classes = new Set<string>();
    const style: { colorScheme?: string } = {};
    let metaContent = "#0284c7";
    const metaStub = {
      setAttribute: (name: string, value: string) => {
        if (name === "content") metaContent = value;
      },
    };
    const docStub = {
      documentElement: {
        classList: {
          remove: (...names: string[]) => names.forEach((n) => classes.delete(n)),
          add: (...names: string[]) => names.forEach((n) => classes.add(n)),
        },
        style,
      },
      querySelectorAll: (selector: string) =>
        selector === "meta[name='theme-color']" ? [metaStub] : [],
      createElement: () => metaStub,
      head: { appendChild: () => undefined },
    };

    vi.stubGlobal("window", { document: docStub });
    try {
      applyTheme("dark");
      expect(classes.has("dark")).toBe(true);
      expect(classes.has("light")).toBe(false);
      expect(style.colorScheme).toBe("dark");
      expect(metaContent).toBe("#09090b");

      applyTheme("light");
      expect(classes.has("light")).toBe(true);
      expect(classes.has("dark")).toBe(false);
      expect(style.colorScheme).toBe("light");
      expect(metaContent).toBe("#ffffff");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("defaults theme to system, resolves OS color scheme, and initializes pre-hydration theme", () => {
    expect(useThemeStore.getState().theme).toBe("system");

    vi.stubGlobal("window", {
      matchMedia: () => ({ matches: true }),
    });
    try {
      expect(resolveEffectiveTheme("system")).toBe("dark");
    } finally {
      vi.unstubAllGlobals();
    }

    vi.stubGlobal("window", {
      matchMedia: () => ({ matches: false }),
    });
    try {
      expect(resolveEffectiveTheme("system")).toBe("light");
    } finally {
      vi.unstubAllGlobals();
    }

    const indexHtml = fs.readFileSync(
      path.resolve(__dirname, "../index.html"),
      "utf8"
    );
    expect(indexHtml).toContain('localStorage.getItem("app-theme-v2")');
    expect(indexHtml).toContain("prefers-color-scheme: dark");
  });

  it("syncSystemTheme updates effectiveTheme and DOM only when theme is system", () => {
    let prefersDark = false;
    const classes = new Set<string>();
    let metaContent = "#ffffff";
    const metaStub = {
      setAttribute: (name: string, value: string) => {
        if (name === "content") metaContent = value;
      },
    };
    const docStub = {
      documentElement: {
        classList: {
          remove: (...names: string[]) => names.forEach((n) => classes.delete(n)),
          add: (...names: string[]) => names.forEach((n) => classes.add(n)),
        },
        style: {} as { colorScheme?: string },
      },
      querySelectorAll: (selector: string) =>
        selector === "meta[name='theme-color']" ? [metaStub] : [],
      createElement: () => metaStub,
      head: { appendChild: () => undefined },
    };

    vi.stubGlobal("window", {
      document: docStub,
      matchMedia: () => ({ matches: prefersDark }),
    });

    try {
      useThemeStore.setState({ theme: "system", effectiveTheme: "light" });
      prefersDark = true;
      syncSystemTheme();
      expect(useThemeStore.getState().effectiveTheme).toBe("dark");
      expect(classes.has("dark")).toBe(true);
      expect(metaContent).toBe("#09090b");

      useThemeStore.setState({ theme: "light", effectiveTheme: "light" });
      prefersDark = true;
      metaContent = "#ffffff";
      syncSystemTheme();
      expect(useThemeStore.getState().effectiveTheme).toBe("light");
      expect(metaContent).toBe("#ffffff");
    } finally {
      useThemeStore.setState({ theme: "system", effectiveTheme: "light" });
      vi.unstubAllGlobals();
    }
  });
});
