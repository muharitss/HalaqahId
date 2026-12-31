import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarOff,
  CheckSquare,
  Download,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  TrendingUp,
  UserX,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useTerminology } from "@/hooks/useTerminology";
import { sekolahService } from "@/features/sekolah/api/services/sekolahService";
import { downloadBlob } from "@/utils/download";
import { useHalaqahAnalyticsQuery } from "../api/queries/useHalaqahAnalyticsQuery";
import type {
  AnalyticsPeriodDays,
  HalaqahAnalyticsItem,
  HalaqahHealthStatus,
} from "../types";

type SortMode = "score_desc" | "attention_first" | "setoran_desc" | "attendance_desc";

interface HalaqahPerformanceMatrixCardProps {
  schoolId?: number | null;
}

const HEALTH_BADGE_MAP: Record<
  HalaqahHealthStatus,
  { label: string; className: string }
> = {
  SEHAT: {
    label: "Sehat",
    className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  },
  PERLU_PERHATIAN: {
    label: "Perlu Perhatian",
    className: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30",
  },
  KRITIS: {
    label: "Kritis",
    className: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/30",
  },
  KOSONG: {
    label: "Kosong",
    className: "bg-muted text-muted-foreground border-border",
  },
};

export function HalaqahPerformanceMatrixCard({
  schoolId,
}: HalaqahPerformanceMatrixCardProps) {
  const navigate = useNavigate();
  const labelHalaqah = useTerminology("HALAQAH");
  const labelSantri = useTerminology("SANTRI");
  const labelMuhafiz = useTerminology("MUHAFIZ");

  const [days, setDays] = useState<AnalyticsPeriodDays>(30);
  const [sortBy, setSortBy] = useState<SortMode>("score_desc");
  const [isExporting, setIsExporting] = useState(false);

  const { data, isLoading, isError, error, refetch } = useHalaqahAnalyticsQuery(schoolId, days);

  const sortedHalaqahs = useMemo<HalaqahAnalyticsItem[]>(() => {
    const list = [...(data?.halaqahs || [])];
    list.sort((a, b) => {
      switch (sortBy) {
        case "attention_first": {
          const rank = (s: HalaqahHealthStatus) =>
            s === "KRITIS" ? 0 : s === "PERLU_PERHATIAN" ? 1 : s === "SEHAT" ? 2 : 3;
          if (rank(a.status_kesehatan) !== rank(b.status_kesehatan)) {
            return rank(a.status_kesehatan) - rank(b.status_kesehatan);
          }
          if (a.skor_kesehatan !== b.skor_kesehatan) return a.skor_kesehatan - b.skor_kesehatan;
          return a.name_halaqah.localeCompare(b.name_halaqah);
        }
        case "setoran_desc":
          if (b.total_setoran !== a.total_setoran) return b.total_setoran - a.total_setoran;
          return a.name_halaqah.localeCompare(b.name_halaqah);
        case "attendance_desc":
          return (b.kehadiran_persen ?? -1) - (a.kehadiran_persen ?? -1);
        case "score_desc":
        default:
          if (b.skor_kesehatan !== a.skor_kesehatan) return b.skor_kesehatan - a.skor_kesehatan;
          return b.total_setoran - a.total_setoran;
      }
    });
    return list;
  }, [data?.halaqahs, sortBy]);

  const chartData = useMemo(
    () =>
      sortedHalaqahs
        .filter((h) => h.total_santri > 0)
        .slice(0, 8)
        .map((h) => ({
          name: h.name_halaqah.length > 16 ? `${h.name_halaqah.slice(0, 15)}…` : h.name_halaqah,
          fullName: h.name_halaqah,
          partisipasi: h.partisipasi_setoran_persen,
          kehadiran: h.kehadiran_persen ?? 0,
        })),
    [sortedHalaqahs]
  );

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const blob = await sekolahService.exportHalaqahAnalyticsCsv(days);
      const endDate = data?.period?.end_date || new Date().toISOString().slice(0, 10);
      downloadBlob(blob, `analitik-halaqah-${days}hari-${endDate}.csv`);
      toast.success("CSV analitik lintas halaqah berhasil diunduh");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mengekspor CSV analitik halaqah");
    } finally {
      setIsExporting(false);
    }
  };

  const alerts = data?.operational_alerts;
  const overview = data?.overview;

  return (
    <div className="space-y-4">
      {/* Operational Follow-Up Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => navigate("/kepala-muhafidz/izin")}
          className="text-left rounded-xl border border-border/70 bg-card p-3.5 hover:border-primary/40 hover:shadow-sm transition-all flex items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <div className="text-xs text-muted-foreground">Izin Menunggu</div>
            <div className="text-xl font-bold tabular-nums text-foreground">
              {isLoading ? "…" : (alerts?.pending_izin_count ?? 0)}
            </div>
          </div>
          <div className="h-9 w-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <CalendarOff className="h-4 w-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate("/kepala-muhafidz/rapor")}
          className="text-left rounded-xl border border-border/70 bg-card p-3.5 hover:border-primary/40 hover:shadow-sm transition-all flex items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <div className="text-xs text-muted-foreground">Draft Rapor</div>
            <div className="text-xl font-bold tabular-nums text-foreground">
              {isLoading ? "…" : (alerts?.draft_rapor_count ?? 0)}
            </div>
          </div>
          <div className="h-9 w-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="h-4 w-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate("/kepala-muhafidz/approvals")}
          className="text-left rounded-xl border border-border/70 bg-card p-3.5 hover:border-primary/40 hover:shadow-sm transition-all flex items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <div className="text-xs text-muted-foreground">Approval Tertunda</div>
            <div className="text-xl font-bold tabular-nums text-foreground">
              {isLoading ? "…" : (alerts?.pending_approval_count ?? 0)}
            </div>
          </div>
          <div className="h-9 w-9 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <CheckSquare className="h-4 w-4" />
          </div>
        </button>

        <div className="rounded-xl border border-border/70 bg-card p-3.5 flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs text-muted-foreground">
              {labelSantri} Tanpa Setoran ({days}h)
            </div>
            <div
              className={`text-xl font-bold tabular-nums ${
                (alerts?.total_stagnant_santri ?? 0) > 0
                  ? "text-red-600 dark:text-red-400"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {isLoading ? "…" : (alerts?.total_stagnant_santri ?? 0)}
            </div>
          </div>
          <div
            className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
              (alerts?.total_stagnant_santri ?? 0) > 0
                ? "bg-red-500/10 text-red-600 dark:text-red-400"
                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            }`}
          >
            <UserX className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Main Analytics Card */}
      <Card className="border-border/70 shadow-sm">
        <CardHeader className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                Analitik Kinerja Lintas {labelHalaqah}
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Bandingkan partisipasi setoran, tingkat kehadiran, dan deteksi dini {labelHalaqah.toLowerCase()} yang memerlukan pendampingan.
                {data?.period && (
                  <span className="ml-1 font-mono text-[11px]">
                    ({data.period.start_date} s/d {data.period.end_date})
                  </span>
                )}
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={String(days)}
                onValueChange={(v) => setDays(Number(v) as AnalyticsPeriodDays)}
              >
                <SelectTrigger className="h-8 w-[125px] text-xs">
                  <SelectValue placeholder="Periode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">7 Hari</SelectItem>
                  <SelectItem value="14">14 Hari</SelectItem>
                  <SelectItem value="30">30 Hari</SelectItem>
                  <SelectItem value="90">90 Hari</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortMode)}>
                <SelectTrigger className="h-8 w-[165px] text-xs">
                  <SelectValue placeholder="Urutkan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="score_desc">Skor Tertinggi</SelectItem>
                  <SelectItem value="attention_first">Perlu Perhatian Dulu</SelectItem>
                  <SelectItem value="setoran_desc">Total Setoran</SelectItem>
                  <SelectItem value="attendance_desc">Kehadiran Tertinggi</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                disabled={isExporting || isLoading}
                onClick={() => void handleExportCsv()}
              >
                {isExporting ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                )}
                Ekspor CSV
              </Button>
            </div>
          </div>

          {overview && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="outline" className={HEALTH_BADGE_MAP.SEHAT.className}>
                Sehat: {overview.halaqah_sehat_count}
              </Badge>
              <Badge variant="outline" className={HEALTH_BADGE_MAP.PERLU_PERHATIAN.className}>
                Perlu Perhatian: {overview.halaqah_perhatian_count}
              </Badge>
              <Badge variant="outline" className={HEALTH_BADGE_MAP.KRITIS.className}>
                Kritis: {overview.halaqah_kritis_count}
              </Badge>
              <span className="text-muted-foreground ml-1">
                • Rata-rata Partisipasi:{" "}
                <strong className="text-foreground tabular-nums">
                  {overview.rata_partisipasi_persen}%
                </strong>
              </span>
              <span className="text-muted-foreground">
                • Rata-rata Kehadiran:{" "}
                <strong className="text-foreground tabular-nums">
                  {overview.rata_kehadiran_persen !== null ? `${overview.rata_kehadiran_persen}%` : "-"}
                </strong>
              </span>
            </div>
          )}
        </CardHeader>

        <CardContent className="space-y-6">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-52 w-full rounded-lg" />
              <Skeleton className="h-40 w-full rounded-lg" />
            </div>
          ) : isError ? (
            <div className="py-10 text-center space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 text-destructive">
              <div className="flex items-center justify-center gap-2 text-sm">
                <AlertCircle className="h-4 w-4" />
                <span>{error?.message || "Gagal memuat analitik lintas halaqah."}</span>
              </div>
              <Button variant="outline" size="sm" onClick={() => void refetch()}>
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                Muat Ulang
              </Button>
            </div>
          ) : sortedHalaqahs.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
              Belum ada {labelHalaqah.toLowerCase()} aktif untuk dianalisis.
            </div>
          ) : (
            <>
              {/* Comparison Bar Chart */}
              {chartData.length > 0 && (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/60" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                      <Tooltip
                        formatter={(value: number, name: string) => [
                          `${value}%`,
                          name === "partisipasi" ? "Partisipasi Setoran" : "Kehadiran",
                        ]}
                        labelFormatter={(_label, payload) =>
                          payload?.[0]?.payload?.fullName || String(_label)
                        }
                      />
                      <Legend
                        formatter={(value) =>
                          value === "partisipasi" ? "Partisipasi Setoran (%)" : "Kehadiran (%)"
                        }
                        wrapperStyle={{ fontSize: "11px" }}
                      />
                      <Bar
                        dataKey="partisipasi"
                        fill="hsl(var(--primary))"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={28}
                      />
                      <Bar
                        dataKey="kehadiran"
                        fill="#10b981"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={28}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Matrix Table */}
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{labelHalaqah} &amp; {labelMuhafiz}</TableHead>
                      <TableHead className="text-right">{labelSantri}</TableHead>
                      <TableHead className="min-w-[140px]">Partisipasi Setoran</TableHead>
                      <TableHead className="text-right">Setoran</TableHead>
                      <TableHead className="text-right">Kehadiran</TableHead>
                      <TableHead className="text-right">Tanpa Setoran</TableHead>
                      <TableHead>Kesehatan</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedHalaqahs.map((h) => {
                      const badge = HEALTH_BADGE_MAP[h.status_kesehatan];
                      return (
                        <TableRow key={h.id_halaqah}>
                          <TableCell>
                            <div className="text-xs font-semibold">{h.name_halaqah}</div>
                            <div className="text-[11px] text-muted-foreground">
                              {h.muhafiz_utama || `Belum ada ${labelMuhafiz.toLowerCase()}`} • {h.jenis}
                            </div>
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            {h.total_santri}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="flex justify-between text-[11px] tabular-nums">
                                <span>
                                  {h.active_setoran_santri}/{h.total_santri}
                                </span>
                                <span className="font-semibold">{h.partisipasi_setoran_persen}%</span>
                              </div>
                              <Progress value={h.partisipasi_setoran_persen} className="h-1.5" />
                            </div>
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            <div className="font-semibold">{h.total_setoran}x</div>
                            <div className="text-[11px] text-muted-foreground">
                              {h.rata_setoran_per_santri}/santri
                            </div>
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            <div className="font-semibold">
                              {h.kehadiran_persen !== null ? `${h.kehadiran_persen}%` : "-"}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {h.alfa_count} alfa
                            </div>
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            {h.stagnant_santri > 0 ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-400">
                                <AlertTriangle className="h-3 w-3" />
                                {h.stagnant_santri}
                              </span>
                            ) : (
                              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                0
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Badge variant="outline" className={`text-[10px] ${badge.className}`}>
                                {badge.label}
                              </Badge>
                              {h.status_kesehatan !== "KOSONG" && (
                                <span className="text-[11px] font-mono font-semibold text-muted-foreground">
                                  {h.skor_kesehatan}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() =>
                                navigate(`/kepala-muhafidz/halaqah/${h.id_halaqah}/progres`)
                              }
                            >
                              Progres
                              <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
