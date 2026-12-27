export const RESERVED_SUBDOMAINS = [
  "www",
  "app",
  "admin",
  "api",
  "portal",
  "staging",
  "halaqah-id",
  "halaqahid",
  "halaqahid-be",
] as const;

export const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/;

export const RESERVED_TENANT_SLUGS = new Set<string>([
  ...RESERVED_SUBDOMAINS,
  "default",
  "platform",
  "mail",
  "smtp",
  "ftp",
  "static",
  "assets",
  "cdn",
  "docs",
  "status",
]);

export function generateTenantSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 63)
    .replace(/-+$/g, "");
}

export function validateSlugFormat(rawSlug: string): {
  cleanSlug: string;
  valid: boolean;
  error: string | null;
} {
  const cleanSlug = rawSlug.trim().toLowerCase();

  if (!cleanSlug) {
    return { cleanSlug, valid: false, error: null };
  }

  if (cleanSlug.length < 3) {
    return { cleanSlug, valid: false, error: "Slug minimal 3 karakter" };
  }

  if (cleanSlug.length > 63) {
    return { cleanSlug, valid: false, error: "Slug maksimal 63 karakter" };
  }

  if (!SLUG_REGEX.test(cleanSlug)) {
    return {
      cleanSlug,
      valid: false,
      error:
        "Hanya boleh huruf kecil, angka, dan strip (-), tanpa strip di awal atau akhir",
    };
  }

  if (/^\d+$/.test(cleanSlug)) {
    return {
      cleanSlug,
      valid: false,
      error: "Slug tidak boleh seluruhnya berupa angka",
    };
  }

  if (RESERVED_TENANT_SLUGS.has(cleanSlug)) {
    return {
      cleanSlug,
      valid: false,
      error: "Slug ini dicadangkan oleh sistem, silakan pilih slug lain",
    };
  }

  return { cleanSlug, valid: true, error: null };
}

export const isPlatformHostname = (hostname: string): boolean =>
  hostname.endsWith(".vercel.app") ||
  hostname.endsWith(".pages.dev") ||
  hostname.endsWith(".railway.app") ||
  hostname.endsWith(".render.com") ||
  hostname.endsWith(".netlify.app");

export function buildTenantAccessUrl(slug: string): {
  url: string;
  mode: "apex" | "subdomain";
} {
  const cleanSlug = (slug || "").trim().toLowerCase();
  if (typeof window === "undefined") {
    return { url: `https://${cleanSlug}.halaqah.id/login`, mode: "subdomain" };
  }

  const { protocol, hostname, port, origin } = window.location;
  const isIpOrLocal =
    !hostname ||
    hostname === "localhost" ||
    /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname) ||
    hostname.includes(":");

  if (isIpOrLocal || isPlatformHostname(hostname)) {
    const safeOrigin = origin || `${protocol}//${hostname}${port ? `:${port}` : ""}`;
    return { url: `${safeOrigin}/login`, mode: "apex" };
  }

  const parts = hostname.split(".");
  const baseDomain = parts.length > 2 ? parts.slice(1).join(".") : hostname;
  const portPart = port ? `:${port}` : "";
  return {
    url: `${protocol}//${cleanSlug}.${baseDomain}${portPart}/login`,
    mode: "subdomain",
  };
}

const resolveSubdomainFromHostname = (hostname: string): string | null => {
  if (!hostname || /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname) || hostname.includes(":")) {
    return null;
  }
  const parts = hostname.split(".");

  // Handle local development subdomain (e.g., pesantren-a.localhost)
  if (hostname.endsWith(".localhost") && parts.length === 2) {
    const subdomain = parts[0].toLowerCase();
    return (RESERVED_SUBDOMAINS as readonly string[]).includes(subdomain)
      ? null
      : subdomain;
  }

  // On platform domains (*.vercel.app), project name is parts[parts.length - 3]
  // Subdomain only exists if parts.length > 3 (e.g. tenant.project.vercel.app)
  if (isPlatformHostname(hostname)) {
    if (parts.length > 3) {
      const subdomain = parts[0].toLowerCase();
      if (!(RESERVED_SUBDOMAINS as readonly string[]).includes(subdomain)) {
        return subdomain;
      }
    }
    return null;
  }

  if (parts.length > 2) {
    const subdomain = parts[0].toLowerCase();
    if (!(RESERVED_SUBDOMAINS as readonly string[]).includes(subdomain)) {
      return subdomain;
    }
  }

  return null;
};

/**
 * Returns true when tenant resolution falls back to the default slug on an
 * apex/root domain (no explicit ?tenant= query param, not single-tenant mode,
 * and no non-reserved tenant subdomain).
 */
export const isApexTenantFallback = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  if (window.location?.search) {
    const urlParam = new URLSearchParams(window.location.search).get("tenant");
    if (urlParam) {
      return false;
    }
  }

  if (import.meta.env.VITE_TENANT_MODE === "single") {
    return false;
  }

  if (window.location?.hostname) {
    const subdomain = resolveSubdomainFromHostname(window.location.hostname);
    if (subdomain) {
      return false;
    }
  }

  return true;
};

// Helper to determine the tenant slug from host, query param, or environment
export const getTenantSlugFromUrl = (): string | null => {
  // 1. Query parameter override (e.g. ?tenant=pesantren-a) for dev/previewing
  if (typeof window !== "undefined" && window.location?.search) {
    const urlParam = new URLSearchParams(window.location.search).get("tenant");
    if (urlParam) {
      return urlParam.toLowerCase().trim();
    }
  }

  // 2. Backward compatibility: single tenant mode
  const isSingleMode = import.meta.env.VITE_TENANT_MODE === "single";
  if (isSingleMode) {
    return import.meta.env.VITE_DEFAULT_TENANT_SLUG || "default";
  }

  // 3. Subdomain resolving
  if (typeof window !== "undefined" && window.location?.hostname) {
    const subdomain = resolveSubdomainFromHostname(window.location.hostname);
    if (subdomain) {
      return subdomain;
    }
  }

  // 4. Fallback to default tenant slug
  return import.meta.env.VITE_DEFAULT_TENANT_SLUG || "default";
};
