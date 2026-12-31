import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  CalendarCheck,
  MessageSquare,
  FileCheck2,
  Megaphone,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
  Check,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDigestTrendText } from "../utils/parentDigestUtils";
import type { PortalWeeklyDigest } from "../types";

interface PortalParentDigestProps {
  digest?: PortalWeeklyDigest;
  waliName?: string;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onNavigateTab: (tab: string) => void;
  onMarkPengumumanRead: (idPengumuman: number) => void;
}

const formatShortDate = (dateStr: string) => {
  try {
    return format(new Date(`${dateStr.slice(0, 10)}T00:00:00`), "dd MMM", {
      locale: idLocale,
    });
  } catch {
    return dateStr;
  }
};

export function PortalParentDigest({
  digest,
  waliName,
  isLoading,
  isError,
  onRetry,
  onNavigateTab,
  onMarkPengumumanRead,
}: PortalParentDigestProps) {
  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Memuat ringkasan pekanan wali">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (isError || !digest) {
    return (
      <Card className="p-8 text-center space-y-3 shadow-xs">
        <p className="text-sm font-medium text-foreground">
          Ringkasan pekanan belum dapat dimuat.
        </p>
        <p className="text-xs text-muted-foreground">
          Silakan periksa koneksi Anda dan coba muat ulang.
        </p>
        <Button variant="outline" size="sm" onClick={onRetry} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" />
          Coba Lagi
        </Button>
      </Card>
    );
  }

  const maxDailyCount = Math.max(
    1,
    ...digest.setoran.daily_breakdown.map((d) => d.count)
  );
  const TrendIcon =
    digest.setoran.trend === "NAIK"
      ? TrendingUp
      : digest.setoran.trend === "TURUN"
      ? TrendingDown
      : Minus;

  return (
    <div className="space-y-4">
      {/* Calm Greeting Banner */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-1">
        <p className="text-xs text-muted-foreground tabular-nums">
          Ringkasan 7 Hari · {formatShortDate(digest.periode_mulai)} –{" "}
          {formatShortDate(digest.periode_selesai)}
        </p>
        <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground">
          Assalamu&apos;alaikum{waliName ? `, Bapak/Ibu ${waliName}` : ""}
        </h2>
        <p className="text-sm text-muted-foreground max-w-[68ch]">
          Berikut perkembangan hafalan, kehadiran, catatan ustadz, serta kabar terbaru untuk{" "}
          <strong className="font-medium text-foreground">
            {digest.santri_name || "ananda"}
          </strong>
          {digest.halaqah_name ? ` di ${digest.halaqah_name}` : ""}.
        </p>
      </div>

      {/* Primary Section: 7-Day Setoran Trend */}
      <Card className="shadow-xs border-border">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold text-foreground">
                Tren Setoran 7 Hari Terakhir
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                Aktif {digest.setoran.active_days_7d} dari 7 hari ·{" "}
                {digest.setoran.total_baris_7d} baris tercatat
              </p>
            </div>
            <Badge
              variant="secondary"
              className="w-fit inline-flex items-center gap-1.5 text-xs font-medium tabular-nums"
            >
              <TrendIcon className="h-3.5 w-3.5" />
              <span>
                {formatDigestTrendText(digest.setoran.trend, digest.setoran.delta)}
              </span>
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 text-sm">
            <div>
              <span className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
                {digest.setoran.total_7d}
              </span>
              <span className="text-xs text-muted-foreground ml-1.5">
                total setoran
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground tabular-nums">
              <span>
                Ziyadah:{" "}
                <strong className="text-foreground font-semibold">
                  {digest.setoran.ziyadah_count}
                </strong>
              </span>
              <span>
                Muraja&apos;ah:{" "}
                <strong className="text-foreground font-semibold">
                  {digest.setoran.murajaah_count}
                </strong>
              </span>
            </div>
          </div>

          {/* Minimal 7-day bar strip */}
          <div
            className="grid grid-cols-7 gap-2 pt-2"
            role="list"
            aria-label="Grafik frekuensi setoran 7 hari terakhir"
          >
            {digest.setoran.daily_breakdown.map((day) => {
              const heightPercent =
                day.count > 0 ? Math.max(20, Math.round((day.count / maxDailyCount) * 100)) : 8;
              return (
                <div
                  key={day.date}
                  role="listitem"
                  aria-label={`${day.label} ${formatShortDate(day.date)}: ${day.count} setoran, ${day.total_baris} baris`}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span className="text-[10px] font-medium text-muted-foreground tabular-nums">
                    {day.count > 0 ? day.count : "·"}
                  </span>
                  <div className="h-16 w-full max-w-8 rounded-md bg-muted/60 flex items-end overflow-hidden p-0.5">
                    <div
                      className={`w-full rounded-sm transition-all ${
                        day.count > 0 ? "bg-primary" : "bg-border"
                      }`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-muted-foreground font-medium">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Secondary Row: Kehadiran & Izin */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Kehadiran 7 Hari */}
        <Card className="shadow-xs border-border flex flex-col">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <CalendarCheck className="h-4 w-4 text-muted-foreground" />
                <span>Kehadiran 7 Hari</span>
              </CardTitle>
              <Badge variant="outline" className="text-xs font-medium tabular-nums">
                {digest.kehadiran.rate_percent !== null
                  ? `${digest.kehadiran.rate_percent}% Hadir`
                  : "Belum ada sesi"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: "Hadir", value: digest.kehadiran.hadir },
                { label: "Izin", value: digest.kehadiran.izin },
                { label: "Sakit", value: digest.kehadiran.sakit },
                { label: "Alfa", value: digest.kehadiran.alfa },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-border bg-muted/30 py-2 px-1"
                >
                  <p className="text-lg font-bold text-foreground tabular-nums leading-tight">
                    {stat.value}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-fit h-8 px-2 text-xs text-primary hover:text-primary gap-1 -ml-2"
              onClick={() => onNavigateTab("absensi")}
            >
              <span>Lihat riwayat absensi</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardContent>
        </Card>

        {/* Status Pengajuan Izin */}
        <Card className="shadow-xs border-border flex flex-col">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-muted-foreground" />
                <span>Status Perizinan</span>
              </CardTitle>
              <Button
                type="button"
                size="sm"
                className="h-7 px-2.5 text-xs"
                onClick={() => onNavigateTab("izin")}
              >
                Ajukan Izin
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 flex-1 flex flex-col justify-between">
            <div className="flex items-center gap-4 text-xs text-muted-foreground tabular-nums">
              <span>
                Menunggu:{" "}
                <strong className="text-foreground font-semibold">
                  {digest.izin_summary.pending}
                </strong>
              </span>
              <span>
                Disetujui:{" "}
                <strong className="text-foreground font-semibold">
                  {digest.izin_summary.disetujui}
                </strong>
              </span>
              <span>
                Ditolak:{" "}
                <strong className="text-foreground font-semibold">
                  {digest.izin_summary.ditolak}
                </strong>
              </span>
            </div>

            {digest.izin_terbaru.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                Belum ada pengajuan izin tercatat.
              </p>
            ) : (
              <div className="space-y-2">
                {digest.izin_terbaru.slice(0, 2).map((izin) => {
                  const Icon =
                    izin.status === "DISETUJUI"
                      ? CheckCircle2
                      : izin.status === "DITOLAK"
                      ? XCircle
                      : Clock;
                  const statusText =
                    izin.status === "DISETUJUI"
                      ? "Disetujui"
                      : izin.status === "DITOLAK"
                      ? "Ditolak"
                      : "Menunggu";
                  return (
                    <div
                      key={izin.id_izin}
                      className="rounded-lg border border-border bg-muted/20 px-3 py-2 text-xs space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-foreground truncate">
                          {izin.jenis} · {formatShortDate(izin.tanggal_mulai)}
                          {izin.tanggal_mulai !== izin.tanggal_selesai &&
                            `–${formatShortDate(izin.tanggal_selesai)}`}
                        </span>
                        <Badge variant="outline" className="text-[10px] gap-1 shrink-0">
                          <Icon className="h-3 w-3" />
                          {statusText}
                        </Badge>
                      </div>
                      {izin.catatan_approval && (
                        <p className="text-[11px] text-muted-foreground line-clamp-1">
                          Catatan ustadz: {izin.catatan_approval}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Catatan Ustadz Terbaru */}
      <Card className="shadow-xs border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
            <span>Catatan Ustadz Terbaru</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {digest.catatan_ustadz.length === 0 ? (
            <p className="text-xs text-muted-foreground py-2">
              Belum ada catatan khusus dari ustadz pada 2 pekan terakhir.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {digest.catatan_ustadz.map((note) => (
                <div key={note.id_setoran} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-foreground">
                      {note.materi} ·{" "}
                      <span className="font-normal text-muted-foreground">
                        {note.kategori}
                      </span>
                    </span>
                    <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                      {formatShortDate(note.tanggal)}
                    </span>
                  </div>
                  <p className="text-sm text-foreground/90 leading-relaxed max-w-[68ch]">
                    &ldquo;{note.catatan}&rdquo;
                  </p>
                  {note.muhafiz_name && (
                    <p className="text-[11px] text-muted-foreground">
                      Oleh {note.muhafiz_name}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pengumuman Belum Dibaca */}
      <Card className="shadow-xs border-border">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-muted-foreground" />
              <span>Pengumuman Belum Dibaca</span>
              {digest.pengumuman_belum_dibaca.count > 0 && (
                <Badge variant="default" className="text-[10px] h-4 px-1.5 tabular-nums">
                  {digest.pengumuman_belum_dibaca.count}
                </Badge>
              )}
            </CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-primary hover:text-primary gap-1"
              onClick={() => onNavigateTab("pengumuman")}
            >
              <span>Lihat semua</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {digest.pengumuman_belum_dibaca.items.length === 0 ? (
            <p className="text-xs text-muted-foreground py-1">
              Semua pengumuman terbaru sudah Anda baca.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {digest.pengumuman_belum_dibaca.items.map((item) => (
                <div
                  key={item.id_pengumuman}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium text-foreground truncate flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full bg-primary shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.judul}</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {formatShortDate(item.created_at)}
                      {item.prioritas !== "NORMAL" ? ` · ${item.prioritas}` : ""}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 px-2.5 text-xs shrink-0 gap-1"
                    onClick={() => onMarkPengumumanRead(item.id_pengumuman)}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Dibaca</span>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
