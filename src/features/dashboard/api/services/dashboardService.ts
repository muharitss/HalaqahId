import { sanitizeDashboardData } from "@/features/setoran/utils/dataTransformer";
import {
  getDashboardDateWindows,
  getWeekdayIndexFromYmd,
  toWibDateKey,
} from "../../utils/muhafizDashboardUtils";
import type { PekanData, BulanData, SetoranData } from "../../types";

const WEEK_DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

export const dashboardService = {
  // Helper Chart Methods (WIB-aware & range-bounded)
  getWeeklyChartData: (
    setoranData: SetoranData[],
    referenceDate: Date = new Date()
  ): PekanData[] => {
    const { weekStartKey, weekEndKey } = getDashboardDateWindows(referenceDate);
    const counts: Record<string, number> = {};
    WEEK_DAYS.forEach((d) => {
      counts[d] = 0;
    });

    const cleanSetoran = sanitizeDashboardData<SetoranData>(setoranData);

    cleanSetoran.forEach((s) => {
      const dateKey = toWibDateKey(s.tanggal_setoran);
      if (dateKey && dateKey >= weekStartKey && dateKey <= weekEndKey) {
        const idx = getWeekdayIndexFromYmd(dateKey);
        counts[WEEK_DAYS[idx]]++;
      }
    });

    return WEEK_DAYS.map((day) => ({ day, setoran: counts[day] }));
  },

  getMonthlyChartData: (
    setoranData: SetoranData[],
    referenceDate: Date = new Date()
  ): BulanData[] => {
    const { monthStartKey, todayKey, currentDayOfMonth } =
      getDashboardDateWindows(referenceDate);
    const dayCounts: Record<number, number> = {};
    for (let i = 1; i <= currentDayOfMonth; i++) {
      dayCounts[i] = 0;
    }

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
};
