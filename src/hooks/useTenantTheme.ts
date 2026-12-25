import { useEffect, useRef } from "react";
import { useTenant } from "@/store/tenant-context";
import {
  DEFAULT_THEME_COLOR,
  LEGACY_DEFAULT_SECONDARY_COLOR,
  getContrastForeground,
  getSafeBrandUrl,
  normalizeHexColor,
} from "@/utils/brand-theme";

const PRIMARY_CSS_VARS = [
  "--primary",
  "--color-primary",
  "--sidebar-primary",
  "--ring",
  "--sidebar-ring",
  "--primary-foreground",
  "--color-primary-foreground",
  "--sidebar-primary-foreground",
] as const;

const SECONDARY_CSS_VARS = [
  "--secondary",
  "--color-secondary",
  "--secondary-foreground",
  "--color-secondary-foreground",
] as const;

interface SavedLinkState {
  element: HTMLLinkElement;
  href: string | null;
  type: string | null;
}

function clearPrimaryVars(rootStyle: CSSStyleDeclaration) {
  for (const prop of PRIMARY_CSS_VARS) {
    rootStyle.removeProperty(prop);
  }
}

function clearSecondaryVars(rootStyle: CSSStyleDeclaration) {
  for (const prop of SECONDARY_CSS_VARS) {
    rootStyle.removeProperty(prop);
  }
}

function restoreFavicons(savedLinks: SavedLinkState[]) {
  for (const entry of savedLinks) {
    if (entry.href !== null) {
      entry.element.setAttribute("href", entry.href);
    } else {
      entry.element.removeAttribute("href");
    }
    if (entry.type !== null) {
      entry.element.setAttribute("type", entry.type);
    } else {
      entry.element.removeAttribute("type");
    }
  }
  document.querySelectorAll("link[data-tenant-favicon='true']").forEach((el) => el.remove());
}

export function useTenantTheme() {
  const { brand } = useTenant();
  const originalTitleRef = useRef<string | null>(null);
  const didOverrideTitleRef = useRef(false);
  const originalThemeColorRef = useRef<string | null>(null);
  const savedFaviconsRef = useRef<SavedLinkState[] | null>(null);

  // 1. Terapkan warna kustom + kontras foreground WCAG ke CSS variables
  useEffect(() => {
    const rootStyle = document.documentElement.style;
    const primaryHex = normalizeHexColor(brand?.warna_primer);

    if (primaryHex) {
      const primaryFg = getContrastForeground(primaryHex);
      rootStyle.setProperty("--primary", primaryHex);
      rootStyle.setProperty("--color-primary", primaryHex);
      rootStyle.setProperty("--sidebar-primary", primaryHex);
      rootStyle.setProperty("--ring", primaryHex);
      rootStyle.setProperty("--sidebar-ring", primaryHex);
      rootStyle.setProperty("--primary-foreground", primaryFg);
      rootStyle.setProperty("--color-primary-foreground", primaryFg);
      rootStyle.setProperty("--sidebar-primary-foreground", primaryFg);
    } else {
      clearPrimaryVars(rootStyle);
    }

    const secondaryHex = normalizeHexColor(brand?.warna_sekunder);
    // Abaikan nilai seed lama #fafafa agar mode terang/gelap tetap adaptif
    if (secondaryHex && secondaryHex !== LEGACY_DEFAULT_SECONDARY_COLOR) {
      const secondaryFg = getContrastForeground(secondaryHex);
      rootStyle.setProperty("--secondary", secondaryHex);
      rootStyle.setProperty("--color-secondary", secondaryHex);
      rootStyle.setProperty("--secondary-foreground", secondaryFg);
      rootStyle.setProperty("--color-secondary-foreground", secondaryFg);
    } else {
      clearSecondaryVars(rootStyle);
    }

    return () => {
      clearPrimaryVars(rootStyle);
      clearSecondaryVars(rootStyle);
    };
  }, [brand?.warna_primer, brand?.warna_sekunder]);

  // 2. Sinkronkan meta theme-color dengan warna primer tenant
  useEffect(() => {
    const meta = document.querySelector("meta[name='theme-color']") as HTMLMetaElement | null;
    if (!meta) return;

    if (originalThemeColorRef.current === null) {
      originalThemeColorRef.current = meta.getAttribute("content") || DEFAULT_THEME_COLOR;
    }

    const primaryHex = normalizeHexColor(brand?.warna_primer);
    meta.setAttribute("content", primaryHex || originalThemeColorRef.current || DEFAULT_THEME_COLOR);

    return () => {
      if (originalThemeColorRef.current !== null) {
        meta.setAttribute("content", originalThemeColorRef.current);
      }
    };
  }, [brand?.warna_primer]);

  // 3. Terapkan nama aplikasi secara dinamis tanpa menimpa halaman publik/SEO
  useEffect(() => {
    const customTitle = brand?.nama_aplikasi?.trim();

    if (customTitle) {
      if (!didOverrideTitleRef.current) {
        originalTitleRef.current = document.title;
        didOverrideTitleRef.current = true;
      }
      document.title = customTitle;
    } else if (didOverrideTitleRef.current) {
      if (originalTitleRef.current !== null) {
        document.title = originalTitleRef.current;
      }
      didOverrideTitleRef.current = false;
    }

    return () => {
      if (didOverrideTitleRef.current && originalTitleRef.current !== null) {
        document.title = originalTitleRef.current;
        didOverrideTitleRef.current = false;
      }
    };
  }, [brand?.nama_aplikasi]);

  // 4. Terapkan favicon kustom (update semua icon tags & pulihkan saat reset)
  useEffect(() => {
    const safeFavicon = getSafeBrandUrl(brand?.favicon_url);

    if (safeFavicon) {
      const iconLinks = Array.from(
        document.querySelectorAll(
          "link[rel~='icon'], link[rel='shortcut icon'], link[rel='apple-touch-icon']"
        )
      ) as HTMLLinkElement[];

      if (!savedFaviconsRef.current) {
        savedFaviconsRef.current = iconLinks.map((element) => ({
          element,
          href: element.getAttribute("href"),
          type: element.getAttribute("type"),
        }));
      }

      if (iconLinks.length === 0) {
        const link = document.createElement("link");
        link.rel = "icon";
        link.setAttribute("data-tenant-favicon", "true");
        link.href = safeFavicon;
        document.head.appendChild(link);
      } else {
        for (const link of iconLinks) {
          link.href = safeFavicon;
          link.removeAttribute("type");
        }
      }
    } else if (savedFaviconsRef.current) {
      restoreFavicons(savedFaviconsRef.current);
      savedFaviconsRef.current = null;
    }

    return () => {
      if (savedFaviconsRef.current) {
        restoreFavicons(savedFaviconsRef.current);
        savedFaviconsRef.current = null;
      }
    };
  }, [brand?.favicon_url]);
}
