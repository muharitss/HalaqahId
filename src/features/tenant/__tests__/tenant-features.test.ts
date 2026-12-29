import { describe, it, expect, vi, beforeEach } from "vitest";
import axiosClient from "@/lib/axiosClient";
import { isFeatureCodeEnabled } from "@/lib/hooks/useFeature";
import { resolveEffectiveTenantId } from "@/store/tenant-context";
import { tenantAdminApi } from "../api/tenant-admin.api";
import {
  getNavigationGroups,
  getSettingsNavigationItems,
} from "@/config/navigation";
import { Role } from "@/types/domain/enums";
import type { TenantFeature } from "@/types";

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
  },
}));

describe("Per-tenant feature flags frontend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("isFeatureCodeEnabled", () => {
    it("defaults core features to true when not listed", () => {
      expect(isFeatureCodeEnabled([], "UJIAN")).toBe(true);
      expect(isFeatureCodeEnabled([], "RUBRIK")).toBe(true);
      expect(isFeatureCodeEnabled([], "TARGET")).toBe(true);
      expect(isFeatureCodeEnabled([], "BLOG")).toBe(true);
      expect(isFeatureCodeEnabled([], "PORTAL_WALI")).toBe(true);
      expect(isFeatureCodeEnabled(undefined, "ujian")).toBe(true);
    });

    it("honors explicit false and performs case-insensitive matching", () => {
      const features: TenantFeature[] = [
        { id_tenant: 2, feature_code: "rubrik", enabled: false, config: null },
        { id_tenant: 2, feature_code: "SANAD", enabled: true, config: null },
      ];
      expect(isFeatureCodeEnabled(features, "RUBRIK")).toBe(false);
      expect(isFeatureCodeEnabled(features, "  Rubrik ")).toBe(false);
      expect(isFeatureCodeEnabled(features, "sanad")).toBe(true);
    });

    it("returns false for unknown/non-core flags or empty code", () => {
      expect(isFeatureCodeEnabled([], "SANAD")).toBe(false);
      expect(isFeatureCodeEnabled([], "UNKNOWN_FLAG")).toBe(false);
      expect(isFeatureCodeEnabled([], "")).toBe(false);
      expect(isFeatureCodeEnabled([], "   ")).toBe(false);
    });
  });

  describe("resolveEffectiveTenantId", () => {
    it("uses authUser.id_tenant on apex fallback for logged-in users", () => {
      expect(
        resolveEffectiveTenantId({
          resolvedTenantId: 1,
          authUser: { id_tenant: 5, isImpersonating: false },
          isApexFallback: true,
          shouldResolve: true,
        })
      ).toBe(5);
    });

    it("uses authUser.id_tenant while impersonating even off apex fallback", () => {
      expect(
        resolveEffectiveTenantId({
          resolvedTenantId: 1,
          authUser: { id_tenant: 7, isImpersonating: true },
          isApexFallback: false,
          shouldResolve: true,
        })
      ).toBe(7);
    });

    it("uses resolvedTenantId for logged-out subdomain visitors", () => {
      expect(
        resolveEffectiveTenantId({
          resolvedTenantId: 3,
          authUser: null,
          isApexFallback: false,
          shouldResolve: true,
        })
      ).toBe(3);
    });

    it("returns undefined on marketing page when logged out", () => {
      expect(
        resolveEffectiveTenantId({
          resolvedTenantId: null,
          authUser: null,
          isApexFallback: true,
          shouldResolve: false,
        })
      ).toBeUndefined();
    });
  });

  describe("tenantAdminApi feature endpoints", () => {
    it("calls getFeatures and updateFeature with expected URLs and payload", async () => {
      vi.mocked(axiosClient.get).mockResolvedValueOnce({
        data: {
          success: true,
          data: [{ id_tenant: 2, feature_code: "RUBRIK", enabled: false, config: null }],
        },
      } as never);
      vi.mocked(axiosClient.put).mockResolvedValueOnce({
        data: {
          success: true,
          data: { id_tenant: 2, feature_code: "RUBRIK", enabled: true, config: null },
        },
      } as never);

      const list = await tenantAdminApi.getFeatures(2);
      expect(axiosClient.get).toHaveBeenCalledWith("/tenant/2/features");
      expect(list).toHaveLength(1);
      expect(list[0].feature_code).toBe("RUBRIK");

      const updated = await tenantAdminApi.updateFeature(2, {
        feature_code: "RUBRIK",
        enabled: true,
        config: null,
      });
      expect(axiosClient.put).toHaveBeenCalledWith("/tenant/2/features", {
        feature_code: "RUBRIK",
        enabled: true,
        config: null,
      });
      expect(updated.enabled).toBe(true);
    });
  });

  describe("navigation featureCode gating", () => {
    it("assigns featureCode for RUBRIK, TARGET, UJIAN, and BLOG", () => {
      const kepalaSettingsItems = getSettingsNavigationItems(Role.ADMIN);
      expect(kepalaSettingsItems.find((i) => i.path === "/kepala-muhafidz/settings/rubrik")?.featureCode).toBe("RUBRIK");
      expect(kepalaSettingsItems.find((i) => i.path === "/kepala-muhafidz/settings/target")?.featureCode).toBe("TARGET");
      expect(kepalaSettingsItems.find((i) => i.path === "/kepala-muhafidz/settings/ujian")?.featureCode).toBe("UJIAN");

      const superadminItems = getNavigationGroups(Role.SUPERADMIN, {
        isPlatformSuperadmin: true,
      }).flatMap((g) => g.items);
      expect(superadminItems.find((i) => i.path === "/superadmin/blog")?.featureCode).toBe("BLOG");
    });
  });
});
