import { describe, it, expect, vi, beforeEach } from "vitest";
import axiosClient from "@/lib/axiosClient";
import { sekolahService } from "@/features/sekolah/api/services/sekolahService";
import {
  formatUptime,
  calculateHeapPercent,
  getHealthStatusMeta,
  prepareTenantGrowthChartData,
  getAuditActionMeta,
} from "../utils/superadmin.utils";

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: vi.fn(),
  },
}));

describe("Superadmin Dashboard Utils & Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("formatUptime", () => {
    it("handles zero, negative, and non-finite inputs", () => {
      expect(formatUptime(0)).toBe("0 detik");
      expect(formatUptime(-10)).toBe("0 detik");
      expect(formatUptime(Number.NaN)).toBe("0 detik");
    });

    it("formats days, hours, minutes, and seconds", () => {
      expect(formatUptime(90061)).toBe("1 hari, 1 jam, 1 menit, 1 detik");
      expect(formatUptime(125.9)).toBe("2 menit, 5 detik");
    });
  });

  describe("calculateHeapPercent", () => {
    it("guards heapTotal <= 0 and clamps to 0..100", () => {
      expect(calculateHeapPercent(50, 0)).toBe(0);
      expect(calculateHeapPercent(50, -10)).toBe(0);
      expect(calculateHeapPercent(150, 100)).toBe(100);
      expect(calculateHeapPercent(45, 100)).toBe(45);
    });
  });

  describe("getHealthStatusMeta", () => {
    it("maps HEALTHY, DEGRADED, and unknown/DOWN statuses", () => {
      expect(getHealthStatusMeta("HEALTHY").dotClass).toContain("emerald");
      expect(getHealthStatusMeta("DEGRADED").dotClass).toContain("amber");
      expect(getHealthStatusMeta("DOWN").dotClass).toContain("red");
      expect(getHealthStatusMeta("DOWN").animate).toBe(false);
    });
  });

  describe("prepareTenantGrowthChartData", () => {
    it("returns empty array without fabricating fake data", () => {
      expect(prepareTenantGrowthChartData([])).toEqual([]);
      expect(prepareTenantGrowthChartData(undefined)).toEqual([]);
    });

    it("pads a single-month point with the real previous calendar month", () => {
      expect(
        prepareTenantGrowthChartData([
          { month: "2026-01", label: "Jan 26", newTenants: 3, total: 3 },
        ])
      ).toEqual([
        { bulan: "Des 25", total: 0, newTenants: 0 },
        { bulan: "Jan 26", total: 3, newTenants: 3 },
      ]);
    });

    it("sorts multi-month series ascending by month", () => {
      expect(
        prepareTenantGrowthChartData([
          { month: "2026-03", label: "Mar 26", newTenants: 2, total: 5 },
          { month: "2026-02", label: "Feb 26", newTenants: 3, total: 3 },
        ])
      ).toEqual([
        { bulan: "Feb 26", total: 3, newTenants: 3 },
        { bulan: "Mar 26", total: 5, newTenants: 2 },
      ]);
    });
  });

  describe("getAuditActionMeta", () => {
    it("distinguishes destructive tenant actions from creation", () => {
      expect(getAuditActionMeta("TENANT_CREATE").label).toBe("Tenant Baru");
      expect(getAuditActionMeta("TENANT_DELETE").label).toBe("Hapus Tenant");
      expect(getAuditActionMeta("TENANT_DELETE").badgeVariant).toBe("destructive");
      expect(getAuditActionMeta("TENANT_SUSPEND").label).toBe("Suspensi Tenant");
      expect(getAuditActionMeta("TENANT_UPDATE").label).toBe("Ubah Tenant");
    });

    it("distinguishes LOGIN_FAILED from LOGIN and handles empty action", () => {
      expect(getAuditActionMeta("LOGIN_FAILED").label).toBe("Gagal Login");
      expect(getAuditActionMeta("LOGIN_FAILED").badgeVariant).toBe("destructive");
      expect(getAuditActionMeta("LOGIN").label).toBe("Login");
      expect(getAuditActionMeta("LOGOUT").label).toBe("Logout");
      expect(getAuditActionMeta("").label).toBe("Aktivitas");
    });
  });

  describe("sekolahService dashboard endpoints", () => {
    it("passes jenis_lembaga filter to /sekolah/all", async () => {
      vi.mocked(axiosClient.get).mockResolvedValue({
        data: { success: true, message: "ok", data: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } },
      } as any);

      await sekolahService.getAll({ page: 1, limit: 10, search: "Al", jenis_lembaga: "PESANTREN" });
      expect(axiosClient.get).toHaveBeenCalledWith("/sekolah/all", {
        params: { page: 1, limit: 10, search: "Al", jenis_lembaga: "PESANTREN" },
      });
    });

    it("calls /sekolah/superadmin/summary and /sekolah/superadmin/health", async () => {
      vi.mocked(axiosClient.get).mockResolvedValue({
        data: { success: true, message: "ok", data: {} },
      } as any);

      await sekolahService.getSuperadminSummary();
      expect(axiosClient.get).toHaveBeenCalledWith("/sekolah/superadmin/summary");

      await sekolahService.getSystemHealth();
      expect(axiosClient.get).toHaveBeenCalledWith("/sekolah/superadmin/health");
    });
  });
});
