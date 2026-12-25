import { absensiService } from "@/features/absensi";
import { setoranService } from "@/features/setoran/api/services/setoranService";
import { sanitizeDashboardData } from "@/features/setoran/utils/dataTransformer";
import { santriService } from "@/features/santri";
import { startOfWeek, startOfMonth, endOfMonth, format } from "date-fns";
import { akunService, halaqahService } from "@/features/shared";
import {
  getDashboardDateWindows,
  getWeekdayIndexFromYmd,
  toWibDateKey,
} from "../../utils/muhafizDashboardUtils";

import type {
  AbsensiStat,
  PekanData,
  BulanData,
  CategoryStat,
  DashboardStats,
  Muhafiz,
  SetoranData,
  AlfaStudent,
} from "../../types";

export const dashboardService = {
  // Get all muhafiz for table
  getMuhafizList: async (): Promise<Muhafiz[]> => {
    try {
      const res = await akunService.getAllMuhafiz();
      // Gunakan 'as unknown as Muhafiz[]' jika strukturnya benar-benar beda jauh
      // tapi secara logika ini akan memaksa data dari akunService menjadi tipe Muhafiz dashboard
      return (res || []) as unknown as Muhafiz[];
    } catch (error) {
      console.error("Gagal mengambil data muhafiz:", error);
      return [];
    }
  },

  // Get all setoran data with optional date range filter
  getAllSetoran: async (startDate?: string, endDate?: string): Promise<SetoranData[]> => {
    try {
      const now = new Date();
      const defaultStart = format(startOfMonth(now), "yyyy-MM-dd");
      const defaultEnd = format(endOfMonth(now), "yyyy-MM-dd");
      const res = await setoranService.getAllSetoran(undefined, 100, {
        startDate: startDate || defaultStart,
        endDate: endDate || defaultEnd,
      });
      // Tambahkan 'as unknown' sebelum 'as SetoranData[]'
      return (res.data || []) as unknown as SetoranData[];
    } catch (error) {
      console.error("Gagal mengambil data setoran:", error);
      return [];
    }
  },

  // Get aggregated attendance data
  getAttendanceStats: async (
    view: "pekan" | "bulan",
  ): Promise<{
    stats: AbsensiStat[];
    total: number;
    alfaStudents: AlfaStudent[];
  }> => {
    try {
      const now = new Date();
      const start =
        view === "pekan"
          ? startOfWeek(now, { weekStartsOn: 1 })
          : startOfMonth(now);

      const startDateStr = format(start, "yyyy-MM-dd");
      const endDateStr = format(now, "yyyy-MM-dd");

      const response = await absensiService.getAllRekapSantri(
        undefined,
        undefined,
        startDateStr,
        endDateStr,
      );

      const rawData = (response.data || []) as any[];

      const counts = { HADIR: 0, IZIN: 0, SAKIT: 0, ALFA: 0, TERLAMBAT: 0 };
      const studentAlfaMap: Record<
        number,
        { nama_santri: string; name_halaqah: string; dates: string[] }
      > = {};

      rawData.forEach((day: any) => {
        const dateStr = day.tanggal;
        if (Array.isArray(day.data)) {
          day.data.forEach((item: any) => {
            const status = item.status as keyof typeof counts;
            if (status in counts) {
              counts[status]++;
            }
            if (status === "ALFA") {
              const idSantri = item.id_santri;
              if (idSantri) {
                if (!studentAlfaMap[idSantri]) {
                  studentAlfaMap[idSantri] = {
                    nama_santri: item.nama_santri || "Santri",
                    name_halaqah: item.name_halaqah || "Tanpa Halaqah",
                    dates: [],
                  };
                }
                studentAlfaMap[idSantri].dates.push(dateStr);
              }
            }
          });
        }
      });

      const stats: AbsensiStat[] = [
        { status: "HADIR", count: counts.HADIR, fill: "#22c55e" },
        { status: "IZIN", count: counts.IZIN, fill: "#3b82f6" },
        { status: "SAKIT", count: counts.SAKIT, fill: "#eab308" },
        { status: "TERLAMBAT", count: counts.TERLAMBAT, fill: "#f97316" },
        { status: "ALFA", count: counts.ALFA, fill: "#ef4444" },
      ];

      const total = Object.values(counts).reduce((sum, val) => sum + val, 0);

      const alfaStudents: AlfaStudent[] = Object.entries(studentAlfaMap)
        .map(([idStr, val]) => ({
          id_santri: Number(idStr),
          nama_santri: val.nama_santri,
          name_halaqah: val.name_halaqah,
          alfaCount: val.dates.length,
          dates: val.dates.sort(),
        }))
        .sort((a, b) => b.alfaCount - a.alfaCount);

      return { stats, total, alfaStudents };
    } catch (error) {
      console.error("Gagal agregasi absensi:", error);
      return { stats: [], total: 0, alfaStudents: [] };
    }
  },

  // Helper Chart Methods (WIB-aware & range-bounded)
  getWeeklyChartData: (
    setoranData: SetoranData[],
    referenceDate: Date = new Date()
  ): PekanData[] => {
    const { weekStartKey, weekEndKey } = getDashboardDateWindows(referenceDate);
    const days = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
    const counts: Record<string, number> = {};
    days.forEach((d) => (counts[d] = 0));

    const cleanSetoran = sanitizeDashboardData<SetoranData>(setoranData);

    cleanSetoran.forEach((s) => {
      const dateKey = toWibDateKey(s.tanggal_setoran);
      if (dateKey && dateKey >= weekStartKey && dateKey <= weekEndKey) {
        const idx = getWeekdayIndexFromYmd(dateKey);
        counts[days[idx]]++;
      }
    });

    return days.map((day) => ({ day, setoran: counts[day] }));
  },

  getMonthlyChartData: (
    setoranData: SetoranData[],
    referenceDate: Date = new Date()
  ): BulanData[] => {
    const { monthStartKey, todayKey, currentDayOfMonth } =
      getDashboardDateWindows(referenceDate);
    const dayCounts: Record<number, number> = {};
    for (let i = 1; i <= currentDayOfMonth; i++) dayCounts[i] = 0;

    const cleanSetoran = sanitizeDashboardData<SetoranData>(setoranData);

    cleanSetoran.forEach((s) => {
      const dateKey = toWibDateKey(s.tanggal_setoran);
      if (dateKey && dateKey >= monthStartKey && dateKey <= todayKey) {
        const dNum = Number(dateKey.slice(8, 10));
        if (dNum in dayCounts) {
          dayCounts[dNum]++;
        }
      }
    });

    return Object.keys(dayCounts).map((date) => {
      const dNum = parseInt(date, 10);
      return {
        date: `Tgl ${dNum}`,
        setoran: dayCounts[dNum],
      };
    });
  },

  getCategoryDistribution: (setoranData: SetoranData[]): CategoryStat[] => {
    const cleanSetoran = sanitizeDashboardData<SetoranData>(setoranData);

    const getCount = (cat: string) =>
      cleanSetoran.filter((s) => s.kategori === cat).length;

    return [
      { category: "hafalan", count: getCount("HAFALAN") },
      { category: "murajaah", count: getCount("MURAJAAH") },
      { category: "ziyadah", count: getCount("ZIYADAH") },
      { category: "intens", count: getCount("INTENS") },
      { category: "bacaan", count: getCount("BACAAN") },
    ];
  },

  getDashboardStats: async (): Promise<DashboardStats> => {
    try {
      const [santriRes, muhafizRes, halaqahRes, setoranRes] = await Promise.all(
        [
          santriService.getAll(),
          akunService.getAllMuhafiz(),
          halaqahService.getAllHalaqah(),
          setoranService.getAllSetoran(),
        ],
      );

      return {
        totalSantri: Array.isArray(santriRes) ? santriRes.length : 0,
        totalMuhafiz: Array.isArray(muhafizRes) ? muhafizRes.length : 0,
        totalHalaqah: Array.isArray(halaqahRes) ? halaqahRes.length : 0,
        totalSetoran: setoranRes.data?.length || 0,
      };
    } catch (error) {
      console.error("Gagal mengambil stats dashboard:", error);
      return {
        totalSantri: 0,
        totalMuhafiz: 0,
        totalHalaqah: 0,
        totalSetoran: 0,
      };
    }
  },
};
