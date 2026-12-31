import { ShieldCheck, Users, BookOpen, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Term } from "@/components/ui/Term";
import { cn } from "@/lib/utils";
import type { PpdbConversionCandidate, PpdbConversionPreviewData } from "../types/ppdb.types";

export function ConversionConfirmDialog({
  open,
  onOpenChange,
  selectedCandidates,
  saasQuota,
  loading,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedCandidates: PpdbConversionCandidate[];
  saasQuota: PpdbConversionPreviewData["saas_quota"] | undefined;
  loading: boolean;
  onConfirm: () => void;
}) {
  const count = selectedCandidates.length;
  const firstNis = selectedCandidates[0]?.preview_nis || "-";
  const lastNis = selectedCandidates[count - 1]?.preview_nis || firstNis;

  const missingHalaqah = selectedCandidates.filter((c) => !c.rekomendasi_halaqah_id).length;
  const afterCount = (saasQuota?.current_santri || 0) + count;
  const quotaExceeded =
    saasQuota?.batas_santri !== null &&
    saasQuota?.batas_santri !== undefined &&
    afterCount > saasQuota.batas_santri;

  const halaqahBreakdown = Object.entries(
    selectedCandidates.reduce<Record<string, number>>((acc, c) => {
      const k = c.halaqah_nama || "Belum ditetapkan";
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {})
  )
    .map(([name, n]) => `${name} (${n})`)
    .join(", ");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            Konversi {count} Calon <Term code="SANTRI" /> ke <Term code="SANTRI" /> Aktif
          </DialogTitle>
          <DialogDescription>
            Seluruh data langsung masuk ke modul <Term code="SANTRI" />, Wali, dan{" "}
            <Term code="HALAQAH" /> tanpa ketik ulang satu per satu.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2.5 py-2">
          <div className="rounded-lg border border-border bg-muted/30 p-3 flex items-start gap-3">
            <Users className="h-4 w-4 text-[#336400] dark:text-primary mt-0.5 shrink-0" />
            <div className="text-xs space-y-0.5">
              <p className="font-semibold text-foreground">Data Santri & NIS Otomatis</p>
              <p className="text-muted-foreground">
                {count} santri status AKTIF dengan NIS {firstNis} s.d. {lastNis}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-3 flex items-start gap-3">
            <MessageSquare className="h-4 w-4 text-[#336400] dark:text-primary mt-0.5 shrink-0" />
            <div className="text-xs space-y-0.5">
              <p className="font-semibold text-foreground">Akses Portal Wali (OTP WhatsApp)</p>
              <p className="text-muted-foreground">
                {count} kontak SantriWali otomatis terdaftar & siap login dengan OTP nomor WA aktif
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-3 flex items-start gap-3">
            <BookOpen className="h-4 w-4 text-[#336400] dark:text-primary mt-0.5 shrink-0" />
            <div className="text-xs space-y-0.5">
              <p className="font-semibold text-foreground">
                Penempatan <Term code="HALAQAH" /> & Tahun Ajaran
              </p>
              <p className="text-muted-foreground">{halaqahBreakdown || "-"}</p>
            </div>
          </div>

          <div
            className={cn(
              "rounded-lg border p-3 flex items-start gap-3",
              quotaExceeded || missingHalaqah > 0
                ? "border-destructive/40 bg-destructive/5"
                : "border-[#a3d977] bg-[#e2f6d4]/50 dark:bg-primary/10 dark:border-primary/40"
            )}
          >
            <ShieldCheck
              className={cn(
                "h-4 w-4 mt-0.5 shrink-0",
                quotaExceeded || missingHalaqah > 0
                  ? "text-destructive"
                  : "text-[#336400] dark:text-primary"
              )}
            />
            <div className="text-xs space-y-0.5">
              <p className="font-semibold text-foreground">Pre-Check Kuota & Validasi</p>
              {missingHalaqah > 0 ? (
                <p className="text-destructive">
                  {missingHalaqah} kandidat belum memiliki <Term code="HALAQAH" /> tujuan.
                </p>
              ) : quotaExceeded ? (
                <p className="text-destructive">
                  Kuota paket tidak cukup ({afterCount}/{saasQuota?.batas_santri} slot).
                </p>
              ) : (
                <p className="text-muted-foreground">
                  {saasQuota?.batas_santri
                    ? `${saasQuota.current_santri} + ${count} = ${afterCount} dari ${saasQuota.batas_santri} slot (Aman)`
                    : "Kuota paket tidak dibatasi (Aman)"}
                </p>
              )}
            </div>
          </div>

          <p className="text-xs text-muted-foreground bg-muted/40 rounded-lg px-3 py-2">
            Proses berjalan dalam satu transaksi atomik (idempoten). Jika diulang, data tidak akan terduplikasi dan tercatat di log audit.
          </p>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            type="button"
            disabled={loading || count === 0 || quotaExceeded || missingHalaqah > 0}
            onClick={onConfirm}
          >
            {loading ? "Memproses..." : `Konfirmasi & Aktifkan ${count} Santri`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
