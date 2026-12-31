import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  CheckCircle,
  Flame,
  Layers,
  Award,
  Calendar,
  TrendingUp,
} from "lucide-react";
import type { ProgressSummaryData } from "../types";
import { formatKhatamDuration } from "../utils/quranJuzMap";
import { format, parseISO } from "date-fns";
import { id as idLocale } from "date-fns/locale";

interface ProgressOverviewCardsProps {
  summaryData: ProgressSummaryData | null;
  isLoading?: boolean;
}

function formatIsoDate(raw?: string | null): string {
  if (!raw) return "—";
  try {
    const d = parseISO(raw);
    return Number.isNaN(d.getTime()) ? raw : format(d, "dd MMMM yyyy", { locale: idLocale });
  } catch {
    return raw;
  }
}

export function ProgressOverviewCards({
  summaryData,
  isLoading,
}: ProgressOverviewCardsProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-muted animate-pulse rounded-xl" />
          ))}
        </div>
        <div className="h-20 bg-muted animate-pulse rounded-xl" />
      </div>
    );
  }

  const s = summaryData?.summary;
  const totalSelesaiDanLancar = s?.total_surat_selesai || 0;
  const persentase = s?.persentase_keseluruhan ?? 0;
  const proyeksi = s?.proyeksi_khatam;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border-border shadow-sm">
          <CardContent className="p-4 flex items-center justify-between gap-2">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-muted-foreground">Juz Selesai</p>
              <div className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {s?.total_juz_selesai ?? 0}
                <span className="text-xs text-muted-foreground font-normal ml-1">/ 30</span>
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {s?.daftar_juz_selesai && s.daftar_juz_selesai.length > 0
                  ? `Juz ${s.daftar_juz_selesai.join(", ")}`
                  : "Belum ada juz tuntas"}
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-muted text-primary flex items-center justify-center shrink-0">
              <Award className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardContent className="p-4 flex items-center justify-between gap-2">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-muted-foreground">Surat Tuntas</p>
              <div className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {totalSelesaiDanLancar}
                <span className="text-xs text-muted-foreground font-normal ml-1">/ 114</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {s?.total_surat_proses ?? 0} proses · {s?.total_surat_belum ?? 114} belum
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-muted text-foreground flex items-center justify-center shrink-0">
              <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardContent className="p-4 flex items-center justify-between gap-2">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-muted-foreground">Halaman &amp; Ayat</p>
              <div className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {s?.total_halaman_selesai ?? 0}
                <span className="text-xs text-muted-foreground font-normal ml-1">/ 604</span>
              </div>
              <p className="text-xs text-muted-foreground tabular-nums">
                {s?.total_ayat_selesai?.toLocaleString("id-ID") ?? 0} ayat tuntas
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-muted text-foreground flex items-center justify-center shrink-0">
              <Layers className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardContent className="p-4 flex items-center justify-between gap-2">
            <div className="space-y-1.5 w-full">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">Total Hafalan</p>
                <CheckCircle className="h-4 w-4 text-primary" aria-hidden="true" />
              </div>
              <div className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {persentase}%
              </div>
              <Progress value={persentase} className="h-1.5 w-full" aria-label={`Total hafalan ${persentase} persen`} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Asymmetric Khatam Projection Panel */}
      {proyeksi && (
        <Card className="border-border shadow-sm bg-card">
          <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-muted text-primary flex items-center justify-center shrink-0 mt-0.5">
                <TrendingUp className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    Proyeksi Khatam 30 Juz
                  </p>
                  {proyeksi.status === "KHATAM" && (
                    <Badge className="text-xs">Khatam 30 Juz</Badge>
                  )}
                  {proyeksi.status === "PROYEKSI_TERSEDIA" && (
                    <Badge variant="secondary" className="text-xs">
                      {proyeksi.sumber === "SNAPSHOT"
                        ? "Basis: Snapshot Harian"
                        : "Basis: Setoran 30 Hari"}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {proyeksi.status === "KHATAM"
                    ? "Alhamdulillah, seluruh target 30 Juz / 604 halaman telah tercapai. Fokuskan pada penguatan murajaah."
                    : proyeksi.status === "PROYEKSI_TERSEDIA"
                    ? `Dengan kecepatan setoran aktual ${proyeksi.halaman_per_pekan} hal/pekan (${proyeksi.halaman_per_hari} hal/hari), sisa ${proyeksi.sisa_halaman} halaman diperkirakan tuntas pada ${formatIsoDate(proyeksi.estimasi_tanggal_khatam)}.`
                    : "Belum cukup data kecepatan setoran hafalan baru dalam 30 hari terakhir untuk menghitung estimasi khatam."}
                </p>
              </div>
            </div>

            {proyeksi.status === "PROYEKSI_TERSEDIA" && (
              <div className="flex flex-wrap items-center gap-4 border-t lg:border-t-0 lg:border-l border-border pt-3 lg:pt-0 lg:pl-5 shrink-0 tabular-nums">
                <div>
                  <p className="text-xs text-muted-foreground">Estimasi Waktu</p>
                  <p className="text-base font-bold text-foreground">
                    {formatKhatamDuration(proyeksi.estimasi_hari)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Sisa Halaman</p>
                  <p className="text-base font-bold text-foreground">
                    {proyeksi.sisa_halaman} hal
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Date metadata footer bar */}
      {(s?.last_setoran || s?.last_murajaah) && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground bg-muted/50 px-3 py-2 rounded-lg border border-border">
          {s?.last_setoran && (
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>
                Setoran Terakhir:{" "}
                <strong className="text-foreground">
                  {format(new Date(s.last_setoran), "dd MMMM yyyy", { locale: idLocale })}
                </strong>
              </span>
            </div>
          )}
          {s?.last_murajaah && (
            <div className="flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 text-foreground" aria-hidden="true" />
              <span>
                Murajaah Terakhir:{" "}
                <strong className="text-foreground">
                  {format(new Date(s.last_murajaah), "dd MMMM yyyy", { locale: idLocale })}
                </strong>
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
