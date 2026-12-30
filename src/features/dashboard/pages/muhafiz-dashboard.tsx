import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  BookOpen,
  ClipboardCheck,
  Award,
  ChevronRight,
  Calendar,
  TrendingUp,
  HelpCircle,
  Trophy,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useMuhafizDashboard } from "../hooks/useMuhafizDashboard";
import { useMuhafizAgendaQuery } from "../api/queries/useMuhafizAgendaQuery";
import { MuhafizAgendaSection } from "../components/MuhafizAgendaSection";
import { ActivityChart } from "../components/ActivityChart";
import { AttendanceDonutChart } from "../components/AttendanceDonutChart";
import {
  formatDashboardDateId,
  formatSetoranSummary,
} from "../utils/muhafizDashboardUtils";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useTour } from "@/hooks/useTour";
import { type DriveStep } from "driver.js";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";

import { useQuery } from "@tanstack/react-query";
import { pengumumanService, pengumumanKeys } from "@/features/pengumuman";
import { PengumumanRecentCard, type PengumumanItem } from "../components/PengumumanRecentCard";

interface RecentSetoranItem {
  id_setoran: number;
  santriName?: string;
  tanggal_setoran: string;
  juz?: number | null;
  surat?: string | number | null;
  ayat?: string | number | null;
  nama_kitab?: string | null;
  nomor_hadits?: string | null;
  judul_materi?: string | null;
  taqwim?: number | null;
  keterangan?: string | null;
  kategori?: { nama_kategori?: string } | string;
}

export function MuhafizDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const labelSantri = useTerminology("SANTRI");
  const labelHalaqah = useTerminology("HALAQAH");
  const labelMuhafiz = useTerminology("MUHAFIZ");

  const {
    isLoading,
    hasError,
    refetchAll,
    halaqahName,
    progresData,
    todayAttendanceStats,
    absensiStats,
    totalAbsensi,
    recentSetorans,
    weeklySetoranCount,
    weeklyChartData,
    monthlyChartData,
    targetAchievedCount,
    chartView,
    setChartView,
    absensiView,
    setAbsensiView,
  } = useMuhafizDashboard();

  // Fetch active announcements/notifications scoped per user & school
  const agendaQuery = useMuhafizAgendaQuery(user?.id_user, user?.id_sekolah);

  const {
    data: pengumumanList = [],
    isLoading: isPengumumanLoading,
    isError: isPengumumanError,
    refetch: refetchPengumuman,
  } = useQuery<PengumumanItem[]>({
    queryKey: [
      ...pengumumanKeys.list({ active_only: true }),
      user?.id_user ?? null,
      user?.id_sekolah ?? null,
    ],
    queryFn: async () => {
      const res = await pengumumanService.getPengumumanList({ active_only: true });
      return (res?.data || []) as PengumumanItem[];
    },
    enabled: !!user?.id_user,
  });

  const steps: DriveStep[] = useMemo(
    () => [
      {
        element: '[data-tour="dashboard-header"]',
        popover: {
          title: `Dashboard ${labelMuhafiz}`,
          description: `Selamat datang di halaman utama Anda! Pantau perkembangan hafalan dan kehadiran ${labelSantri.toLowerCase()} secara cepat.`,
          side: "bottom",
          align: "start",
        },
      },
      {
        element: '[data-tour="dashboard-actions"]',
        popover: {
          title: "Aksi Cepat",
          description: `Gunakan tombol ini untuk mencatat kehadiran ${labelHalaqah.toLowerCase()} atau merekam setoran hafalan baru ${labelSantri.toLowerCase()} Anda secara langsung.`,
          side: "bottom",
          align: "end",
        },
      },
      {
        element: '[data-tour="dashboard-kpis"]',
        popover: {
          title: "Statistik Utama",
          description: `Pantau jumlah ${labelSantri.toLowerCase()} aktif, persentase kehadiran hari ini, jumlah setoran pekan ini, dan pencapaian target hafalan.`,
          side: "bottom",
          align: "center",
        },
      },
      {
        element: '[data-tour="dashboard-charts"]',
        popover: {
          title: "Visualisasi Grafik",
          description: `Analisis grafik aktivitas setoran pekan/bulanan serta diagram lingkaran kehadiran ${labelHalaqah.toLowerCase()} Anda.`,
          side: "top",
          align: "center",
        },
      },
      {
        element: '[data-tour="dashboard-progress"]',
        popover: {
          title: `Progres Target ${labelSantri}`,
          description: `Lihat daftar capaian real-time ${labelSantri.toLowerCase()} Anda terhadap target hafalan sekolah untuk memastikan kelancaran belajar.`,
          side: "top",
          align: "start",
        },
      },
    ],
    [labelMuhafiz, labelSantri, labelHalaqah]
  );

  const { restartTour } = useTour({
    tourKey: "tour_muhafiz_dashboard",
    steps,
    userId: user?.id_user,
    autoStart: true,
    ready: !isLoading,
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "TERCAPAI":
        return "bg-green-500/10 text-green-500 border-green-500/20";
      case "DALAM_PROSES":
        return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      case "BELUM_MULAI":
        return "bg-slate-500/10 text-slate-500 border-slate-500/20";
      case "BEBAS":
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
      default:
        return "bg-slate-500/10 text-slate-500 border-slate-500/20";
    }
  };

  const getCategoryColor = (category: string) => {
    const cat = category.toUpperCase();
    if (cat.includes("ZIYADAH")) return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
    if (cat.includes("MURAJAAH")) return "bg-indigo-500/10 text-indigo-500 border-indigo-500/20";
    if (cat.includes("HAFALAN")) return "bg-amber-500/10 text-amber-500 border-amber-500/20";
    if (cat.includes("BACAAN")) return "bg-sky-500/10 text-sky-500 border-sky-500/20";
    return "bg-purple-500/10 text-purple-500 border-purple-500/20";
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Header Skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-9 w-32" />
          </div>
        </div>
        
        {/* KPI Cards Skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="py-3.5 gap-2 md:py-6 md:gap-6">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-3.5 pb-0 md:px-6 md:pb-2">
                <Skeleton className="h-3.5 md:h-4 w-16 md:w-24" />
                <Skeleton className="h-3.5 md:h-4 w-3.5 md:w-4" />
              </CardHeader>
              <CardContent className="px-3.5 md:px-6">
                <Skeleton className="h-6 md:h-8 w-12 md:w-16 mt-1" />
                <Skeleton className="h-2.5 md:h-3 w-20 md:w-32 mt-1 md:mt-2" />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts Skeleton */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5 h-80 rounded-xl bg-muted" />
          <div className="lg:col-span-4 h-80 rounded-xl bg-muted" />
          <div className="md:col-span-2 lg:col-span-3 h-80 rounded-xl bg-muted" />
        </div>

        {/* Lists Skeleton */}
        <div className="grid gap-6 md:grid-cols-2">
          <div className="h-96 rounded-xl bg-muted" />
          <div className="h-96 rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      
      {/* 1. HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div data-tour="dashboard-header">
          <div className="flex items-center gap-2">
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
              Dashboard <Term code="MUHAFIZ" />
            </h3>
            <Button
              onClick={restartTour}
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-muted-foreground hover:text-primary rounded-full"
              title="Mulai Panduan Dashboard"
            >
              <HelpCircle className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Kelola perkembangan setoran hafalan dan kehadiran {labelSantri.toLowerCase()} di {labelHalaqah.toLowerCase()}{" "}
            <span className="font-semibold text-foreground">{halaqahName}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2" data-tour="dashboard-actions">
          <Button
            onClick={() => navigate("/muhafidz/absensi")}
            variant="outline"
            size="sm"
          >
            <ClipboardCheck className="mr-2 h-4 w-4" />
            Catat Kehadiran
          </Button>
          <Button
            onClick={() => navigate("/muhafidz/setoran")}
            size="sm"
          >
            <BookOpen className="mr-2 h-4 w-4" />
            Catat Setoran
          </Button>
          <Button
            onClick={() => navigate("/muhafidz/leaderboard")}
            variant="outline"
            size="sm"
          >
            <Trophy className="mr-2 h-4 w-4 text-yellow-500" />
            Leaderboard
          </Button>
        </div>
      </div>

      {(hasError || isPengumumanError) && (
        <Alert variant="destructive" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <div>
              <AlertTitle>Sebagian data dashboard gagal dimuat</AlertTitle>
              <AlertDescription>
                Terjadi kendala saat mengambil data terbaru. Coba muat ulang agar angka yang tampil tetap akurat.
              </AlertDescription>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetchAll();
              if (isPengumumanError) refetchPengumuman();
            }}
            className="shrink-0"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Muat Ulang
          </Button>
        </Alert>
      )}

      {/* 2. KPI CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4" data-tour="dashboard-kpis">
        {/* CARD 1: TOTAL SANTRI */}
        <Card className="py-3.5 gap-2 md:py-6 md:gap-6">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 px-3.5 pb-0 md:px-6 md:pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">Total <Term code="SANTRI" /></CardTitle>
            <Users className="h-3.5 w-3.5 md:h-4 md:w-4 text-muted-foreground shrink-0" />
          </CardHeader>
          <CardContent className="px-3.5 md:px-6">
            <div className="text-xl md:text-2xl font-bold">{progresData.length}</div>
            <p className="text-[11px] md:text-xs text-muted-foreground mt-0.5 md:mt-1 truncate md:whitespace-normal">
              Aktif di {labelHalaqah.toLowerCase()} ini
            </p>
          </CardContent>
        </Card>

        {/* CARD 2: KEHADIRAN HARI INI */}
        <Card className="py-3.5 gap-2 md:py-6 md:gap-6">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 px-3.5 pb-0 md:px-6 md:pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">Kehadiran Hari Ini</CardTitle>
            <ClipboardCheck className="h-3.5 w-3.5 md:h-4 md:w-4 text-muted-foreground shrink-0" />
          </CardHeader>
          <CardContent className="px-3.5 md:px-6">
            <div className="text-xl md:text-2xl font-bold">{todayAttendanceStats.percentage}%</div>
            <p className="text-[11px] md:text-xs text-muted-foreground mt-0.5 md:mt-1 truncate md:whitespace-normal">
              {todayAttendanceStats.present} dari {todayAttendanceStats.total} {labelSantri.toLowerCase()} hadir
            </p>
          </CardContent>
        </Card>

        {/* CARD 3: SETORAN PEKAN INI */}
        <Card className="py-3.5 gap-2 md:py-6 md:gap-6">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 px-3.5 pb-0 md:px-6 md:pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">Setoran Pekan Ini</CardTitle>
            <BookOpen className="h-3.5 w-3.5 md:h-4 md:w-4 text-muted-foreground shrink-0" />
          </CardHeader>
          <CardContent className="px-3.5 md:px-6">
            <div className="text-xl md:text-2xl font-bold">{weeklySetoranCount}</div>
            <p className="text-[11px] md:text-xs text-muted-foreground mt-0.5 md:mt-1 truncate md:whitespace-normal">
              Total riwayat hafalan tercatat
            </p>
          </CardContent>
        </Card>

        {/* CARD 4: TARGET TERCAPAI */}
        <Card className="py-3.5 gap-2 md:py-6 md:gap-6">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 px-3.5 pb-0 md:px-6 md:pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">Target Tercapai</CardTitle>
            <Award className="h-3.5 w-3.5 md:h-4 md:w-4 text-muted-foreground shrink-0" />
          </CardHeader>
          <CardContent className="px-3.5 md:px-6">
            <div className="text-xl md:text-2xl font-bold">{targetAchievedCount}</div>
            <p className="text-[11px] md:text-xs text-muted-foreground mt-0.5 md:mt-1 truncate md:whitespace-normal">
              {targetAchievedCount} dari {progresData.length} {labelSantri.toLowerCase()} tuntas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 2.5. AGENDA MENGAJAR HARI INI & RADAR PERHATIAN */}
      <MuhafizAgendaSection
        agenda={agendaQuery.data}
        isLoading={agendaQuery.isLoading}
        isError={agendaQuery.isError}
      />

      {/* 3. CHARTS & ANNOUNCEMENT SECTION */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-12 items-stretch" data-tour="dashboard-charts">
        <ActivityChart
          dataPekan={weeklyChartData}
          dataBulan={monthlyChartData}
          view={chartView}
          onViewChange={setChartView}
          loading={false}
          className={isPengumumanLoading || pengumumanList.length > 0 ? "lg:col-span-5" : "lg:col-span-7"}
        />
        <AttendanceDonutChart
          data={absensiStats}
          loading={false}
          totalCount={totalAbsensi}
          view={absensiView}
          onViewChange={setAbsensiView}
          className={isPengumumanLoading || pengumumanList.length > 0 ? "lg:col-span-4" : "lg:col-span-5"}
        />
        <PengumumanRecentCard
          items={pengumumanList}
          isLoading={isPengumumanLoading}
          className="md:col-span-2 lg:col-span-3"
        />
      </div>

      {/* 4. BOTTOM SECTION: STUDENT PROGRESS & RECENT ACTIVITY */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* COLUMN 1: STUDENT PROGRESS */}
        <Card data-tour="dashboard-progress">
          <CardHeader className="flex flex-row items-center justify-between pb-4 border-b">
            <div className="space-y-1">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Progres Target <Term code="SANTRI" />
              </CardTitle>
              <CardDescription className="text-xs">
                Capaian real-time terhadap target sekolah
              </CardDescription>
            </div>
            <Button
              onClick={() => navigate("/muhafidz/progres")}
              variant="ghost"
              size="sm"
              className="text-xs font-semibold gap-1"
            >
              Lihat Semua
              <ChevronRight className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {progresData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground text-sm">
                <Users className="h-10 w-10 text-muted-foreground/30 mb-3" />
                Belum ada data progres {labelSantri.toLowerCase()}
              </div>
            ) : (
              <div className="divide-y max-h-[300px] sm:max-h-[400px] overflow-y-auto scrollbar-thin">
                {progresData.map((item) => (
                  <div
                    key={item.id_santri}
                    className="px-4 py-2.5 hover:bg-muted/30 transition-colors duration-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm truncate">{item.nama_santri}</p>
                      <p className="text-[10px] text-muted-foreground truncate mt-0">
                        {item.target
                          ? `Target: ${item.target.nama_target} • ${item.progres?.capaian ?? 0} ${item.progres?.satuan ?? ""} (${item.progres?.persentase ?? 0}%)`
                          : "Target: Bebas"}
                      </p>
                    </div>
                    <Badge className={`border text-[9px] font-semibold tracking-wide uppercase shrink-0 ${getStatusColor(item.progres?.status)}`}>
                      {item.progres?.status?.replace("_", " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* COLUMN 2: RECENT SETORAN FEED */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-4 border-b">
            <div className="space-y-1">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-primary" />
                Setoran Terbaru
              </CardTitle>
              <CardDescription className="text-xs">
                Log 5 setoran hafalan terakhir di {labelHalaqah.toLowerCase()}
              </CardDescription>
            </div>
            <Button
              onClick={() => navigate("/muhafidz/setoran")}
              variant="ghost"
              size="sm"
              className="text-xs font-semibold gap-1"
            >
              Detail Setoran
              <ChevronRight className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {recentSetorans.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground text-sm">
                <BookOpen className="h-10 w-10 text-muted-foreground/30 mb-3" />
                Belum ada setoran masuk bulan ini
              </div>
            ) : (
              <div className="divide-y max-h-[250px] sm:max-h-[400px] overflow-y-auto scrollbar-thin">
                {recentSetorans.map((setoran: RecentSetoranItem) => (
                  <div
                    key={setoran.id_setoran}
                    className="p-4 hover:bg-muted/30 transition-colors duration-200 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm">
                          {setoran.santriName}
                        </span>
                        <Badge
                          variant="outline"
                          className={`text-[9px] px-1.5 py-0.5 font-bold tracking-wide uppercase ${getCategoryColor(
                            typeof setoran.kategori === "string"
                              ? setoran.kategori
                              : (setoran.kategori as { nama_kategori?: string } | undefined)?.nama_kategori || ""
                          )}`}
                        >
                          {typeof setoran.kategori === "string"
                            ? setoran.kategori || "Hafalan"
                            : (setoran.kategori as { nama_kategori?: string } | undefined)?.nama_kategori || "Hafalan"}
                        </Badge>
                      </div>

                      <div className="text-xs text-muted-foreground flex flex-col gap-0.5">
                        <p>{formatSetoranSummary(setoran)}</p>
                        {setoran.keterangan && (
                          <p className="text-[10px] italic text-muted-foreground/90">
                            {setoran.keterangan}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-[10px] text-muted-foreground shrink-0 text-right flex flex-col items-end gap-1">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDashboardDateId(setoran.tanggal_setoran)}
                      </span>
                      {(setoran.taqwim ?? 0) > 0 && (
                        <span className="inline-flex items-center rounded-full bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-rose-500">
                          {setoran.taqwim} kesalahan
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
