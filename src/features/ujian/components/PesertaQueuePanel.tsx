import { useMemo } from "react";
import { Search, CheckCircle2, AlertTriangle, Circle, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { PesertaItem } from "@/features/setoran/api/ujian-api";

export type QueueStatusFilter = "ALL" | "BELUM_DIUJI" | "PERLU_REMEDIAL" | "LULUS" | "SUSULAN";

interface PesertaQueuePanelProps {
  items: PesertaItem[];
  summary: {
    total_target: number;
    belum_diuji: number;
    lulus: number;
    perlu_remedial: number;
    susulan: number;
    sudah_dinilai: number;
    persentase_selesai: number;
  };
  isLoading: boolean;
  selectedSantriId: number | null;
  onSelectSantri: (item: PesertaItem) => void;
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: QueueStatusFilter;
  onStatusFilterChange: (status: QueueStatusFilter) => void;
  className?: string;
}

const FILTER_OPTIONS: Array<{ value: QueueStatusFilter; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "BELUM_DIUJI", label: "Belum" },
  { value: "PERLU_REMEDIAL", label: "Remedial" },
  { value: "LULUS", label: "Lulus" },
  { value: "SUSULAN", label: "Susulan" },
];

export function PesertaQueuePanel({
  items,
  summary,
  isLoading,
  selectedSantriId,
  onSelectSantri,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  className,
}: PesertaQueuePanelProps) {
  const countsByFilter = useMemo(
    () => ({
      ALL: summary.total_target,
      BELUM_DIUJI: summary.belum_diuji,
      PERLU_REMEDIAL: summary.perlu_remedial,
      LULUS: summary.lulus,
      SUSULAN: summary.susulan,
    }),
    [summary],
  );

  return (
    <div
      className={cn(
        "flex flex-col rounded-xl border border-border bg-card overflow-hidden",
        className,
      )}
    >
      {/* Header & Progress */}
      <div className="p-3.5 border-b border-border space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-foreground">Antrean peserta</span>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {summary.sudah_dinilai}/{summary.total_target} selesai
          </span>
        </div>
        <Progress value={summary.persentase_selesai} className="h-1.5" />
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari nama atau NIS..."
            className="h-8 pl-8 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {FILTER_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onStatusFilterChange(opt.value)}
                className={cn(
                  "px-2 py-1 rounded-md text-[11px] font-medium transition-colors border tabular-nums",
                  active
                    ? "bg-primary/10 text-primary border-primary/30"
                    : "bg-muted/40 text-muted-foreground border-transparent hover:bg-muted",
                )}
              >
                {opt.label} ({countsByFilter[opt.value]})
              </button>
            );
          })}
        </div>
      </div>

      {/* Queue list */}
      <div className="flex-1 overflow-y-auto divide-y divide-border min-h-[240px]">
        {isLoading ? (
          <div className="p-3 space-y-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            Tidak ada peserta yang cocok dengan filter.
          </div>
        ) : (
          items.map((item) => {
            const isSelected = selectedSantriId === item.id_santri;
            return (
              <button
                key={item.id_santri}
                type="button"
                onClick={() => onSelectSantri(item)}
                className={cn(
                  "w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors hover:bg-muted/50",
                  isSelected && "bg-primary/10 hover:bg-primary/10",
                )}
              >
                <div className="min-w-0 flex items-start gap-2">
                  <span className="mt-0.5 shrink-0">
                    {item.status_peserta === "LULUS" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                    ) : item.status_peserta === "PERLU_REMEDIAL" ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 text-muted-foreground/60" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={cn(
                        "text-xs font-medium truncate",
                        isSelected ? "text-foreground font-semibold" : "text-foreground",
                      )}
                    >
                      {item.nama_santri}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {item.nama_halaqah || "Tanpa halaqah"}
                      {item.hasil_terakhir ? ` · ${item.hasil_terakhir.nilai_akhir}` : ""}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  {item.status_peserta === "LULUS" ? (
                    <Badge
                      variant="outline"
                      className="text-[10px] px-1.5 py-0 h-4 border-primary/30 bg-primary/10 text-primary"
                    >
                      Lulus
                    </Badge>
                  ) : item.status_peserta === "PERLU_REMEDIAL" ? (
                    <Badge
                      variant="outline"
                      className="text-[10px] px-1.5 py-0 h-4 border-amber-300 bg-amber-50 text-amber-700"
                    >
                      Remedial
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 text-muted-foreground">
                      Belum
                    </Badge>
                  )}
                  {item.is_susulan && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
                      <Clock className="h-2.5 w-2.5" /> Susulan
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
