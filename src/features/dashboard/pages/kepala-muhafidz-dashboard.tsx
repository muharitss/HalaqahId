import { useMemo } from "react";
import { ActivityChart } from "../components/ActivityChart";
import { AttendanceDonutChart } from "../components/AttendanceDonutChart";
import { JuzDistributionChart } from "../components/JuzDistributionChart";
import { KepalaMuhafidzKpiCards } from "../components/KepalaMuhafidzKpiCards";
import { AlfaStudentsTableCard } from "../components/AlfaStudentsTableCard";
import { RecentSetoranTimelineCard } from "../components/RecentSetoranTimelineCard";
import { HalaqahPerformanceMatrixCard } from "../components/HalaqahPerformanceMatrixCard";
import { LaporanChartSection } from "@/features/setoran/modules/laporan";
import { useDashboardData } from "../hooks/useDashboardData";
import { Trophy, BookOpen, AlertCircle, Building2, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Role } from "@/types/domain/enums";

export function KepalaMuhafidzDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const labelSantri = useTerminology("SANTRI");
  const labelHalaqah = useTerminology("HALAQAH");

  const {
    loading,
    isError,
    error,
    refetch,
    hasSchoolAffiliation,
    chartView,
    setChartView,
    absensiView,
    setAbsensiView,
    alfaView,
    setAlfaView,
    weeklyData,
    monthlyData,
    absensiStats,
    totalAbsensi,
    alfaStudents,
    todayAttendance,
    todaySetoranCount,
    recentSetoran,
    distribusiKategori,
    distribusiHalaqah,
    juzDistribution,
  } = useDashboardData();

  const { avgJuz, activeSetorCount } = useMemo(() => {
    const totalSantri = juzDistribution.total_santri || 0;
    const belum = juzDistribution.belum_setoran || 0;
    const totalJuzSum = (juzDistribution.distribution || []).reduce(
      (sum, item) => sum + item.juz * item.total_santri,
      0
    );
    const avg = totalSantri > 0 ? (totalJuzSum / totalSantri).toFixed(1) : "0.0";
    return {
      avgJuz: avg,
      activeSetorCount: Math.max(0, totalSantri - belum),
    };
  }, [juzDistribution]);

  if (!hasSchoolAffiliation) {
    return (
      <div className="w-full space-y-6">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
            Dashboard Kepala <Term code="MUHAFIZ" />
          </h3>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Kelola {labelHalaqah.toLowerCase()}, {labelSantri.toLowerCase()}, dan pantau capaian setoran secara terpusat.
          </p>
        </div>

        <Card className="border-border/70">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center gap-3">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
              <Building2 className="h-6 w-6" />
            </div>
            <div className="space-y-1 max-w-md">
              <h4 className="text-base font-semibold text-foreground">
                Belum Ada Sekolah Aktif
              </h4>
              <p className="text-sm text-muted-foreground">
                Akun Anda belum terhubung ke sekolah tertentu. Silakan pilih sekolah melalui menu switcher di atas
                {user?.role === Role.SUPERADMIN ? " atau kelola lembaga melalui Dashboard Superadmin." : "."}
              </p>
            </div>
            {user?.role === Role.SUPERADMIN && (
              <Button size="sm" onClick={() => navigate("/superadmin")}>
                Ke Dashboard Superadmin
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
            Dashboard Kepala <Term code="MUHAFIZ" />
          </h3>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Kelola {labelHalaqah.toLowerCase()}, {labelSantri.toLowerCase()}, dan pantau capaian setoran secara terpusat.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => navigate("/kepala-muhafidz/leaderboard")}
            variant="outline"
            size="sm"
            className="shadow-sm h-9"
          >
            <Trophy className="mr-2 h-4 w-4 text-yellow-500" />
            Leaderboard
          </Button>
          <Button
            onClick={() => navigate("/kepala-muhafidz/progress")}
            size="sm"
            className="shadow-sm h-9"
          >
            <BookOpen className="mr-2 h-4 w-4" />
            Peta Hafalan
          </Button>
        </div>
      </div>

      {/* ── ERROR BANNER ────────────────────────────────────────────────── */}
      {isError && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              {error?.message || "Gagal memuat ringkasan dashboard. Silakan coba lagi."}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="shrink-0 border-destructive/30 text-destructive hover:bg-destructive/10"
          >
            <RefreshCw className="mr-2 h-3.5 w-3.5" />
            Muat Ulang
          </Button>
        </div>
      )}

      {/* ── ROW 1: 4 STAT KPI CARDS ──────────────────────────────────────── */}
      <KepalaMuhafidzKpiCards
        avgJuz={avgJuz}
        activeSetorCount={activeSetorCount}
        totalSantri={juzDistribution.total_santri || 0}
        todaySetoranCount={todaySetoranCount}
        todayAttendance={todayAttendance}
        isLoading={loading}
      />

      {/* ── ROW 2: 3 CHART CARDS IN A ROW ────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <ActivityChart
          dataPekan={weeklyData}
          dataBulan={monthlyData}
          view={chartView}
          onViewChange={setChartView}
          loading={loading}
        />
        <AttendanceDonutChart
          data={absensiStats}
          loading={loading}
          totalCount={totalAbsensi}
          view={absensiView}
          onViewChange={setAbsensiView}
        />
        <JuzDistributionChart
          distribution={juzDistribution.distribution}
          belumSetoran={juzDistribution.belum_setoran}
          totalSantri={juzDistribution.total_santri}
          loading={loading}
        />
      </div>

      {/* ── ROW 3: 2 COLUMNS (TABLE 8 COLS + TIMELINE 4 COLS) ─────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <AlfaStudentsTableCard
            alfaStudents={alfaStudents}
            loading={loading}
            error={isError}
            alfaView={alfaView}
            onViewChange={setAlfaView}
          />
        </div>
        <div className="lg:col-span-4">
          <RecentSetoranTimelineCard
            setoranList={recentSetoran}
            todaySetoranCount={todaySetoranCount}
            loading={loading}
            error={isError}
          />
        </div>
      </div>

      {/* ── ANALITIK KINERJA LINTAS HALAQAH & DETEKSI DINI ───────────────── */}
      <HalaqahPerformanceMatrixCard schoolId={user?.id_sekolah} />

      {/* ── DETAIL DISTRIBUSI LAPORAN SECTION ───────────────────────────── */}
      {!loading && !isError && (
        <div className="pt-2">
          <LaporanChartSection
            distribusiKategori={distribusiKategori}
            distribusiHalaqah={distribusiHalaqah}
          />
        </div>
      )}
    </div>
  );
}
