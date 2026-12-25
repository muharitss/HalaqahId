import { useTenant } from "@/store/tenant-context";
import type { TenantTerminology } from "@/types";

export const DEFAULT_TERMINOLOGY: Record<string, string> = {
  SANTRI: "Santri",
  HALAQAH: "Halaqah",
  MUHAFIZ: "Muhafiz",
  SEKOLAH: "Sekolah",
};

/**
 * Pure helper to resolve a terminology label from a tenant terminology list.
 * Trims non-empty custom/default labels and falls back to explicit fallback,
 * system defaults, or the raw code.
 */
export function resolveTerminologyLabel(
  terminology: TenantTerminology[] | undefined,
  code: string | undefined,
  fallback?: string
): string {
  if (!code || !code.trim()) {
    return fallback || "";
  }
  const upperCode = code.trim().toUpperCase();

  const term = terminology?.find(
    (t) => t.kode_entity?.toUpperCase() === upperCode
  );

  const customLabel = term?.label_custom?.trim();
  if (customLabel) {
    return customLabel;
  }
  const defaultLabel = term?.label_default?.trim();
  if (defaultLabel) {
    return defaultLabel;
  }
  if (fallback && fallback.trim()) {
    return fallback.trim();
  }

  return DEFAULT_TERMINOLOGY[upperCode] || code;
}

/**
 * Hook to retrieve custom terminology label for a specific entity code (e.g., 'SANTRI', 'HALAQAH', 'MUHAFIZ', 'SEKOLAH').
 * Falls back to tenant default label or predefined system default.
 */
export function useTerminology(code: string, fallback?: string): string {
  const { terminology } = useTenant();
  return resolveTerminologyLabel(terminology, code, fallback);
}
