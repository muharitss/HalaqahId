import { BookOpen, Printer, Share2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { KuitansiDigital } from "../types";
import {
  buildKuitansiWaMessage,
  buildWhatsAppShareUrl,
  formatRupiah,
  formatTanggalId,
  getMetodeLabel,
  printKuitansiHtml,
} from "../utils/format";

interface KuitansiDigitalCardProps {
  kuitansi: KuitansiDigital;
  showActions?: boolean;
  className?: string;
}

export function KuitansiDigitalCard({
  kuitansi,
  showActions = true,
  className,
}: KuitansiDigitalCardProps) {
  const isVoid = kuitansi.status_verifikasi === "DIBATALKAN";
  const isLunas = !isVoid && kuitansi.status_tagihan === "LUNAS";
  const badgeLabel = isVoid ? "DIBATALKAN" : isLunas ? "LUNAS" : "CICILAN";
  const badgeClass = isVoid
    ? "bg-red-50 text-red-700 border-red-200"
    : isLunas
      ? "bg-[#e2f6d4] text-[#336400] border-[#cdeab9]"
      : "bg-sky-100 text-sky-900 border-sky-200";

  const waUrl = buildWhatsAppShareUrl(
    kuitansi.wali?.no_telepon,
    buildKuitansiWaMessage(kuitansi)
  );

  return (
    <Card className={cn("border-border shadow-sm overflow-hidden", className)}>
      <CardContent className="p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground truncate">
                {kuitansi.lembaga.nama_sekolah}
              </p>
              {kuitansi.lembaga.alamat && (
                <p className="text-xs text-muted-foreground truncate">
                  {kuitansi.lembaga.alamat}
                </p>
              )}
            </div>
          </div>
          <Badge variant="outline" className={cn("rounded-full text-[11px] font-bold", badgeClass)}>
            {badgeLabel}
          </Badge>
        </div>

        <Separator />

        <div className="space-y-0.5">
          <p className="text-[11px] font-semibold text-muted-foreground">
            KUITANSI PEMBAYARAN RESMI
          </p>
          <p className="text-sm font-semibold text-foreground tabular-nums">
            {kuitansi.nomor_kuitansi} · {formatTanggalId(kuitansi.diverifikasi_at || kuitansi.tanggal_bayar)}
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground">Nama Santri</span>
            <span className="font-semibold text-foreground text-right">
              {kuitansi.santri.nama_santri}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground">NIS / Halaqah</span>
            <span className="text-xs text-foreground text-right tabular-nums">
              {kuitansi.santri.nomor_induk_santri || "-"} · {kuitansi.santri.nama_halaqah}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground">Pembayaran</span>
            <span className="text-xs font-semibold text-foreground text-right">
              {kuitansi.judul_tagihan}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground">Metode Bayar</span>
            <span className="text-xs text-foreground text-right">
              {getMetodeLabel(kuitansi.metode)}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3.5 py-3">
          <span className="text-sm font-semibold text-foreground">Total Diterima</span>
          <span
            className={cn(
              "text-lg font-bold tabular-nums",
              isVoid
                ? "text-destructive line-through"
                : isLunas
                  ? "text-[#336400] dark:text-emerald-400"
                  : "text-sky-800 dark:text-sky-300"
            )}
          >
            {formatRupiah(kuitansi.nominal_bayar)}
          </span>
        </div>

        {kuitansi.sisa_tagihan > 0 && !isVoid && (
          <p className="text-xs text-sky-800 dark:text-sky-300 tabular-nums">
            Sisa tagihan setelah pembayaran ini: {formatRupiah(kuitansi.sisa_tagihan)}
          </p>
        )}

        {kuitansi.alasan_tolak_atau_void && (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            Catatan pembatalan: {kuitansi.alasan_tolak_atau_void}
          </p>
        )}

        <Separator />

        <div className="space-y-0.5">
          <p className="text-[11px] text-muted-foreground">
            Diterima &amp; diverifikasi secara digital oleh:
          </p>
          <p className="text-sm font-semibold text-foreground">{kuitansi.penandatangan.nama}</p>
          <p className="text-[11px] text-muted-foreground">
            {kuitansi.penandatangan.jabatan} · Sah tanpa tanda tangan basah
          </p>
        </div>

        {showActions && (
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <Button
              type="button"
              className="flex-1 gap-2"
              onClick={() => printKuitansiHtml(kuitansi)}
            >
              <Printer className="h-4 w-4" />
              Cetak / Simpan PDF
            </Button>
            <Button type="button" variant="outline" className="flex-1 gap-2" asChild>
              <a href={waUrl} target="_blank" rel="noopener noreferrer">
                <Share2 className="h-4 w-4" />
                Bagikan via WhatsApp
              </a>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
