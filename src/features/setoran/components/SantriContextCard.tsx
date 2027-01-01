import {
  AlertTriangle,
  ArrowRight,
  CalendarOff,
  History,
  MessageCircle,
  Target,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { AbsensiStatusType } from "@/features/absensi/validation/absensi.schema";
import { formatSetoranMateri } from "../utils/formatSetoranMateri";
import type { JenisKontenSetoran, WorkspaceSantriItem } from "../types";

const QUICK_PILLS: Array<{
  value: AbsensiStatusType;
  short: string;
  label: string;
  activeClass: string;
}> = [
  { value: "HADIR", short: "H", label: "Hadir", activeClass: "bg-primary text-primary-foreground border-primary" },
  { value: "TERLAMBAT", short: "T", label: "Terlambat", activeClass: "bg-amber-600 text-white border-amber-600" },
  { value: "IZIN", short: "I", label: "Izin", activeClass: "bg-blue-600 text-white border-blue-600" },
  { value: "SAKIT", short: "S", label: "Sakit", activeClass: "bg-purple-600 text-white border-purple-600" },
  { value: "ALFA", short: "A", label: "Alfa", activeClass: "bg-destructive text-destructive-foreground border-destructive" },
];

interface SantriContextCardProps {
  santri: WorkspaceSantriItem | null;
  jenisKonten: JenisKontenSetoran;
  onContinueFromLast?: () => void;
  isEditMode?: boolean;
  canWriteAbsensi?: boolean;
  onQuickAbsensi?: (santriId: number, status: AbsensiStatusType) => void;
  isAbsensiUpdating?: boolean;
  onOpenKabarWali?: (santri: WorkspaceSantriItem) => void;
}

export function SantriContextCard({
  santri,
  jenisKonten,
  onContinueFromLast,
  isEditMode = false,
  canWriteAbsensi = false,
  onQuickAbsensi,
  isAbsensiUpdating = false,
  onOpenKabarWali,
}: SantriContextCardProps) {
  if (!santri) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-3 text-xs text-muted-foreground flex items-center gap-2">
        <User className="h-4 w-4 shrink-0" />
        <span>Pilih santri dari antrean untuk melihat setoran terakhir dan progres target.</span>
      </div>
    );
  }

  const last = santri.setoran_terakhir;
  const target = santri.target_progress;
  const isQuran = jenisKonten === "QURAN";
  const canContinue =
    isQuran &&
    Boolean(
      ((last?.end_surat_id && last?.end_ayat) ||
        (last?.start_surat_id && last?.start_ayat)) &&
        onContinueFromLast
    );

  const lastSummary = last
    ? formatSetoranMateri({
        ...last,
        kategori: { jenis_konten: jenisKonten },
      })
    : "Belum ada riwayat";

  const lastDate = last?.tanggal_setoran
    ? new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short" }).format(
        new Date(last.tanggal_setoran)
      )
    : null;

  return (
    <div className="rounded-xl border border-border bg-card p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
            {santri.nama_santri.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-foreground truncate">
                {santri.nama_santri}
              </span>
              {isEditMode ? (
                <Badge
                  variant="outline"
                  className="text-[10px] px-1.5 py-0 h-4 bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                >
                  Mode Edit Aktif
                </Badge>
              ) : null}
            </div>
            <div className="text-[11px] text-muted-foreground truncate">
              {santri.name_halaqah || "Tanpa Halaqah"}
              {santri.nomor_induk_santri ? ` · NIS ${santri.nomor_induk_santri}` : ""}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {canWriteAbsensi && onQuickAbsensi ? (
            <div
              className="inline-flex items-center rounded-md border border-border bg-background p-0.5 gap-0.5"
              role="group"
              aria-label={`Absensi cepat ${santri.nama_santri}`}
            >
              {QUICK_PILLS.map((pill) => {
                const isActive = santri.absensi_status === pill.value;
                return (
                  <button
                    key={pill.value}
                    type="button"
                    disabled={isAbsensiUpdating}
                    title={pill.label}
                    aria-label={`${pill.label} untuk ${santri.nama_santri}`}
                    aria-pressed={isActive}
                    onClick={() => onQuickAbsensi(santri.id_santri, pill.value)}
                    className={cn(
                      "h-6 w-6 rounded-sm text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                      isActive
                        ? pill.activeClass
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {pill.short}
                  </button>
                );
              })}
            </div>
          ) : null}

          {onOpenKabarWali ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs font-medium gap-1.5"
              onClick={() => onOpenKabarWali(santri)}
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Kabar Wali
            </Button>
          ) : null}

          {canContinue && !isEditMode ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs font-semibold gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
              onClick={onContinueFromLast}
            >
              Lanjutkan dari Terakhir
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : null}
        </div>
      </div>

      {/* Inline Izin / Attention Context */}
      {(santri.active_izin || (santri.needs_attention && (santri.attention_reasons?.length ?? 0) > 0)) ? (
        <div className="flex flex-wrap gap-2">
          {santri.active_izin ? (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-blue-500/20 bg-blue-500/5 px-2.5 py-1 text-[11px] text-blue-800 dark:text-blue-300">
              <CalendarOff className="h-3.5 w-3.5 shrink-0" />
              <span>
                Izin {santri.active_izin.jenis} ({santri.active_izin.status}):{" "}
                {santri.active_izin.alasan}
              </span>
            </div>
          ) : null}
          {santri.needs_attention && santri.attention_reasons && santri.attention_reasons.length > 0 ? (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/20 bg-amber-500/5 px-2.5 py-1 text-[11px] text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{santri.attention_reasons.join(" · ")}</span>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-border">
        <div className="flex items-start gap-2 min-w-0">
          <History className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
              Setoran Terakhir
            </div>
            <div className="text-xs font-medium text-foreground truncate">
              {lastSummary}
              {lastDate ? (
                <span className="text-muted-foreground font-normal"> · {lastDate}</span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 min-w-0">
          <Target className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="uppercase tracking-wider font-medium text-muted-foreground truncate">
                {target ? `Target ${target.periode_label}` : "Target"}
              </span>
              {target ? (
                <span className="font-semibold text-foreground tabular-nums shrink-0">
                  {target.capaian !== null
                    ? `${target.capaian}/${target.nilai_target} ${target.satuan.toLowerCase()}`
                    : `${target.nilai_target} ${target.satuan.toLowerCase()}`}
                </span>
              ) : (
                <span className="text-muted-foreground">Belum diatur</span>
              )}
            </div>
            {target?.persentase !== null && target?.persentase !== undefined ? (
              <Progress value={target.persentase} className="h-1.5" />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
