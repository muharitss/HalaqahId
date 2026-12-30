import type { UpdateTenantBrandPayload } from "@/features/tenant/types";

export const DEFAULT_BRAND_NAME = "Halaqah.id";
export const DEFAULT_PRIMARY_COLOR = "#60a50e";
export const DEFAULT_SECONDARY_PICKER_COLOR = "#10b981";
export const LIGHT_SURFACE_THEME_COLOR = "#ffffff";
export const DARK_SURFACE_THEME_COLOR = "#09090b";
export const DEFAULT_THEME_COLOR = LIGHT_SURFACE_THEME_COLOR;
export const LEGACY_DEFAULT_SECONDARY_COLOR = "#fafafa";

export const BRAND_TEXT_LIMITS = {
  nama_aplikasi: 120,
  copyright_text: 255,
  url: 2048,
} as const;

const HEX_COLOR_REGEX = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;

function hasControlOrWhitespace(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) {
      return true;
    }
  }
  return /\s/.test(value);
}

export function normalizeHexColor(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  const match = HEX_COLOR_REGEX.exec(trimmed);
  if (!match) return null;
  const hex = match[1].toLowerCase();
  if (hex.length === 3) {
    return `#${hex[0]}${hex[0]}${hex[1]}${hex[1]}${hex[2]}${hex[2]}`;
  }
  return `#${hex}`;
}

function linearizeChannel(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

export function getContrastForeground(hexColor: string): "#ffffff" | "#0f172a" {
  const normalized = normalizeHexColor(hexColor) ?? DEFAULT_PRIMARY_COLOR;
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);

  const luminance =
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b);

  const contrastWithWhite = 1.05 / (luminance + 0.05);
  const contrastWithDark = (luminance + 0.05) / (0.011 + 0.05);

  return contrastWithWhite >= contrastWithDark ? "#ffffff" : "#0f172a";
}

export function isSafeBrandUrl(value?: string | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (
    !trimmed ||
    trimmed.length > BRAND_TEXT_LIMITS.url ||
    hasControlOrWhitespace(trimmed)
  ) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    if (parsed.username || parsed.password) {
      return false;
    }
    if (!parsed.hostname || /["'<>]/.test(parsed.hostname)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function getSafeBrandUrl(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return isSafeBrandUrl(trimmed) ? trimmed : null;
}

export function resolveHeaderBrandLogo(params: {
  userSchoolId?: number | null;
  activeSekolah?: {
    id_sekolah: number;
    nama_sekolah?: string | null;
    logo_url?: string | null;
  } | null;
  brand?: {
    logo_url?: string | null;
    nama_aplikasi?: string | null;
  } | null;
}): { src: string | null; alt: string } {
  const schoolLogo =
    params.userSchoolId && params.activeSekolah?.id_sekolah === params.userSchoolId
      ? getSafeBrandUrl(params.activeSekolah.logo_url)
      : null;
  if (schoolLogo) {
    return {
      src: schoolLogo,
      alt: params.activeSekolah?.nama_sekolah?.trim() || params.brand?.nama_aplikasi || "Logo",
    };
  }
  return {
    src: getSafeBrandUrl(params.brand?.logo_url),
    alt: params.brand?.nama_aplikasi || "Logo",
  };
}

export function getColorPickerValue(
  value?: string | null,
  fallback: string = DEFAULT_PRIMARY_COLOR
): string {
  return normalizeHexColor(value) ?? fallback;
}

export function validateTenantBrandPayload(
  payload: UpdateTenantBrandPayload
): string | null {
  if (payload.nama_aplikasi && payload.nama_aplikasi.length > BRAND_TEXT_LIMITS.nama_aplikasi) {
    return `Nama aplikasi maksimal ${BRAND_TEXT_LIMITS.nama_aplikasi} karakter`;
  }
  if (payload.copyright_text && payload.copyright_text.length > BRAND_TEXT_LIMITS.copyright_text) {
    return `Teks hak cipta maksimal ${BRAND_TEXT_LIMITS.copyright_text} karakter`;
  }
  if (payload.warna_primer && !normalizeHexColor(payload.warna_primer)) {
    return `Warna primer harus berformat kode Hex (contoh: ${DEFAULT_PRIMARY_COLOR})`;
  }
  if (payload.warna_sekunder && !normalizeHexColor(payload.warna_sekunder)) {
    return `Warna sekunder harus berformat kode Hex (contoh: ${DEFAULT_SECONDARY_PICKER_COLOR})`;
  }
  for (const [label, url] of [
    ["URL Logo", payload.logo_url],
    ["URL Favicon", payload.favicon_url],
    ["URL Background Login", payload.login_background_url],
  ] as const) {
    if (url && !isSafeBrandUrl(url)) {
      return `${label} harus berupa URL http:// atau https:// yang valid tanpa kredensial`;
    }
  }
  return null;
}
