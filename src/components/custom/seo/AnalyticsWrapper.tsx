import React, { useEffect } from "react";
import { router } from "@/routes";
import { usePublicSeoSettings } from "./usePublicSeoSettings";
import {
  isSafeAssetUrl,
  isValidGaId,
  isValidVerificationToken,
} from "./seo-utils";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const DEFAULT_GA_ID = import.meta.env?.VITE_GA_ID || "G-9J40TV1X20";

export const AnalyticsWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data: settings } = usePublicSeoSettings();

  const candidateGaId = settings?.seo_analytics_id?.trim() || DEFAULT_GA_ID;
  const activeGaId = isValidGaId(candidateGaId) ? candidateGaId : null;

  useEffect(() => {
    if (!settings) return;

    // 1. Google Search Console Verification (validated token only)
    if (isValidVerificationToken(settings.seo_google_verification)) {
      let meta = document.querySelector('meta[name="google-site-verification"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("name", "google-site-verification");
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", settings.seo_google_verification!.trim());
    }

    // 2. Dynamic Favicon Injection (safe URL only)
    if (isSafeAssetUrl(settings.seo_favicons)) {
      let favicon = document.querySelector('link[rel="icon"]');
      if (!favicon) {
        favicon = document.createElement("link");
        favicon.setAttribute("rel", "icon");
        document.head.appendChild(favicon);
      }
      favicon.setAttribute("href", settings.seo_favicons!.trim());
    }
  }, [settings]);

  useEffect(() => {
    if (!activeGaId) return;

    // Initialize dataLayer and gtag with native Arguments object (gtag.js ignores plain Arrays)
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") {
      window.gtag = function () {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer?.push(arguments);
      };
      window.gtag("js", new Date());
    }

    const existingScript = document.querySelector(
      `script[data-ga-id="${activeGaId}"]`
    );
    if (!existingScript) {
      const script = document.createElement("script");
      script.async = true;
      script.setAttribute("data-ga-id", activeGaId);
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(activeGaId)}`;
      document.head.appendChild(script);
    }

    let lastPath = window.location.pathname;
    window.gtag("config", activeGaId, {
      page_path: lastPath,
    });

    // Track SPA navigations via React Router subscription (handles <Link> & popstate)
    const unsubscribe = router.subscribe((state) => {
      const nextPath = state.location.pathname;
      if (nextPath !== lastPath && typeof window.gtag === "function") {
        lastPath = nextPath;
        window.gtag("config", activeGaId, {
          page_path: nextPath,
        });
      }
    });

    return unsubscribe;
  }, [activeGaId]);

  return <>{children}</>;
};
