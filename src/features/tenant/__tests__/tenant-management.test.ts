import { describe, it, expect, vi, beforeEach } from "vitest";
import axiosClient from "@/lib/axiosClient";
import {
  getNavigationGroups,
  getSettingsNavigationItems,
} from "@/config/navigation";
import { Role } from "@/types/domain/enums";
import { tenantAdminApi } from "../api/tenant-admin.api";
import { validateTenantSlugClient } from "../components/TenantForm";

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("Tenant Management Frontend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("validateTenantSlugClient", () => {
    it("accepts valid tenant slugs", () => {
      expect(validateTenantSlugClient("al-hikmah")).toBeNull();
      expect(validateTenantSlugClient("pesantren123")).toBeNull();
      expect(validateTenantSlugClient("abc")).toBeNull();
    });

    it("rejects reserved, all-numeric, edge-hyphen, and out-of-range slugs", () => {
      expect(validateTenantSlugClient("admin")).toMatch(/dicadangkan/i);
      expect(validateTenantSlugClient("platform")).toMatch(/dicadangkan/i);
      expect(validateTenantSlugClient("default")).toMatch(/dicadangkan/i);
      expect(validateTenantSlugClient("12345")).toMatch(/angka/i);
      expect(validateTenantSlugClient("-abc")).not.toBeNull();
      expect(validateTenantSlugClient("abc-")).not.toBeNull();
      expect(validateTenantSlugClient("ab")).not.toBeNull();
      expect(validateTenantSlugClient("a".repeat(64))).not.toBeNull();
    });
  });

  describe("navigation gating", () => {
    it("hides Kelola Tenant for tenant-scoped SUPERADMIN", () => {
      const groups = getNavigationGroups(Role.SUPERADMIN, { isPlatformSuperadmin: false });
      const paths = groups.flatMap((g) => g.items.map((item) => item.path));
      expect(paths).not.toContain("/superadmin/tenants");
    });

    it("shows Kelola Tenant for platform SUPERADMIN", () => {
      const groups = getNavigationGroups(Role.SUPERADMIN, { isPlatformSuperadmin: true });
      const paths = groups.flatMap((g) => g.items.map((item) => item.path));
      expect(paths).toContain("/superadmin/tenants");
    });

    it("shows Branding & Tema only for SUPERADMIN and ADMIN roles inside settings hub", () => {
      const superSettingsPaths = getSettingsNavigationItems(Role.SUPERADMIN, {
        isPlatformSuperadmin: false,
      }).map((item) => item.path);
      expect(superSettingsPaths).toContain("/superadmin/settings/brand");

      const adminSettingsPaths = getSettingsNavigationItems(Role.ADMIN).map(
        (item) => item.path
      );
      expect(adminSettingsPaths).toContain("/kepala-muhafidz/settings/brand");

      const adminSidebarPaths = getNavigationGroups(Role.ADMIN).flatMap((g) =>
        g.items.map((item) => item.path)
      );
      expect(adminSidebarPaths).not.toContain("/kepala-muhafidz/settings/brand");

      const koorPaths = getSettingsNavigationItems(Role.KOORDINATOR_TAHFIZ).map(
        (item) => item.path
      );
      expect(koorPaths).not.toContain("/kepala-muhafidz/settings/brand");

      const muhafizPaths = getSettingsNavigationItems(Role.MUHAFIZ).map(
        (item) => item.path
      );
      expect(muhafizPaths).not.toContain("/kepala-muhafidz/settings/brand");
    });
  });

  describe("tenantAdminApi", () => {
    it("calls expected endpoints and unwraps listTenants payload", async () => {
      vi.mocked(axiosClient.get).mockResolvedValueOnce({
        data: {
          success: true,
          data: [{ id_tenant: 2, nama_tenant: "Al-Hikmah", slug: "al-hikmah", status: "ACTIVE" }],
          pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
      } as any);

      const listRes = await tenantAdminApi.listTenants({ page: 1, limit: 10 });
      expect(axiosClient.get).toHaveBeenCalledWith("/tenants", { params: { page: 1, limit: 10 } });
      expect(listRes.tenants).toHaveLength(1);
      expect(listRes.meta.total).toBe(1);
    });

    it("calls CRUD endpoints with expected payloads", async () => {
      vi.mocked(axiosClient.get).mockResolvedValueOnce({ data: { data: { id_tenant: 2 } } } as any);
      vi.mocked(axiosClient.post).mockResolvedValueOnce({ data: { data: { id_tenant: 3 } } } as any);
      vi.mocked(axiosClient.put)
        .mockResolvedValueOnce({ data: { data: { id_tenant: 3, nama_tenant: "Baru" } } } as any)
        .mockResolvedValueOnce({ data: { data: { id_tenant: 3, status: "SUSPENDED" } } } as any);
      vi.mocked(axiosClient.delete).mockResolvedValueOnce({ data: { success: true } } as any);

      expect((await tenantAdminApi.getTenantById(2)).id_tenant).toBe(2);
      expect(axiosClient.get).toHaveBeenCalledWith("/tenants/2");

      expect((await tenantAdminApi.createTenant({ nama_tenant: "Baru", slug: "baru" })).id_tenant).toBe(3);
      expect(axiosClient.post).toHaveBeenCalledWith("/tenants", { nama_tenant: "Baru", slug: "baru" });

      expect((await tenantAdminApi.updateTenant(3, { nama_tenant: "Baru" })).nama_tenant).toBe("Baru");
      expect(axiosClient.put).toHaveBeenCalledWith("/tenants/3", { nama_tenant: "Baru" });

      expect((await tenantAdminApi.updateTenantStatus(3, "SUSPENDED")).status).toBe("SUSPENDED");
      expect(axiosClient.put).toHaveBeenCalledWith("/tenants/3/status", { status: "SUSPENDED" });

      await tenantAdminApi.deleteTenant(3);
      expect(axiosClient.delete).toHaveBeenCalledWith("/tenants/3");
    });

    it("calls getBrand and updateBrand endpoints with expected payloads", async () => {
      vi.mocked(axiosClient.get).mockResolvedValueOnce({
        data: { data: { id_tenant: 2, nama_aplikasi: "Al-Hikmah", warna_primer: "#60a50e" } },
      } as never);
      vi.mocked(axiosClient.put).mockResolvedValueOnce({
        data: { data: { id_tenant: 2, nama_aplikasi: "Al-Hikmah Baru", warna_primer: "#00ff00" } },
      } as never);

      const brand = await tenantAdminApi.getBrand(2);
      expect(axiosClient.get).toHaveBeenCalledWith("/tenant/2/brand");
      expect(brand.nama_aplikasi).toBe("Al-Hikmah");

      const updated = await tenantAdminApi.updateBrand(2, {
        nama_aplikasi: "Al-Hikmah Baru",
        warna_primer: "#00ff00",
      });
      expect(axiosClient.put).toHaveBeenCalledWith("/tenant/2/brand", {
        nama_aplikasi: "Al-Hikmah Baru",
        warna_primer: "#00ff00",
      });
      expect(updated.warna_primer).toBe("#00ff00");
    });
  });
});
