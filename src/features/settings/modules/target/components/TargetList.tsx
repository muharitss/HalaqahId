import { Pencil, Trash2, Target, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { TargetSekolah, TipeTarget } from "@/types/domain/target";
import {
  TIPE_TARGET_LABELS,
  SATUAN_TARGET_LABELS,
  HARI_LABELS_SHORT,
  parseHariAktif,
} from "@/types/domain/target";

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7] as const;

const PERIODE_UNIT_LABEL: Record<TipeTarget, string> = {
  HARIAN: "sesi",
  MINGGUAN: "minggu",
  BULANAN: "bulan",
  SEMESTER: "semester",
  GLOBAL: "total",
};

interface TargetListProps {
  targets: TargetSekolah[];
  isLoading: boolean;
  error?: Error | null | unknown;
  openCreate: () => void;
  openEdit: (target: TargetSekolah) => void;
  setDeletingTarget: (target: TargetSekolah) => void;
}

export function TargetList({
  targets,
  isLoading,
  error,
  openCreate,
  openEdit,
  setDeletingTarget,
}: TargetListProps) {
  if (isLoading) {
    return (
      <div
        className="space-y-3"
        aria-busy="true"
        aria-label="Memuat daftar target setoran"
      >
        {Array.from({ length: 3 }).map((_, idx) => (
          <Card key={idx} className="border-border shadow-sm">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-5 w-48 rounded" />
                  <div className="flex gap-2">
                    <Skeleton className="h-5 w-24 rounded-full" />
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-5 w-28 rounded-full" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-16 rounded-md" />
                  <Skeleton className="h-8 w-16 rounded-md" />
                </div>
              </div>
              <div className="border-t border-border/60 pt-3 flex items-center justify-between gap-3">
                <div className="flex gap-1.5">
                  {ALL_DAYS.map((d) => (
                    <Skeleton key={d} className="h-6 w-10 rounded-md" />
                  ))}
                </div>
                <Skeleton className="h-4 w-40 rounded" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    const errorMsg = error instanceof Error ? error.message : "Terjadi kesalahan";
    return (
      <div className="p-10 text-center border border-destructive/30 bg-destructive/5 rounded-xl text-sm text-destructive font-medium">
        Gagal memuat target setoran: {errorMsg}
      </div>
    );
  }

  if (targets.length === 0) {
    return (
      <div className="text-center py-14 px-6 border border-dashed border-border rounded-xl bg-muted/20 space-y-3">
        <div className="h-12 w-12 rounded-full bg-muted text-muted-foreground mx-auto flex items-center justify-center">
          <Target className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="font-semibold text-sm text-foreground">Belum ada target</p>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Klik &quot;Tambah Target&quot; untuk membuat target capaian setoran pertama bagi santri.
          </p>
        </div>
        <Button onClick={openCreate} variant="outline" size="sm" className="mt-1 gap-1.5">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Buat Target Pertama
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {targets.map((target) => {
        const parsedDays =
          target.tipe === "HARIAN" ? parseHariAktif(target.hari_aktif) : null;
        const activeDaySet = new Set(
          target.tipe === "HARIAN" ? (parsedDays ?? ALL_DAYS) : []
        );
        const arahLabel =
          target.arah === "MAJU"
            ? "Arah Maju"
            : target.arah === "MUNDUR"
              ? "Arah Mundur"
              : "Arah Bebas";
        const juzLabel =
          target.start_juz != null && target.end_juz != null
            ? `Juz ${target.start_juz} s/d ${target.end_juz}`
            : "Seluruh Juz";

        return (
          <Card
            key={target.id_target}
            className="border border-border shadow-sm bg-card"
          >
            <CardContent className="p-5">
              {/* Top Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-2 min-w-0">
                  <p className="font-semibold text-base text-foreground truncate">
                    {target.nama_target}
                  </p>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {target.kategori && (
                      <Badge
                        variant="secondary"
                        className="rounded-full text-[11px] font-medium px-2.5 py-0.5 text-foreground"
                      >
                        {target.kategori.nama_kategori}
                      </Badge>
                    )}
                    <Badge
                      variant="outline"
                      className="rounded-full text-[11px] font-medium px-2.5 py-0.5 text-muted-foreground"
                    >
                      {TIPE_TARGET_LABELS[target.tipe]}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="rounded-full text-[11px] font-semibold px-2.5 py-0.5 bg-sidebar-accent text-sidebar-accent-foreground border-transparent tabular-nums"
                    >
                      {target.nilai_target} {SATUAN_TARGET_LABELS[target.satuan]} /{" "}
                      {PERIODE_UNIT_LABEL[target.tipe]}
                    </Badge>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(target)}
                    aria-label={`Ubah target ${target.nama_target}`}
                    className="h-8 px-2.5 text-xs gap-1"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Ubah
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeletingTarget(target)}
                    aria-label={`Hapus target ${target.nama_target}`}
                    className="h-8 px-2.5 text-xs gap-1 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus
                  </Button>
                </div>
              </div>

              {/* Bottom Row: Hari Aktif / Jadwal Evaluasi + Arah & Cakupan */}
              <div className="border-t border-border/60 pt-3 mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                {target.tipe === "HARIAN" ? (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-muted-foreground font-medium">
                      Hari Aktif:
                    </span>
                    <div
                      className="flex items-center gap-1 flex-wrap"
                      role="list"
                      aria-label="Hari aktif target"
                    >
                      {ALL_DAYS.map((day) => {
                        const isActive = activeDaySet.has(day);
                        return (
                          <span
                            key={day}
                            role="listitem"
                            className={cn(
                              "inline-flex items-center justify-center rounded-md px-2 py-0.5 text-[11px] border",
                              isActive
                                ? "bg-sidebar-accent text-sidebar-accent-foreground border-primary/30 font-semibold"
                                : "bg-muted/50 text-muted-foreground border-border/70 font-normal"
                            )}
                          >
                            {HARI_LABELS_SHORT[day]}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-muted-foreground font-medium">
                      Jadwal Evaluasi:
                    </span>
                    <span className="inline-flex items-center rounded-md bg-muted/60 border border-border px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                      Akumulasi {TIPE_TARGET_LABELS[target.tipe]} · Bebas Hari Setoran
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-1.5 text-xs text-muted-foreground flex-wrap">
                  <span className="font-medium">Arah &amp; Cakupan:</span>
                  <span className="text-foreground font-medium">
                    {arahLabel} · {juzLabel}
                    {target.daftar_surat ? " · Surah Pilihan" : ""}
                  </span>
                </div>
              </div>

              {target.deskripsi && (
                <p className="text-xs text-muted-foreground mt-2.5 leading-relaxed max-w-[65ch]">
                  {target.deskripsi}
                </p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
