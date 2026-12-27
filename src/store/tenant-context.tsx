/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { tenantApi } from "@/lib/api/tenant.api";
import { getTenantSlugFromUrl, isApexTenantFallback } from "@/utils/tenant";
import { DEFAULT_BRAND_NAME } from "@/utils/brand-theme";
import { useAuthStore } from "@/store/useAuthStore";
import { normalizeLandingPath } from "@/components/custom/seo/seo-utils";
import { PUBLIC_MARKETING_PATHS } from "@/features/landing/constants/seo-landings";
import { resolveTerminologyLabel } from "@/hooks/useTerminology";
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

export function resolveEffectiveTenantTarget(params: {
  urlSlug: string | null;
  isApexFallback: boolean;
  shouldResolveUrl: boolean;
  user: { id_tenant?: number | null; tenant_slug?: string | null } | null;
  isImpersonating: boolean;
}): {
  slugToResolve: string | null;
  overrideTenantId: number | null;
  useAuthTenant: boolean;
  shouldResolve: boolean;
} {
  const authTenantId =
    typeof params.user?.id_tenant === "number" && params.user.id_tenant > 0
      ? params.user.id_tenant
      : null;

  if (params.isApexFallback) {
    if (authTenantId) {
      const userSlug = params.user?.tenant_slug?.trim().toLowerCase() || null;
      return {
        slugToResolve: userSlug,
        overrideTenantId: authTenantId,
        useAuthTenant: true,
        shouldResolve: Boolean(userSlug),
      };
    }
    // On apex domain while logged out (e.g. Vercel /login), use default app branding
    // instead of firing a 404 GET /api/tenant/default request.
    return {
      slugToResolve: null,
      overrideTenantId: null,
      useAuthTenant: false,
      shouldResolve: false,
    };
  }

  if (authTenantId && params.isImpersonating) {
    const userSlug = params.user?.tenant_slug?.trim().toLowerCase() || null;
    return {
      slugToResolve: userSlug,
      overrideTenantId: authTenantId,
      useAuthTenant: true,
      shouldResolve: Boolean(userSlug),
    };
  }

  return {
    slugToResolve: params.urlSlug,
    overrideTenantId: null,
    useAuthTenant: false,
    shouldResolve: params.shouldResolveUrl && Boolean(params.urlSlug),
  };
}

interface TenantContextType {
  tenant: Tenant | null;
  activeTenantId: number | null;
  brand: TenantBrand | null;
  terminology: TenantTerminology[];
  features: TenantFeature[];
  isLoading: boolean;
  isLoadingTerminology: boolean;
  error: Error | null;
  terminologyError: Error | null;
  refetchTerminology: () => Promise<unknown>;
}

const TenantContext = createContext<TenantContextType | undefined>(undefined);

// Re-export getTenantSlugFromUrl for convenience
export { getTenantSlugFromUrl };

export const TenantProvider: React.FC<{
  children: React.ReactNode;
  locationKey?: string;
}> = ({ children, locationKey }) => {
  const authUser = useAuthStore((state) => state.user);
  const isImpersonating = useAuthStore((state) => state.isImpersonating);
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
  const shouldResolveUrl = useMemo(() => {
    void effectiveLocationKey;
    return shouldResolveTenantForCurrentLocation(slug);
  }, [slug, effectiveLocationKey]);

  const target = useMemo(
    () =>
      resolveEffectiveTenantTarget({
        urlSlug: slug,
        isApexFallback,
        shouldResolveUrl,
        user: authUser,
        isImpersonating: Boolean(authUser?.isImpersonating || isImpersonating),
      }),
    [slug, isApexFallback, shouldResolveUrl, authUser, isImpersonating]
  );

  const resolveSlug = target.slugToResolve;

  // Fetch base tenant information
  const {
    data: tenantResponse,
    isLoading: isLoadingTenant,
    error: tenantError,
  } = useQuery({
    queryKey: ["tenant", resolveSlug],
    queryFn: () =>
      resolveSlug
        ? tenantApi.resolve(resolveSlug)
        : Promise.resolve({ success: false, data: null as unknown as Tenant }),
    enabled: target.shouldResolve && Boolean(resolveSlug),
    retry: 1,
    staleTime: 1000 * 60 * 10, // 10 minutes cache
  });

  const resolvedTenant = tenantResponse?.data || null;
  const activeTenantId =
    resolveEffectiveTenantId({
      resolvedTenantId: resolvedTenant?.id_tenant,
      authUser: authUser
        ? { ...authUser, isImpersonating: Boolean(authUser.isImpersonating || isImpersonating) }
        : null,
      isApexFallback,
      shouldResolve: shouldResolveUrl,
    }) ?? null;

  // Fetch branding info (parallel, dependent on tenant id)
  const { data: brandResponse, isLoading: isLoadingBrand } = useQuery({
    queryKey: ["tenant-brand", activeTenantId],
    queryFn: () => tenantApi.getBrand(activeTenantId!),
    enabled: !!activeTenantId,
    staleTime: 1000 * 60 * 10,
  });

  // Fetch custom terminology mapping (parallel, dependent on tenant id)
  const {
    data: terminologyResponse,
    isLoading: isLoadingTerminology,
    error: terminologyError,
    refetch: refetchTerminology,
  } = useQuery({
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

  const tenant = useMemo<Tenant | null>(() => {
    if (target.useAuthTenant && activeTenantId) {
      if (resolvedTenant && resolvedTenant.id_tenant === activeTenantId) {
        return resolvedTenant;
      }
      return {
        id_tenant: activeTenantId,
        nama_tenant: brandResponse?.data?.nama_aplikasi || DEFAULT_BRAND_NAME,
        slug: authUser?.tenant_slug || slug || "default",
        status: "ACTIVE",
      };
    }
    return resolvedTenant;
  }, [
    target.useAuthTenant,
    activeTenantId,
    resolvedTenant,
    brandResponse?.data?.nama_aplikasi,
    authUser?.tenant_slug,
    slug,
  ]);

  const contextValue = useMemo<TenantContextType>(() => {
    return {
      tenant,
      activeTenantId,
      brand: brandResponse?.data || null,
      terminology: terminologyResponse?.data || [],
      features: featuresResponse?.data || [],
      isLoading:
        (Boolean(resolveSlug) && target.shouldResolve && !activeTenantId && isLoadingTenant) ||
        (!!activeTenantId &&
          (isLoadingBrand || isLoadingTerminology || isLoadingFeatures)),
      isLoadingTerminology,
      error: (tenantError as Error) || null,
      terminologyError: (terminologyError as Error) || null,
      refetchTerminology,
    };
  }, [
    tenant,
    activeTenantId,
    brandResponse,
    terminologyResponse,
    featuresResponse,
    resolveSlug,
    target.shouldResolve,
    isLoadingTenant,
    isLoadingBrand,
    isLoadingTerminology,
    isLoadingFeatures,
    tenantError,
    terminologyError,
    refetchTerminology,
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

export const useOptionalTenant = (): TenantContextType | null => {
  return useContext(TenantContext) ?? null;
};

export const useTerminology = (code: string, fallback?: string): string => {
  const { terminology } = useTenant();
  return resolveTerminologyLabel(terminology, code, fallback);
};
