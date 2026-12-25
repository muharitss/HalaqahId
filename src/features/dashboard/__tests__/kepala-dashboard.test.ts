import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockGet } = vi.hoisted(() => ({
  mockGet: vi.fn(),
}));

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: mockGet,
  },
}));

import { dashboardService } from "../api/services/dashboardService";
import { sekolahService } from "@/features/sekolah/api/services/sekolahService";
import { laporanService } from "@/features/setoran/api/laporanService";
import type { SetoranData } from "../types";

describe("Kepala Dashboard Frontend Fixes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("dashboardService chart helpers (WIB & bounds)", () => {
    it("maps WIB pureDate 2026-12-24T17:00:00.000Z to Friday 2026-12-25 and ignores future/invalid dates", () => {
      const ref = new Date("2026-12-25T10:00:00.000Z"); // Friday 17:00 WIB
      const rows: SetoranData[] = [
        {
          id_setoran: 1,
          id_santri: 10,
          tanggal_setoran: "2026-12-24T17:00:00.000Z", // Fri 2026-12-25 WIB
          santri: { nama_santri: "Ahmad" },
        },
        {
          id_setoran: 2,
          id_santri: 11,
          tanggal_setoran: "2026-12-27T05:00:00.000Z", // Future Sun 2026-12-27 WIB
          santri: { nama_santri: "Budi" },
        },
        {
          id_setoran: 3,
          id_santri: 12,
          tanggal_setoran: "invalid-date",
          santri: { nama_santri: "Citra" },
        },
        {
          id_setoran: 4,
          id_santri: 13,
          tanggal_setoran: "2026-12-24T17:00:00.000Z",
          santri: { nama_santri: "Deleted", deleted_at: "2026-12-20T00:00:00.000Z" },
        },
      ];

      const weekly = dashboardService.getWeeklyChartData(rows, ref);
      expect(weekly.find((d) => d.day === "Jum")?.setoran).toBe(1);
      expect(weekly.find((d) => d.day === "Min")?.setoran).toBe(1);
      expect(weekly.every((d) => Number.isFinite(d.setoran))).toBe(true);

      const monthly = dashboardService.getMonthlyChartData(rows, ref);
      expect(monthly).toHaveLength(25);
      expect(monthly.find((d) => d.date === "Tgl 25")?.setoran).toBe(1);
      expect(monthly.reduce((acc, item) => acc + item.setoran, 0)).toBe(1);
    });

    it("handles cross-month week boundaries correctly", () => {
      const ref = new Date("2026-07-01T03:00:00.000Z"); // Wed 2026-07-01 10:00 WIB
      const rows: SetoranData[] = [
        {
          id_setoran: 1,
          id_santri: 10,
          tanggal_setoran: "2026-06-28T17:00:00.000Z", // Mon 2026-06-29 WIB
          santri: { nama_santri: "Ahmad" },
        },
        {
          id_setoran: 2,
          id_santri: 10,
          tanggal_setoran: "2026-06-30T17:00:00.000Z", // Wed 2026-07-01 WIB
          santri: { nama_santri: "Ahmad" },
        },
      ];

      const weekly = dashboardService.getWeeklyChartData(rows, ref);
      expect(weekly.find((d) => d.day === "Sen")?.setoran).toBe(1);
      expect(weekly.find((d) => d.day === "Rab")?.setoran).toBe(1);

      const monthly = dashboardService.getMonthlyChartData(rows, ref);
      expect(monthly).toEqual([{ date: "Tgl 1", setoran: 1 }]);
    });
  });

  describe("sekolahService.getKepalaDashboardSummary", () => {
    it("calls /sekolah/dashboard/summary and returns payload", async () => {
      mockGet.mockResolvedValueOnce({
        data: {
          success: true,
          message: "OK",
          data: { todaySetoranCount: 5 },
        },
      });

      const res = await sekolahService.getKepalaDashboardSummary();
      expect(mockGet).toHaveBeenCalledWith("/sekolah/dashboard/summary");
      expect(res.data?.todaySetoranCount).toBe(5);
    });

    it("propagates errors instead of swallowing them", async () => {
      mockGet.mockRejectedValueOnce(new Error("Network error"));
      await expect(sekolahService.getKepalaDashboardSummary()).rejects.toThrow("Network error");
    });
  });

  describe("laporanService.getSummaryStats", () => {
    it("reads both legacy string kategori and object kategori", () => {
      const grouped: any = {
        "Halaqah A": {
          name: "Halaqah A",
          santriGroup: {
            1: {
              nama: "Ahmad",
              setoran: [
                { id_setoran: 1, taqwim: 0, kategori: "ZIYADAH" },
                { id_setoran: 2, taqwim: 2, kategori: { nama_kategori: "Murajaah" } },
              ],
            },
          },
        },
      };

      const stats = laporanService.getSummaryStats(grouped, "all", "Semua Periode");
      expect(stats.totalSetoran).toBe(2);
      expect(stats.distribusiKategori).toEqual({ ZIYADAH: 1, MURAJAAH: 1 });
    });
  });
});
