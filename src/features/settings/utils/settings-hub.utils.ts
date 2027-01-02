import { Role } from "@/types/domain/enums";
import { isPlatformSuperadminUser } from "@/routes/guards";
import type { AuthUser } from "@/types/domain/auth";
import type { SystemSettingItem } from "@/features/settings/api/services/systemSettingsService";

export type SettingsHubRoleVariant =
  | "PLATFORM_SUPERADMIN"
  | "TENANT_SUPERADMIN"
  | "ADMIN"
  | "KOORDINATOR_TAHFIZ"
  | "MUHAFIZ";

export interface SettingsHeaderConfig {
  title: string;
  subtitle: string;
  showSearch: boolean;
  showAuditLog: boolean;
  auditLogPath: string | null;
}

export interface PlatformHealthSummary {
  isMaintenance: boolean;
  connectedIntegrationsCount: number;
}

export interface MuhafizHalaqahSummary {
  hasHalaqah: boolean;
  primaryName: string | null;
  count: number;
}

export function resolveSettingsRoleVariant(
  user?: AuthUser | null
): SettingsHubRoleVariant {
  if (user?.role === Role.SUPERADMIN) {
    return isPlatformSuperadminUser(user)
      ? "PLATFORM_SUPERADMIN"
      : "TENANT_SUPERADMIN";
  }
  if (user?.role === Role.ADMIN) return "ADMIN";
  if (user?.role === Role.KOORDINATOR_TAHFIZ) return "KOORDINATOR_TAHFIZ";
  return "MUHAFIZ";
}

export function resolveSettingsBasePath(user?: AuthUser | null): string {
  if (user?.role === Role.SUPERADMIN) return "/superadmin/settings";
  if (user?.role === Role.ADMIN || user?.role === Role.KOORDINATOR_TAHFIZ) {
    return "/kepala-muhafidz/settings";
  }
  return "/muhafidz/settings";
}

export function resolveImpersonationBackLabel(user?: AuthUser | null): string {
  return user?.originalUser?.role === Role.SUPERADMIN
    ? "Kembali ke Superadmin"
    : "Kembali ke Admin";
}

export function getSettingsHeaderConfig(
  variant: SettingsHubRoleVariant
): SettingsHeaderConfig {
  switch (variant) {
    case "PLATFORM_SUPERADMIN":
      return {
        title: "Pengaturan Platform",
        subtitle:
          "Kelola konfigurasi sistem global, integrasi pihak ketiga, tata kelola, dan akun Anda.",
        showSearch: true,
        showAuditLog: true,
        auditLogPath: "/superadmin/audit-logs",
      };
    case "TENANT_SUPERADMIN":
      return {
        title: "Pengaturan Tenant",
        subtitle:
          "Kelola akun, tata kelola peran, identitas white-label, dan integrasi tenant Anda.",
        showSearch: true,
        showAuditLog: true,
        auditLogPath: "/superadmin/audit-logs",
      };
    case "ADMIN":
      return {
        title: "Pengaturan",
        subtitle:
          "Kelola akun, identitas lembaga, standar kurikulum, integrasi, dan keamanan akses.",
        showSearch: true,
        showAuditLog: true,
        auditLogPath: "/kepala-muhafidz/audit-logs",
      };
    case "KOORDINATOR_TAHFIZ":
      return {
        title: "Pengaturan",
        subtitle:
          "Kelola akun pribadi, profil operasional lembaga, standar kurikulum, dan kepatuhan.",
        showSearch: true,
        showAuditLog: true,
        auditLogPath: "/kepala-muhafidz/audit-logs",
      };
    case "MUHAFIZ":
    default:
      return {
        title: "Pengaturan",
        subtitle:
          "Kelola akun pribadi, preferensi aplikasi, panduan SOP, dan sesi perangkat Anda.",
        showSearch: false,
        showAuditLog: false,
        auditLogPath: null,
      };
  }
}

export function matchesSettingsSearch(
  item: { title: string; description?: string; keywords?: string },
  query: string
): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return true;
  return (
    item.title.toLowerCase().includes(q) ||
    (item.description?.toLowerCase().includes(q) ?? false) ||
    (item.keywords?.toLowerCase().includes(q) ?? false)
  );
}

function hasSettingValue(map: Record<string, string>, keys: string[]): boolean {
  return keys.some((key) => {
    const val = map[key];
    return typeof val === "string" && val.trim().length > 0;
  });
}

export function extractPlatformHealthSummary(
  items?: SystemSettingItem[] | null
): PlatformHealthSummary {
  const map: Record<string, string> = {};
  if (Array.isArray(items)) {
    for (const item of items) {
      map[item.key] = item.value ?? "";
    }
  }

  const isMaintenance = map.maintenance_mode?.trim().toLowerCase() === "true";

  const hasOpenAi = hasSettingValue(map, ["openai_api_key"]);
  const hasWhatsapp = hasSettingValue(map, ["wa_api_key", "whatsapp_api_key"]);
  const hasEmail = hasSettingValue(map, [
    "smtp_host",
    "smtp_user",
    "brevo_api_key",
  ]);

  const connectedIntegrationsCount =
    Number(hasOpenAi) + Number(hasWhatsapp) + Number(hasEmail);

  return {
    isMaintenance,
    connectedIntegrationsCount,
  };
}

export function getMuhafizHalaqahSummary(
  user?: AuthUser | null
): MuhafizHalaqahSummary {
  if (!user) {
    return { hasHalaqah: false, primaryName: null, count: 0 };
  }

  const list = Array.isArray(user.halaqahs) ? user.halaqahs : [];
  const primaryName =
    user.halaqah?.name_halaqah?.trim() ||
    list.find((h) => h.name_halaqah?.trim())?.name_halaqah?.trim() ||
    null;

  const count = list.length > 0 ? list.length : user.halaqah ? 1 : 0;
  const hasHalaqah = Boolean(
    user.has_halaqah || user.id_halaqah || user.halaqah || list.length > 0
  );

  return {
    hasHalaqah,
    primaryName,
    count: hasHalaqah ? Math.max(count, 1) : 0,
  };
}
