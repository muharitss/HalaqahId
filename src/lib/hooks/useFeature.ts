import { useTenant } from "@/store/tenant-context";
import type { TenantFeature } from "@/types";

export const DEFAULT_CORE_FEATURES: Record<string, boolean> = {
  UJIAN: true,
  RUBRIK: true,
  TARGET: true,
  BLOG: true,
  PORTAL_WALI: true,
  KEUANGAN: true,
};

/**
 * Pure helper to determine whether a feature code is enabled given a tenant's feature list.
 * Case-insensitive comparison with core feature defaults.
 */
export function isFeatureCodeEnabled(
  features: TenantFeature[] | undefined | null,
  code: string
): boolean {
  const normalized = code?.trim().toUpperCase();
  if (!normalized) return false;
  const matched = features?.find(
    (f) => f.feature_code?.trim().toUpperCase() === normalized
  );
  if (matched !== undefined) {
    return Boolean(matched.enabled);
  }
  return DEFAULT_CORE_FEATURES[normalized] ?? false;
}

/**
 * Hook to check if a specific tenant feature is enabled.
 * Case-insensitive comparison against tenant features list.
 */
export function useFeature(code: string): boolean {
  const { features } = useTenant();
  return isFeatureCodeEnabled(features, code);
}

/**
 * Hook to retrieve configuration metadata associated with a tenant feature.
 */
export function useFeatureConfig<T = unknown>(code: string): T | null {
  const { features } = useTenant();
  const normalized = code?.trim().toUpperCase();
  if (!normalized) return null;
  const matched = features?.find(
    (f) => f.feature_code?.trim().toUpperCase() === normalized
  );
  return (matched?.config as T) ?? null;
}
