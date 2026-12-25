/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { tenantApi } from "@/lib/api/tenant.api";
import { getTenantSlugFromUrl, isApexTenantFallback } from "@/utils/tenant";
import { useAuthStore } from "@/store/useAuthStore";
import { normalizeLandingPath } from "@/components/custom/seo/seo-utils";
import { PUBLIC_MARKETING_PATHS } from "@/features/landing/constants/seo-landings";
import type { Tenant, TenantBrand, TenantTerminology, TenantFeature } from "@/types";

function shouldResolveTenantForCurrentLocation(slug: string | null): boolean {
  if (!slug) return false;
  if (typeof window === "undefined") return true;

  const hasExplicitTenantParam = Boolean(
    window.location?.search && new URLSearchParams(window.location.search).get("tenant")
  );
  if (hasExplicitTenantParam || import.meta.env.VITE_TENANT_MODE === "single") {
    return true;
  }

  const defaultFallbackSlug = (import.meta.env.VITE_DEFAULT_TENANT_SLUG || "default").toLowerCase();
  if (slug !== defaultFallbackSlug) {
    return true;
  }

  const normalizedPath = normalizeLandingPath(window.location?.pathname || "/");
  if (PUBLIC_MARKETING_PATHS.has(normalizedPath) || normalizedPath.startsWith("/blog/")) {
    return false;
  }

  return true;
}

interface TenantContextType {
  tenant: Tenant | null;
  brand: TenantBrand | null;
  terminology: TenantTerminology[];
  features: TenantFeature[];
  isLoading: boolean;
  error: Error | null;
}

const TenantContext = createContext<TenantContextType | undefined>(undefined);

// Re-export getTenantSlugFromUrl for convenience
export { getTenantSlugFromUrl };

export function resolveEffectiveTenantId(params: {
  resolvedTenantId?: number | null;
  authUser?: { id_tenant?: number | null; isImpersonating?: boolean } | null;
  isApexFallback: boolean;
  shouldResolve: boolean;
}): number | undefined {
  const userTenantId = params.authUser?.id_tenant;
  if (typeof userTenantId === "number" && userTenantId > 0) {
    if (params.authUser?.isImpersonating) {
      return userTenantId;
    }
    if (params.isApexFallback && params.shouldResolve) {
      return userTenantId;
    }
  }
  if (typeof params.resolvedTenantId === "number" && params.resolvedTenantId > 0) {
    return params.resolvedTenantId;
  }
  return undefined;
}

export const TenantProvider: React.FC<{
  children: React.ReactNode;
  locationKey?: string;
}> = ({ children, locationKey }) => {
  const authUser = useAuthStore((state) => state.user);
  const effectiveLocationKey =
    locationKey ??
    (typeof window !== "undefined"
      ? `${window.location.pathname}${window.location.search}`
      : "");

  const slug = useMemo(() => {
    void effectiveLocationKey;
    return getTenantSlugFromUrl();
  }, [effectiveLocationKey]);
  const isApexFallback = useMemo(() => {
    void effectiveLocationKey;
    return isApexTenantFallback();
  }, [effectiveLocationKey]);
  const shouldResolve = useMemo(() => {
    void effectiveLocationKey;
    return shouldResolveTenantForCurrentLocation(slug);
  }, [slug, effectiveLocationKey]);

  // Fetch base tenant information
  const {
    data: tenantResponse,
    isLoading: isLoadingTenant,
    error: tenantError,
  } = useQuery({
    queryKey: ["tenant", slug],
    queryFn: () =>
      slug
        ? tenantApi.resolve(slug)
        : Promise.resolve({ success: false, data: null as unknown as Tenant }),
    enabled: shouldResolve,
    retry: 1,
    staleTime: 1000 * 60 * 10, // 10 minutes cache
  });

  const tenant = tenantResponse?.data || null;
  const activeTenantId = resolveEffectiveTenantId({
    resolvedTenantId: tenant?.id_tenant,
    authUser,
    isApexFallback,
    shouldResolve,
  });

  // Fetch branding info (parallel, dependent on tenant id)
  const { data: brandResponse, isLoading: isLoadingBrand } = useQuery({
    queryKey: ["tenant-brand", activeTenantId],
    queryFn: () => tenantApi.getBrand(activeTenantId!),
    enabled: !!activeTenantId,
    staleTime: 1000 * 60 * 10,
  });

  // Fetch custom terminology mapping (parallel, dependent on tenant id)
  const { data: terminologyResponse, isLoading: isLoadingTerminology } =
    useQuery({
      queryKey: ["tenant-terminology", activeTenantId],
      queryFn: () => tenantApi.getTerminology(activeTenantId!),
      enabled: !!activeTenantId,
      staleTime: 1000 * 60 * 10,
    });

  // Fetch active features gating (parallel, dependent on tenant id)
  const { data: featuresResponse, isLoading: isLoadingFeatures } = useQuery({
    queryKey: ["tenant-features", activeTenantId],
    queryFn: () => tenantApi.getFeatures(activeTenantId!),
    enabled: !!activeTenantId,
    staleTime: 1000 * 60 * 10,
  });

  const contextValue = useMemo<TenantContextType>(() => {
    return {
      tenant,
      brand: brandResponse?.data || null,
      terminology: terminologyResponse?.data || [],
      features: featuresResponse?.data || [],
      isLoading:
        (shouldResolve && !activeTenantId && isLoadingTenant) ||
        (!!activeTenantId &&
          (isLoadingBrand || isLoadingTerminology || isLoadingFeatures)),
      error: (tenantError as Error) || null,
    };
  }, [
    tenant,
    brandResponse,
    terminologyResponse,
    featuresResponse,
    shouldResolve,
    isLoadingTenant,
    isLoadingBrand,
    isLoadingTerminology,
    isLoadingFeatures,
    activeTenantId,
    tenantError,
  ]);

  return (
    <TenantContext.Provider value={contextValue}>
      {children}
    </TenantContext.Provider>
  );
};

export const useTenant = () => {
  const context = useContext(TenantContext);
  if (context === undefined) {
    throw new Error("useTenant must be used within a TenantProvider");
  }
  return context;
};

export const useTerminology = (code: string, fallback?: string): string => {
  const { terminology } = useTenant();
  const matched = terminology.find(
    (t) => t.kode_entity.toUpperCase() === code.toUpperCase()
  );
  return matched?.label_custom || matched?.label_default || fallback || code;
};