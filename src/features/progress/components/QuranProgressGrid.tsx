import { useState, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Search, X } from "lucide-react";
import type { JuzProgressItem, SurahProgressItem, StatusProgress } from "../types";
import {
  filterSurahsByJuzAndStatus,
  getSurahJuzList,
  type StatusFilterValue,
} from "../utils/quranJuzMap";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";

interface QuranProgressGridProps {
  suratList: SurahProgressItem[];
  isLoading?: boolean;
  onSelectSurah?: (surah: SurahProgressItem) => void;
  juzBreakdown?: JuzProgressItem[];
  selectedJuz?: number | "ALL";
  onSelectJuz?: (juz: number | "ALL") => void;
}

const STATUS_STYLES: Record<
  StatusProgress,
  { label: string; symbol: string; bg: string; border: string; text: string; bar: string }
> = {
  BELUM: {
    label: "Belum",
    symbol: "○",
    bg: "bg-card hover:bg-muted/60",
    border: "border-border",
    text: "text-muted-foreground",
    bar: "bg-muted-foreground/30",
  },
  PROSES: {
    label: "Proses",
    symbol: "◐",
    bg: "bg-amber-50 hover:bg-amber-100/70 dark:bg-amber-950/25 dark:hover:bg-amber-950/40",
    border: "border-amber-300 dark:border-amber-800",
    text: "text-amber-900 dark:text-amber-300",
    bar: "bg-amber-600",
  },
  SELESAI: {
    label: "Selesai",
    symbol: "✓",
    bg: "bg-emerald-50 hover:bg-emerald-100/70 dark:bg-emerald-950/25 dark:hover:bg-emerald-950/40",
    border: "border-emerald-300 dark:border-emerald-800",
    text: "text-emerald-900 dark:text-emerald-300",
    bar: "bg-primary",
  },
  LANCAR: {
    label: "Lancar",
    symbol: "★",
    bg: "bg-sky-50 hover:bg-sky-100/70 dark:bg-sky-950/25 dark:hover:bg-sky-950/40",
    border: "border-sky-300 dark:border-sky-800",
    text: "text-sky-900 dark:text-sky-300",
    bar: "bg-sky-600",
  },
};

export function QuranProgressGrid({
  suratList,
  isLoading,
  onSelectSurah,
  juzBreakdown = [],
  selectedJuz: controlledJuz,
  onSelectJuz,
}: QuranProgressGridProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("ALL");
  const [internalJuz, setInternalJuz] = useState<number | "ALL">("ALL");

  const activeJuz = controlledJuz !== undefined ? controlledJuz : internalJuz;
  const setActiveJuz = (juz: number | "ALL") => {
    if (onSelectJuz) onSelectJuz(juz);
    else setInternalJuz(juz);
  };

  const juzScopedSurats = useMemo(
    () => filterSurahsByJuzAndStatus(suratList, { juz: activeJuz }),
    [suratList, activeJuz]
  );

  const filteredSurat = useMemo(
    () =>
      filterSurahsByJuzAndStatus(suratList, {
        juz: activeJuz,
        status: statusFilter,
        search,
      }),
    [suratList, activeJuz, statusFilter, search]
  );

  const activeJuzStats = useMemo(() => {
    if (activeJuz === "ALL") return null;
    const found = juzBreakdown.find((j) => j.juz === activeJuz);
    if (found) return found;
    const selesai = juzScopedSurats.filter(
      (s) => s.status === "SELESAI" || s.status === "LANCAR"
    ).length;
    const proses = juzScopedSurats.filter((s) => s.status === "PROSES").length;
    const belum = Math.max(0, juzScopedSurats.length - selesai - proses);
    const avg =
      juzScopedSurats.length > 0
        ? Math.round(
            juzScopedSurats.reduce((acc, s) => acc + (s.persentase || 0), 0) /
              juzScopedSurats.length
          )
        : 0;
    return {
      juz: activeJuz,
      status: selesai === juzScopedSurats.length && juzScopedSurats.length > 0 ? "SELESAI" : selesai > 0 || proses > 0 ? "PROSES" : "BELUM",
      persentase: avg,
      total_surat: juzScopedSurats.length,
      total_surat_selesai: selesai,
      total_surat_proses: proses,
      total_surat_belum: belum,
    } satisfies JuzProgressItem;
  }, [activeJuz, juzBreakdown, juzScopedSurats]);

  const countByStatus = (st: StatusFilterValue) => {
    if (st === "ALL") return juzScopedSurats.length;
    if (st === "TUNTAS") {
      return juzScopedSurats.filter((s) => s.status === "SELESAI" || s.status === "LANCAR").length;
    }
    return juzScopedSurats.filter((s) => s.status === st).length;
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
        {Array.from({ length: 24 }).map((_, i) => (
          <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Quick 30-Juz Filter Strip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground">Filter Cepat per Juz</p>
          {activeJuz !== "ALL" && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs px-2"
              onClick={() => setActiveJuz("ALL")}
            >
              <X className="h-3 w-3 mr-1" /> Reset Juz
            </Button>
          )}
        </div>
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Filter surat berdasarkan juz"
        >
          <button
            type="button"
            onClick={() => setActiveJuz("ALL")}
            aria-pressed={activeJuz === "ALL"}
            className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
              activeJuz === "ALL"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-foreground border-border hover:bg-muted"
            }`}
          >
            Semua
          </button>
          {Array.from({ length: 30 }, (_, i) => i + 1).map((juzNum) => {
            const meta = juzBreakdown.find((j) => j.juz === juzNum);
            const isSelected = activeJuz === juzNum;
            const statusSymbol =
              meta?.status === "SELESAI" ? "✓" : meta?.status === "PROSES" ? "◐" : "";
            return (
              <button
                key={juzNum}
                type="button"
                onClick={() => setActiveJuz(juzNum)}
                aria-pressed={isSelected}
                aria-label={`Juz ${juzNum}${meta ? `, ${meta.status.toLowerCase()} ${meta.persentase}%` : ""}`}
                className={`h-7 min-w-[36px] px-1.5 rounded-md border text-xs font-medium tabular-nums transition-colors cursor-pointer inline-flex items-center justify-center gap-0.5 ${
                  isSelected
                    ? "bg-primary text-primary-foreground border-primary"
                    : meta?.status === "SELESAI"
                    ? "bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-300 hover:border-primary/60"
                    : meta?.status === "PROSES"
                    ? "bg-amber-50 border-amber-300 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-300 hover:border-primary/60"
                    : "bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <span>{juzNum}</span>
                {statusSymbol && <span className="text-[10px]" aria-hidden="true">{statusSymbol}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ringkasan Juz Terpilih */}
      {activeJuzStats && (
        <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-sm text-foreground">
              Ringkasan Juz {activeJuzStats.juz}
            </span>
            <Badge variant={activeJuzStats.status === "SELESAI" ? "default" : "secondary"}>
              {activeJuzStats.status === "SELESAI"
                ? "✓ Selesai"
                : activeJuzStats.status === "PROSES"
                ? "◐ Dalam Proses"
                : "○ Belum Dimulai"}
            </Badge>
            <span className="text-muted-foreground tabular-nums">
              {activeJuzStats.total_surat_selesai} tuntas · {activeJuzStats.total_surat_proses} proses · {activeJuzStats.total_surat_belum} belum
            </span>
          </div>
          <span className="font-bold text-foreground tabular-nums">
            {activeJuzStats.persentase}% capaian
          </span>
        </div>
      )}

      {/* Search & Status Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Cari nomor atau nama surat..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Cari nomor atau nama surat"
            className="pl-8 h-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-muted p-1 rounded-lg">
          {(
            [
              { key: "ALL", label: "Semua" },
              { key: "TUNTAS", label: "Selesai/Lancar" },
              { key: "PROSES", label: "Proses" },
              { key: "BELUM", label: "Belum" },
            ] as const
          ).map((tab) => (
            <Button
              key={tab.key}
              variant={statusFilter === tab.key ? "default" : "ghost"}
              size="sm"
              className="h-7 text-xs px-2.5 tabular-nums"
              onClick={() => setStatusFilter(tab.key)}
            >
              {tab.label} ({countByStatus(tab.key)})
            </Button>
          ))}
        </div>
      </div>

      {/* Grid of Surahs */}
      {filteredSurat.length === 0 ? (
        <div className="p-8 border border-dashed border-border rounded-lg text-center text-xs text-muted-foreground">
          Tidak ada surat yang cocok dengan filter atau kata kunci pencarian.
        </div>
      ) : (
        <TooltipProvider delayDuration={150}>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {filteredSurat.map((surah) => {
              const style = STATUS_STYLES[surah.status] || STATUS_STYLES.BELUM;
              const juzList = getSurahJuzList(surah.id_surat, surah.juz_list);

              return (
                <Tooltip key={surah.id_surat}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => onSelectSurah?.(surah)}
                      className={`p-3 rounded-lg border text-left transition-colors ${style.bg} ${style.border} hover:border-primary/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50`}
                    >
                      <div className="flex items-center justify-between mb-1.5 gap-1">
                        <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                          #{surah.id_surat}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border border-current/20 ${style.text}`}
                        >
                          <span aria-hidden="true">{style.symbol}</span> {style.label}
                        </span>
                      </div>

                      <div className="font-semibold text-xs text-foreground truncate" title={surah.nama_latin}>
                        {surah.nama_latin}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-1 tabular-nums">
                        <span>Juz {juzList.length > 1 ? `${juzList[0]}-${juzList[juzList.length - 1]}` : juzList[0] ?? "-"}</span>
                        <span className="font-semibold text-foreground">{Math.round(surah.persentase)}%</span>
                      </div>

                      <div className="w-full h-1 bg-muted rounded-full overflow-hidden mt-1.5">
                        <div
                          className={`h-full transition-all ${style.bar}`}
                          style={{ width: `${Math.min(100, Math.max(0, surah.persentase))}%` }}
                        />
                      </div>
                    </button>
                  </TooltipTrigger>

                  <TooltipContent side="top" className="max-w-xs p-3 text-xs space-y-2">
                    <div className="border-b border-border pb-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm">
                          {surah.id_surat}. {surah.nama_latin}
                        </span>
                        <span className="text-sm font-semibold">{surah.nama_surat}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {surah.arti} · {surah.tempat_turun} · {surah.jumlah_ayat} ayat
                      </p>
                    </div>

                    <div className="space-y-1 text-[11px]">
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">Juz:</span>
                        <span className="font-semibold tabular-nums">{juzList.join(", ")}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">Status:</span>
                        <span className="font-semibold">{style.label} ({Math.round(surah.persentase)}%)</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">Ayat Terakhir:</span>
                        <span className="font-semibold">
                          {surah.ayat_terakhir ? `Ayat ${surah.ayat_terakhir}` : "Belum mulai"}
                        </span>
                      </div>
                      {surah.halaman_terakhir && (
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">Halaman Terakhir:</span>
                          <span className="font-semibold tabular-nums">Hal. {surah.halaman_terakhir}</span>
                        </div>
                      )}
                      {surah.last_setoran && (
                        <div className="flex justify-between pt-1 border-t border-border text-[10px] text-muted-foreground">
                          <span>Setoran:</span>
                          <span>
                            {format(new Date(surah.last_setoran), "dd MMM yyyy", { locale: idLocale })}
                          </span>
                        </div>
                      )}
                    </div>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </TooltipProvider>
      )}
    </div>
  );
}
