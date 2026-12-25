import { useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useKepalaDashboardQuery } from "../api";
import type { ViewType } from "../types";

const EMPTY_JUZ_DISTRIBUTION = {
  distribution: [],
  belum_setoran: 0,
  total_santri: 0,
};

const EMPTY_TODAY_ATTENDANCE = {
  hadir: 0,
  total: 0,
  percentage: 0,
};

export const useDashboardData = () => {
  const { user } = useAuth();
  const [chartView, setChartView] = useState<ViewType>("pekan");
  const [absensiView, setAbsensiView] = useState<ViewType>("pekan");
  const [alfaView, setAlfaView] = useState<ViewType>("pekan");

  const hasSchoolAffiliation =
    typeof user?.id_sekolah === "number" && user.id_sekolah > 0;

  const {
    data: summary,
    isLoading,
    isError,
    error,
    refetch,
  } = useKepalaDashboardQuery(user?.id_sekolah);

  const absensiPeriod = summary?.attendance?.[absensiView];
  const alfaPeriod = summary?.attendance?.[alfaView];

  return {
    loading: hasSchoolAffiliation ? isLoading : false,
    isError,
    error: error instanceof Error ? error : null,
    refetch,
    hasSchoolAffiliation,
    chartView,
    setChartView,
    absensiView,
    setAbsensiView,
    alfaView,
    setAlfaView,
    weeklyData: summary?.weeklyData || [],
    monthlyData: summary?.monthlyData || [],
    absensiStats: absensiPeriod?.stats || [],
    totalAbsensi: absensiPeriod?.total || 0,
    alfaStudents: alfaPeriod?.alfaStudents || [],
    todayAttendance: summary?.todayAttendance || EMPTY_TODAY_ATTENDANCE,
    todaySetoranCount: summary?.todaySetoranCount || 0,
    recentSetoran: summary?.recentSetoran || [],
    distribusiKategori: summary?.distribusiKategori || {},
    distribusiHalaqah: summary?.distribusiHalaqah || {},
    juzDistribution: summary?.juzDistribution || EMPTY_JUZ_DISTRIBUTION,
  };
};
