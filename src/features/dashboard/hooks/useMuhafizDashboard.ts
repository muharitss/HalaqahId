import { useState, useMemo, useCallback } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  dashboardService,
  useMuhafizDashboardProgresQuery,
  useMuhafizDashboardTodayAbsensiQuery,
  useMuhafizDashboardMonthlyAbsensiQuery,
  useMuhafizDashboardSetoranQuery,
} from "@/features/dashboard/api";
import {
  computeAbsensiStats,
  computeTodayAttendanceStats,
  computeWeeklySetoranCount,
  getDashboardDateWindows,
  resolveMuhafizHalaqahIds,
  resolveMuhafizHalaqahLabel,
} from "../utils/muhafizDashboardUtils";
import type { SetoranData } from "../types";

export type ViewType = "pekan" | "bulan";

export const useMuhafizDashboard = () => {
  const { user } = useAuth();
  const [chartView, setChartView] = useState<ViewType>("pekan");
  const [absensiView, setAbsensiView] = useState<ViewType>("pekan");

  const dateWindows = useMemo(() => getDashboardDateWindows(), []);

  // 1. Fetch Progress List (Auto-filtered by backend; also supplies active santri count)
  const progresQuery = useMuhafizDashboardProgresQuery(
    user?.id_user,
    user?.id_sekolah
  );
  const progresData = useMemo(() => progresQuery.data ?? [], [progresQuery.data]);

  // Resolve all active halaqah IDs and label for single or multi-halaqah muhafiz
  const halaqahIds = useMemo(
    () => resolveMuhafizHalaqahIds(user, progresData),
    [user, progresData]
  );

  const halaqahName = useMemo(
    () => resolveMuhafizHalaqahLabel(user, progresData),
    [user, progresData]
  );

  // 2. Fetch Today's Attendance for all assigned halaqahs
  const todayAbsensiQuery = useMuhafizDashboardTodayAbsensiQuery(
    halaqahIds,
    dateWindows.todayKey,
    user?.id_sekolah
  );
  const todayAbsensi = useMemo(
    () => todayAbsensiQuery.data ?? [],
    [todayAbsensiQuery.data]
  );

  const todayAttendanceStats = useMemo(
    () => computeTodayAttendanceStats(todayAbsensi, progresData.length),
    [todayAbsensi, progresData.length]
  );

  // 3. Fetch Monthly Attendance Rekap (includes previous month when current week crosses month boundary)
  const monthlyAbsensiQuery = useMuhafizDashboardMonthlyAbsensiQuery(
    halaqahIds,
    dateWindows.absensiMonths,
    user?.id_sekolah
  );
  const monthlyAbsensi = useMemo(
    () => monthlyAbsensiQuery.data ?? [],
    [monthlyAbsensiQuery.data]
  );

  const parsedAbsensiStats = useMemo(
    () => computeAbsensiStats(monthlyAbsensi, absensiView),
    [monthlyAbsensi, absensiView]
  );

  // 4. Fetch Setoran records for current month (and previous month overlap if week spans two months)
  const setoranQuery = useMuhafizDashboardSetoranQuery(
    user?.id_user,
    user?.id_sekolah,
    dateWindows.setoranQueryStart,
    dateWindows.setoranQueryEnd
  );
  const setoranHistory = useMemo(
    () => setoranQuery.data ?? [],
    [setoranQuery.data]
  );

  const setoranStats = useMemo(() => {
    const typedSetoran = setoranHistory as unknown as SetoranData[];
    const weeklyCount = computeWeeklySetoranCount(typedSetoran);
    const weeklyChartData = dashboardService.getWeeklyChartData(typedSetoran);
    const monthlyChartData = dashboardService.getMonthlyChartData(typedSetoran);

    return {
      weeklyCount,
      weeklyChartData,
      monthlyChartData,
    };
  }, [setoranHistory]);

  const targetAchievedCount = useMemo(
    () => progresData.filter((p) => p.progres?.status === "TERCAPAI").length,
    [progresData]
  );

  const isLoading =
    progresQuery.isLoading ||
    todayAbsensiQuery.isLoading ||
    monthlyAbsensiQuery.isLoading ||
    setoranQuery.isLoading;

  const hasError =
    progresQuery.isError ||
    todayAbsensiQuery.isError ||
    monthlyAbsensiQuery.isError ||
    setoranQuery.isError;

  const refetchAll = useCallback(() => {
    void progresQuery.refetch();
    void setoranQuery.refetch();
    if (halaqahIds.length > 0) {
      void todayAbsensiQuery.refetch();
      void monthlyAbsensiQuery.refetch();
    }
  }, [
    progresQuery,
    setoranQuery,
    todayAbsensiQuery,
    monthlyAbsensiQuery,
    halaqahIds.length,
  ]);

  return {
    isLoading,
    hasError,
    refetchAll,
    halaqahName,
    progresData,
    todayAttendanceStats,
    absensiStats: parsedAbsensiStats.stats,
    totalAbsensi: parsedAbsensiStats.total,
    recentSetorans: setoranHistory.slice(0, 5),
    weeklySetoranCount: setoranStats.weeklyCount,
    weeklyChartData: setoranStats.weeklyChartData,
    monthlyChartData: setoranStats.monthlyChartData,
    targetAchievedCount,
    chartView,
    setChartView,
    absensiView,
    setAbsensiView,
  };
};
