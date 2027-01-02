import type {
  SuperadminFormErrors,
  SuperadminFormTabId,
  SuperadminNavGroup,
  SuperadminNavItem,
  SuperadminTabId,
  WaGatewayProviderOption,
  WaGatewayProviderValue,
} from "../types/superadmin.types";

export const SUPERADMIN_NAV_GROUPS: readonly SuperadminNavGroup[] = [
  {
    id: "sistem-global",
    label: "Sistem Global",
    items: [
      { id: "platform", label: "Umum & Registrasi", group: "sistem-global" },
      { id: "integrasi", label: "Integrasi API", group: "sistem-global" },
      { id: "keamanan", label: "Keamanan Global", group: "sistem-global" },
    ],
  },
  {
    id: "pemasaran-seo",
    label: "Pemasaran & SEO",
    items: [
      { id: "seo", label: "SEO & Meta Tags", group: "pemasaran-seo" },
      { id: "redirects", label: "Redirect URL", group: "pemasaran-seo" },
      { id: "landing", label: "Landing Page CMS", group: "pemasaran-seo" },
      { id: "testimoni", label: "Testimoni Lembaga", group: "pemasaran-seo" },
    ],
  },
];

export const SUPERADMIN_NAV_ITEMS: readonly SuperadminNavItem[] =
  SUPERADMIN_NAV_GROUPS.flatMap((group) => group.items);

export const ALLOWED_SUPERADMIN_TABS = new Set<SuperadminTabId>(
  SUPERADMIN_NAV_ITEMS.map((item) => item.id)
);

export const FORM_TAB_KEYS: Record<SuperadminFormTabId, readonly string[]> = {
  platform: ["app_name", "registration_policy", "maintenance_mode"],
  integrasi: [
    "openai_api_key",
    "openai_model",
    "openai_token_budget_per_school",
    "wa_gateway_provider",
    "wa_gateway_key",
    "smtp_host",
    "smtp_port",
    "smtp_user",
    "smtp_password",
  ],
  keamanan: ["jwt_expiry_minutes", "trash_retention_days"],
  seo: [
    "seo_site_title",
    "seo_default_keywords",
    "seo_default_description",
    "seo_analytics_id",
    "seo_google_verification",
    "seo_canonical",
    "seo_favicons",
    "seo_logo",
    "seo_og_image_default",
    "seo_twitter_image_default",
    "seo_robots",
    "seo_organization_schema",
    "seo_social_links",
  ],
};

const FORM_TAB_IDS: readonly SuperadminFormTabId[] = [
  "platform",
  "integrasi",
  "keamanan",
  "seo",
];

const ALL_FORM_KEYS: readonly string[] = FORM_TAB_IDS.flatMap(
  (tabId) => FORM_TAB_KEYS[tabId]
);

const FORM_TAB_LABEL_MAP: Record<SuperadminFormTabId, string> = {
  platform: "Umum & Registrasi",
  integrasi: "Integrasi API",
  keamanan: "Keamanan Global",
  seo: "SEO & Meta Tags",
};

export const WA_GATEWAY_PROVIDERS: readonly WaGatewayProviderOption[] = [
  {
    value: "fonnte",
    label: "Fonnte",
    description: "Gateway WhatsApp populer untuk notifikasi Indonesia",
  },
  {
    value: "wablas",
    label: "Wablas",
    description: "Layanan gateway WhatsApp multi-device",
  },
  {
    value: "meta-cloud",
    label: "Meta Cloud API",
    description: "WhatsApp Business Cloud API resmi dari Meta",
  },
  {
    value: "console-dev",
    label: "Console Dev",
    description: "Mode simulasi lokal untuk pengembangan tanpa pengiriman nyata",
  },
];

const VALID_WA_PROVIDER_VALUES = new Set<WaGatewayProviderValue>(
  WA_GATEWAY_PROVIDERS.map((option) => option.value)
);

export function resolveSuperadminTab(
  rawTab: string | null | undefined
): SuperadminTabId {
  if (rawTab && ALLOWED_SUPERADMIN_TABS.has(rawTab as SuperadminTabId)) {
    return rawTab as SuperadminTabId;
  }
  return "platform";
}

export function isFormSuperadminTab(
  tab: SuperadminTabId
): tab is SuperadminFormTabId {
  return (FORM_TAB_IDS as readonly string[]).includes(tab);
}

export function normalizeWaProviderValue(
  raw?: string | null
): WaGatewayProviderValue | "" {
  if (typeof raw !== "string") return "";
  const normalized = raw.trim().toLowerCase();
  if (normalized === "meta") return "meta-cloud";
  if (VALID_WA_PROVIDER_VALUES.has(normalized as WaGatewayProviderValue)) {
    return normalized as WaGatewayProviderValue;
  }
  return "";
}

export function normalizeSettingsSnapshot(
  raw: Record<string, string>
): Record<string, string> {
  const next: Record<string, string> = { ...raw };
  if (typeof next.wa_gateway_provider === "string") {
    const trimmedLower = next.wa_gateway_provider.trim().toLowerCase();
    if (trimmedLower === "meta") {
      next.wa_gateway_provider = "meta-cloud";
    }
  }
  return next;
}

export function getDirtySettingKeys(
  formData: Record<string, string>,
  initialData: Record<string, string>
): string[] {
  const candidateKeys = new Set<string>(ALL_FORM_KEYS);
  for (const key of Object.keys(formData)) {
    if (ALL_FORM_KEYS.includes(key)) candidateKeys.add(key);
  }
  for (const key of Object.keys(initialData)) {
    if (ALL_FORM_KEYS.includes(key)) candidateKeys.add(key);
  }

  const dirty: string[] = [];
  for (const key of candidateKeys) {
    if ((formData[key] ?? "") !== (initialData[key] ?? "")) {
      dirty.push(key);
    }
  }
  return dirty;
}

export function getDirtyFormTabs(dirtyKeys: string[]): SuperadminFormTabId[] {
  if (dirtyKeys.length === 0) return [];
  const keySet = new Set(dirtyKeys);
  return FORM_TAB_IDS.filter((tabId) =>
    FORM_TAB_KEYS[tabId].some((key) => keySet.has(key))
  );
}

export function getDirtyTabLabels(dirtyTabs: SuperadminFormTabId[]): string[] {
  return dirtyTabs.map((tabId) => FORM_TAB_LABEL_MAP[tabId]);
}

export function buildDirtySettingsPayload(
  formData: Record<string, string>,
  dirtyKeys: string[]
): Record<string, string> {
  const payload: Record<string, string> = {};
  for (const key of dirtyKeys) {
    payload[key] = formData[key] ?? "";
  }
  return payload;
}

export function isOpenAiConfigured(data: Record<string, string>): boolean {
  return Boolean(data.openai_api_key?.trim());
}

export function isWaGatewayConfigured(data: Record<string, string>): boolean {
  const provider = normalizeWaProviderValue(data.wa_gateway_provider);
  if (!provider) return false;
  return provider === "console-dev" || Boolean(data.wa_gateway_key?.trim());
}

export function isSmtpConfigured(data: Record<string, string>): boolean {
  return (
    Boolean(data.smtp_host?.trim()) &&
    Boolean(data.smtp_user?.trim() || data.smtp_password?.trim())
  );
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateSuperadminSettings(
  formData: Record<string, string>,
  keysToValidate: string[]
): SuperadminFormErrors {
  const errors: SuperadminFormErrors = {};

  for (const key of keysToValidate) {
    const rawValue = formData[key] ?? "";
    const trimmed = rawValue.trim();

    if (key === "app_name" && !trimmed) {
      errors[key] = "Nama platform tidak boleh kosong.";
      continue;
    }

    if (key === "wa_gateway_provider" && trimmed) {
      if (!normalizeWaProviderValue(trimmed)) {
        errors[key] = "Pilih salah satu provider WhatsApp yang tersedia.";
      }
      continue;
    }

    if (key === "openai_token_budget_per_school" && trimmed) {
      const parsed = Number(trimmed);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100_000_000) {
        errors[key] = "Budget token harus bilangan bulat 0 hingga 100.000.000.";
      }
      continue;
    }

    if (key === "smtp_port" && trimmed) {
      const parsed = Number(trimmed);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
        errors[key] = "Port SMTP harus bilangan bulat 1 hingga 65535.";
      }
      continue;
    }

    if (key === "jwt_expiry_minutes") {
      const parsed = Number(trimmed);
      if (
        !trimmed ||
        !Number.isInteger(parsed) ||
        parsed < 5 ||
        parsed > 10080
      ) {
        errors[key] = "Durasi sesi JWT harus antara 5 hingga 10.080 menit.";
      }
      continue;
    }

    if (key === "trash_retention_days") {
      const parsed = Number(trimmed);
      if (
        !trimmed ||
        !Number.isInteger(parsed) ||
        parsed < 1 ||
        parsed > 3650
      ) {
        errors[key] = "Retensi tempat sampah harus antara 1 hingga 3.650 hari.";
      }
      continue;
    }

    if (key === "seo_analytics_id" && trimmed) {
      if (!/^G-[A-Z0-9]{4,20}$/i.test(trimmed)) {
        errors[key] = "Format Google Analytics ID tidak valid (contoh: G-XXXXXXXXXX).";
      }
      continue;
    }

    if (key === "seo_google_verification" && trimmed) {
      if (!/^[A-Za-z0-9_-]{8,128}$/.test(trimmed)) {
        errors[key] = "Kode verifikasi Google tidak valid (8–128 karakter alfanumerik, _, atau -).";
      }
      continue;
    }

    if (key === "seo_canonical" && trimmed) {
      if (!isValidHttpUrl(trimmed)) {
        errors[key] = "URL canonical harus berupa URL http:// atau https:// yang valid.";
      }
      continue;
    }

    if (
      (key === "seo_favicons" ||
        key === "seo_logo" ||
        key === "seo_og_image_default" ||
        key === "seo_twitter_image_default") &&
      trimmed
    ) {
      const isInternalPath = trimmed.startsWith("/") && !trimmed.startsWith("//");
      if (!isInternalPath && !isValidHttpUrl(trimmed)) {
        errors[key] = "Gunakan URL http(s) yang valid atau path internal yang diawali '/'.";
      }
      continue;
    }

    if (key === "seo_organization_schema" && trimmed) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        if (
          typeof parsed !== "object" ||
          parsed === null ||
          Array.isArray(parsed)
        ) {
          errors[key] = "Organization Schema harus berupa objek JSON yang valid.";
        }
      } catch {
        errors[key] = "Organization Schema harus berupa objek JSON yang valid.";
      }
      continue;
    }

    if (key === "seo_social_links" && trimmed) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        if (!Array.isArray(parsed)) {
          errors[key] = "Social Links harus berupa array JSON URL http(s).";
        } else if (
          parsed.some((item) => typeof item !== "string" || !isValidHttpUrl(item))
        ) {
          errors[key] = "Setiap item Social Links harus berupa URL http(s) yang valid.";
        }
      } catch {
        errors[key] = "Social Links harus berupa array JSON URL http(s).";
      }
    }
  }

  return errors;
}

function normalizePathForCompare(raw: string): string {
  const pathPart = raw.split(/[?#]/)[0] || "";
  return pathPart.length > 1 ? pathPart.replace(/\/+$/, "") || "/" : pathPart;
}

export function validateRedirectInput(
  fromPath: string,
  toPath: string
): string | null {
  const cleanFrom = fromPath.trim();
  const cleanTo = toPath.trim();

  if (
    !cleanFrom ||
    cleanFrom.length > 512 ||
    !cleanFrom.startsWith("/") ||
    cleanFrom.startsWith("//") ||
    /[?#\\\r\n]/.test(cleanFrom)
  ) {
    return "Path asal harus berupa path internal tunggal yang diawali '/' tanpa query, hash, atau karakter terlarang.";
  }

  if (
    !cleanTo ||
    cleanTo.length > 1024 ||
    !cleanTo.startsWith("/") ||
    cleanTo.startsWith("//") ||
    /[\\\r\n]/.test(cleanTo) ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(cleanTo)
  ) {
    return "Path tujuan harus berupa path internal aplikasi yang diawali '/' tunggal.";
  }

  if (normalizePathForCompare(cleanFrom) === normalizePathForCompare(cleanTo)) {
    return "Path asal dan path tujuan tidak boleh sama.";
  }

  return null;
}

export function getRedirectStatusMeta(statusCode: number): {
  label: string;
  isPermanent: boolean;
} {
  switch (statusCode) {
    case 301:
      return { label: "301 Permanen", isPermanent: true };
    case 308:
      return { label: "308 Permanen", isPermanent: true };
    case 307:
      return { label: "307 Sementara", isPermanent: false };
    case 302:
    default:
      return { label: `${statusCode} Sementara`, isPermanent: false };
  }
}
