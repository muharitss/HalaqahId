const GA_ID_REGEX = /^G-[A-Z0-9]{4,20}$/i;
const VERIFICATION_TOKEN_REGEX = /^[A-Za-z0-9_-]{8,128}$/;
const PROTOCOL_SCHEME_REGEX = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

export function isValidGaId(id?: string | null): boolean {
  if (!id) return false;
  return GA_ID_REGEX.test(id.trim());
}

export function isValidVerificationToken(token?: string | null): boolean {
  if (!token) return false;
  return VERIFICATION_TOKEN_REGEX.test(token.trim());
}

export function isSafeInternalPath(path?: string | null): boolean {
  if (!path) return false;
  const trimmed = path.trim();
  return (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !/[\\\r\n]/.test(trimmed) &&
    !PROTOCOL_SCHEME_REGEX.test(trimmed)
  );
}

export function isSafeAssetUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (isSafeInternalPath(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function getSiteOrigin(): string {
  const configured = import.meta.env?.VITE_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, "");
  }
  return "https://halaqah-id.vercel.app";
}

export function normalizeLandingPath(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}
