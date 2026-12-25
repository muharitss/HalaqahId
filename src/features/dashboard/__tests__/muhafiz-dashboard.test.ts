import { describe, it, expect } from "vitest";
import {
  toWibDateKey,
  getDashboardDateWindows,
  formatDashboardDateId,
  resolveMuhafizHalaqahIds,
  resolveMuhafizHalaqahLabel,
  computeTodayAttendanceStats,
  computeAbsensiStats,
  computeWeeklySetoranCount,
  formatSetoranSummary,
} from "../utils/muhafizDashboardUtils";
import { dashboardService } from "../api/services/dashboardService";
import type { SetoranData } from "../types";

const makeSetoran = (
  id_setoran: number,
  id_santri: number,
  tanggal_setoran: string
): SetoranData => ({
  id_setoran,
  id_santri,
  tanggal_setoran,
  santri: { nama_santri: `Santri ${id_santri}` },
});

describe("muhafizDashboardUtils", () => {
  describe("toWibDateKey & formatDashboardDateId", () => {
    it("maps UTC evening timestamp to the next WIB calendar day", () => {
      // 2026-09-30 17:00 UTC === 2026-10-01 00:00 WIB
      expect(toWibDateKey("2026-09-30T17:00:00.000Z")).toBe("2026-10-01");
      expect(formatDashboardDateId("2026-09-30T17:00:00.000Z")).toBe("01 Okt 2026");
    });

    it("preserves valid YYYY-MM-DD strings and returns null/'-' for invalid input", () => {
      expect(toWibDateKey("2026-07-08")).toBe("2026-07-08");
      expect(toWibDateKey("2026-02-31")).toBeNull();
      expect(toWibDateKey("invalid-date")).toBeNull();
      expect(formatDashboardDateId("invalid-date")).toBe("-");
    });
  });

  describe("getDashboardDateWindows", () => {
    it("returns only current month mid-month", () => {
      // 2026-07-15 12:00 WIB (Wednesday)
      const windows = getDashboardDateWindows(new Date("2026-07-15T05:00:00.000Z"));
      expect(windows.todayKey).toBe("2026-07-15");
      expect(windows.weekStartKey).toBe("2026-07-13");
      expect(windows.weekEndKey).toBe("2026-07-19");
      expect(windows.monthStartKey).toBe("2026-07-01");
      expect(windows.monthEndKey).toBe("2026-07-31");
      expect(windows.currentDayOfMonth).toBe(15);
      expect(windows.setoranQueryStart).toBe("2026-07-01");
      expect(windows.absensiMonths).toEqual([{ month: "07", year: "2026" }]);
    });

    it("includes previous month when current week crosses month boundary", () => {
      // 2026-10-01 00:30 WIB (Thursday) -> week starts Mon 2026-09-28
      const windows = getDashboardDateWindows(new Date("2026-09-30T17:30:00.000Z"));
      expect(windows.todayKey).toBe("2026-10-01");
      expect(windows.weekStartKey).toBe("2026-09-28");
      expect(windows.weekEndKey).toBe("2026-10-04");
      expect(windows.setoranQueryStart).toBe("2026-09-28");
      expect(windows.absensiMonths).toEqual([
        { month: "09", year: "2026" },
        { month: "10", year: "2026" },
      ]);
    });
  });

  describe("computeTodayAttendanceStats", () => {
    it("deduplicates multi-session attendance records per santri and caps percentage at 100", () => {
      const records = [
        { id_santri: 1, status: "HADIR" },
        { id_santri: 1, status: "HADIR" }, // session 2
        { id_santri: 2, status: "TERLAMBAT" },
        { id_santri: 3, status: "ALFA" },
      ];
      expect(computeTodayAttendanceStats(records, 3)).toEqual({
        present: 2,
        total: 3,
        percentage: 67,
      });
    });

    it("falls back to unique recorded santri count when activeSantriCount is 0", () => {
      const records = [
        { id_santri: 1, status: "HADIR" },
        { id_santri: 1, status: "TERLAMBAT" },
      ];
      expect(computeTodayAttendanceStats(records, 0)).toEqual({
        present: 1,
        total: 1,
        percentage: 100,
      });
    });
  });

  describe("computeAbsensiStats", () => {
    const refDate = new Date("2026-09-30T17:30:00.000Z"); // 2026-10-01 00:30 WIB (Thu)
    const days = [
      {
        tanggal: "2026-09-29", // Tue (in week, prior month)
        data: [
          { id_absensi: 1, status: "HADIR" },
          { id_absensi: 1, status: "HADIR" }, // duplicate
        ],
      },
      {
        tanggal: "2026-10-01", // Thu (today, in week & month)
        data: [{ id_absensi: 2, status: "ALFA" }],
      },
      {
        tanggal: "2026-09-20", // outside week & month
        data: [{ id_absensi: 3, status: "SAKIT" }],
      },
      {
        tanggal: "2026-10-02", // tomorrow (excluded in pekan, included in bulan)
        data: [{ id_absensi: 4, status: "IZIN" }],
      },
    ];

    it("includes prior-month week days and deduplicates in 'pekan' view", () => {
      const res = computeAbsensiStats(days, "pekan", refDate);
      expect(res.total).toBe(2);
      expect(res.stats.find((s) => s.status === "HADIR")?.count).toBe(1);
      expect(res.stats.find((s) => s.status === "ALFA")?.count).toBe(1);
      expect(res.stats.find((s) => s.status === "SAKIT")?.count).toBe(0);
    });

    it("excludes prior-month days in 'bulan' view", () => {
      const res = computeAbsensiStats(days, "bulan", refDate);
      expect(res.total).toBe(2);
      expect(res.stats.find((s) => s.status === "HADIR")?.count).toBe(0);
      expect(res.stats.find((s) => s.status === "ALFA")?.count).toBe(1);
      expect(res.stats.find((s) => s.status === "IZIN")?.count).toBe(1);
    });
  });

  describe("weekly & monthly setoran charts and KPI consistency", () => {
    it("aligns weekly KPI with weekly chart sum across WIB and month boundaries without NaN", () => {
      const refDate = new Date("2026-09-30T17:30:00.000Z"); // 2026-10-01 00:30 WIB (Thu)
      const data: SetoranData[] = [
        // Mon 2026-09-28 00:00 WIB (in week, prior month)
        makeSetoran(1, 1, "2026-09-27T17:00:00.000Z"),
        // Thu 2026-10-01 00:00 WIB (in week & month)
        makeSetoran(2, 1, "2026-09-30T17:00:00.000Z"),
        // Future date Thu 2026-10-02 (in week, excluded from monthly <= todayKey)
        makeSetoran(3, 1, "2026-10-02"),
        // Previous week Sun 2026-09-27 23:00 WIB (excluded from both)
        makeSetoran(4, 1, "2026-09-27T16:00:00.000Z"),
      ];

      const weeklyCount = computeWeeklySetoranCount(data, refDate);
      const weeklyChart = dashboardService.getWeeklyChartData(data, refDate);
      const weeklyChartTotal = weeklyChart.reduce((sum, d) => sum + d.setoran, 0);
      const monthlyChart = dashboardService.getMonthlyChartData(data, refDate);

      expect(weeklyCount).toBe(3);
      expect(weeklyChartTotal).toBe(3);
      expect(weeklyChart.find((d) => d.day === "Sen")?.setoran).toBe(1);
      expect(weeklyChart.find((d) => d.day === "Kam")?.setoran).toBe(1);
      expect(weeklyChart.find((d) => d.day === "Jum")?.setoran).toBe(1);

      expect(monthlyChart).toEqual([{ date: "Tgl 1", setoran: 1 }]);
      expect(Number.isNaN(monthlyChart[0].setoran)).toBe(false);
    });
  });

  describe("resolveMuhafizHalaqahIds & resolveMuhafizHalaqahLabel", () => {
    it("resolves unique IDs and joined labels for multi-halaqah muhafiz", () => {
      const user = {
        id_halaqah: 10,
        halaqah: { id_halaqah: 10, name_halaqah: "Halaqah A" },
        halaqahs: [
          { id_halaqah: 10, name_halaqah: "Halaqah A" },
          { id_halaqah: 20, name_halaqah: "Halaqah B" },
        ],
      };

      expect(resolveMuhafizHalaqahIds(user, [])).toEqual([10, 20]);
      expect(resolveMuhafizHalaqahLabel(user, [])).toBe("Halaqah A, Halaqah B");
    });

    it("falls back to progresData when user object lacks halaqah info", () => {
      expect(
        resolveMuhafizHalaqahIds(null, [
          { id_halaqah: 33, nama_halaqah: "Halaqah C" },
          { id_halaqah: 33, nama_halaqah: "Halaqah C" },
        ])
      ).toEqual([33]);
      expect(
        resolveMuhafizHalaqahLabel(null, [{ id_halaqah: 33, nama_halaqah: "Halaqah C" }])
      ).toBe("Halaqah C");
      expect(resolveMuhafizHalaqahLabel(null, [])).toBe("Halaqah Aktif");
    });
  });

  describe("formatSetoranSummary", () => {
    it("formats Quran, Hadits, Materi, and fallback summaries cleanly", () => {
      expect(formatSetoranSummary({ juz: 30, surat: "An-Naba", ayat: "1-10" })).toBe(
        "Juz 30 • An-Naba : 1-10"
      );
      expect(formatSetoranSummary({ nama_kitab: "Arbain Nawawi", nomor_hadits: "1" })).toBe(
        "Arbain Nawawi • Hadits #1"
      );
      expect(formatSetoranSummary({ judul_materi: "Tajwid Madd" })).toBe("Tajwid Madd");
      expect(formatSetoranSummary({})).toBe("Setoran Hafalan");
    });
  });
});
