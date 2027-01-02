import { describe, it, expect, vi, beforeEach } from "vitest";
import axiosClient from "@/lib/axiosClient";
import { resolveTerminologyLabel, DEFAULT_TERMINOLOGY } from "@/hooks/useTerminology";
import { resolveEffectiveTenantTarget } from "@/store/tenant-context";
import {
  getAllNavigableItems,
  getNavigationGroups,
  getSettingsNavigationItems,
} from "@/config/navigation";
import { tenantApi } from "@/lib/api/tenant.api";
import { Role } from "@/types/domain/enums";
import type { TenantTerminology } from "@/types";
import { resolveTerminologyPreview } from "../constants/terminology.constants";

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
  },
}));

describe("Terminology Feature Frontend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("resolveTerminologyLabel", () => {
    const terms: TenantTerminology[] = [
      {
        id_term: 1,
        id_tenant: 2,
        kode_entity: "santri",
        label_default: "Santri",
        label_custom: "  Murid  ",
      },
      {
        id_term: 2,
        id_tenant: 2,
        kode_entity: "HALAQAH",
        label_default: "Halaqah",
        label_custom: "   ",
      },
    ];

    it("returns trimmed custom label matched case-insensitively", () => {
      expect(resolveTerminologyLabel(terms, "SANTRI")).toBe("Murid");
      expect(resolveTerminologyLabel(terms, "santri")).toBe("Murid");
    });

    it("falls back to label_default when custom label is blank or whitespace", () => {
      expect(resolveTerminologyLabel(terms, "HALAQAH")).toBe("Halaqah");
    });

    it("falls back to explicit fallback or DEFAULT_TERMINOLOGY instead of raw uppercase code", () => {
      expect(resolveTerminologyLabel([], "MUHAFIZ")).toBe(DEFAULT_TERMINOLOGY.MUHAFIZ);
      expect(resolveTerminologyLabel(undefined, "SEKOLAH")).toBe("Sekolah");
      expect(resolveTerminologyLabel([], "CUSTOM_TERM", "Fallback")).toBe("Fallback");
      expect(resolveTerminologyLabel([], "CUSTOM_TERM")).toBe("CUSTOM_TERM");
    });

    it("handles empty or undefined code safely without throwing", () => {
      expect(resolveTerminologyLabel(terms, "")).toBe("");
      expect(resolveTerminologyLabel(terms, undefined, "Default")).toBe("Default");
    });
  });

  describe("resolveEffectiveTenantTarget", () => {
    it("uses URL slug on subdomain for normal logged-in user", () => {
      expect(
        resolveEffectiveTenantTarget({
          urlSlug: "pesantren-a",
          isApexFallback: false,
          shouldResolveUrl: true,
          user: { id_tenant: 2, tenant_slug: "pesantren-a" },
          isImpersonating: false,
        })
      ).toEqual({
        slugToResolve: "pesantren-a",
        overrideTenantId: null,
        useAuthTenant: false,
        shouldResolve: true,
      });
    });

    it("skips resolving default slug on apex fallback when logged out", () => {
      expect(
        resolveEffectiveTenantTarget({
          urlSlug: "default",
          isApexFallback: true,
          shouldResolveUrl: true,
          user: null,
          isImpersonating: false,
        })
      ).toEqual({
        slugToResolve: null,
        overrideTenantId: null,
        useAuthTenant: false,
        shouldResolve: false,
      });
    });

    it("overrides tenant id and slug for logged-in user on apex domain", () => {
      expect(
        resolveEffectiveTenantTarget({
          urlSlug: "default",
          isApexFallback: true,
          shouldResolveUrl: true,
          user: { id_tenant: 7, tenant_slug: "al-hikmah" },
          isImpersonating: false,
        })
      ).toEqual({
        slugToResolve: "al-hikmah",
        overrideTenantId: 7,
        useAuthTenant: true,
        shouldResolve: true,
      });
    });

    it("still overrides tenant id on apex without resolving default when user has no tenant_slug", () => {
      expect(
        resolveEffectiveTenantTarget({
          urlSlug: "default",
          isApexFallback: true,
          shouldResolveUrl: true,
          user: { id_tenant: 7, tenant_slug: null },
          isImpersonating: false,
        })
      ).toEqual({
        slugToResolve: null,
        overrideTenantId: 7,
        useAuthTenant: true,
        shouldResolve: false,
      });
    });

    it("always overrides with impersonated user tenant even without URL resolution", () => {
      expect(
        resolveEffectiveTenantTarget({
          urlSlug: "other-tenant",
          isApexFallback: false,
          shouldResolveUrl: true,
          user: { id_tenant: 9, tenant_slug: null },
          isImpersonating: true,
        })
      ).toEqual({
        slugToResolve: null,
        overrideTenantId: 9,
        useAuthTenant: true,
        shouldResolve: false,
      });
    });
  });

  describe("navigation RBAC and termCode coverage", () => {
    it("hides Terminologi link from KOORDINATOR_TAHFIZ and shows it to ADMIN", () => {
      const koorPaths = getSettingsNavigationItems(Role.KOORDINATOR_TAHFIZ).map(
        (item) => item.path
      );
      expect(koorPaths).not.toContain("/kepala-muhafidz/settings/terminology");

      const adminPaths = getSettingsNavigationItems(Role.ADMIN).map(
        (item) => item.path
      );
      expect(adminPaths).toContain("/kepala-muhafidz/settings/terminology");

      const adminSidebarPaths = getNavigationGroups(Role.ADMIN).flatMap((g) =>
        g.items.map((item) => item.path)
      );
      expect(adminSidebarPaths).not.toContain("/kepala-muhafidz/settings/terminology");
    });

    it("attaches termCode to Santri and Sekolah navigation items", () => {
      const kepalaItems = getAllNavigableItems(Role.ADMIN);
      expect(kepalaItems.find((i) => i.path === "/kepala-muhafidz/absensi")?.termCode).toBe("SANTRI");
      expect(kepalaItems.find((i) => i.path === "/kepala-muhafidz/rapor")?.termCode).toBe("SANTRI");
      expect(kepalaItems.find((i) => i.path === "/kepala-muhafidz/izin")?.termCode).toBe("SANTRI");
      expect(kepalaItems.find((i) => i.path === "/kepala-muhafidz/profil-sekolah")?.termCode).toBe("SEKOLAH");

      const muhafizItems = getAllNavigableItems(Role.MUHAFIZ);
      expect(muhafizItems.find((i) => i.path === "/muhafidz/izin")?.termCode).toBe("SANTRI");
      expect(muhafizItems.find((i) => i.path === "/muhafidz/rapor")?.termCode).toBe("SANTRI");
    });
  });

  describe("tenantApi.updateTerminologyBatch", () => {
    it("sends atomic batch payload to PUT /tenant/:id/terminology", async () => {
      vi.mocked(axiosClient.put).mockResolvedValueOnce({
        data: { success: true, data: [] },
      } as Awaited<ReturnType<typeof axiosClient.put>>);

      const items = [
        { kode_entity: "SANTRI", label_custom: "Murid" },
        { kode_entity: "HALAQAH", label_custom: null },
      ];
      await tenantApi.updateTerminologyBatch(5, items);

      expect(axiosClient.put).toHaveBeenCalledWith("/tenant/5/terminology", { items });
    });
  });

  describe("resolveTerminologyPreview", () => {
    it("falls back to default labels when custom values are blank", () => {
      const result = resolveTerminologyPreview({
        SANTRI: "",
        HALAQAH: "   ",
      });
      expect(result.santri).toBe("Santri");
      expect(result.halaqah).toBe("Halaqah");
      expect(result.muhafiz).toBe("Muhafiz");
      expect(result.sekolah).toBe("Sekolah");
      expect(result.sentence).toBe(
        "Muhafiz Ahmad Fauzi membimbing 18 Santri di Halaqah Abu Bakar As-Siddiq — Sekolah Darul Quran."
      );
    });

    it("interpolates trimmed custom terminology in real time", () => {
      const result = resolveTerminologyPreview({
        SANTRI: "  Tholib ",
        HALAQAH: "Kelas",
        MUHAFIZ: "Ustadz",
        SEKOLAH: "Pesantren",
      });
      expect(result.santri).toBe("Tholib");
      expect(result.halaqah).toBe("Kelas");
      expect(result.muhafiz).toBe("Ustadz");
      expect(result.sekolah).toBe("Pesantren");
      expect(result.sentence).toBe(
        "Ustadz Ahmad Fauzi membimbing 18 Tholib di Kelas Abu Bakar As-Siddiq — Pesantren Darul Quran."
      );
    });
  });
});
