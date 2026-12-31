import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Search } from "lucide-react";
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

const ARABIC_FONT_STYLE = { fontFamily: "'Scheherazade New', 'Amiri', serif" };

const STATUS_META: Record<
  StatusProgress,
  {
    label: string;
    symbol: string;
    card: string;
    text: string;
    bar: string;
  }
> = {
  BELUM: {
    label: "Belum",
    symbol: "○",
    card: "bg-[#FAFAFA] dark:bg-muted/30 border-[#E4E4E7] dark:border-border hover:border-[#52525B]",
    text: "text-[#52525B] dark:text-muted-foreground",
    bar: "bg-transparent",
  },
  PROSES: {
    label: "Proses",
    symbol: "◐",
    card: "bg-[#FFFBEB] dark:bg-amber-950/20 border-[#D97706] hover:border-[#92400E]",
    text: "text-[#92400E] dark:text-amber-300",
    bar: "bg-[#D97706]",
  },
  SELESAI: {
    label: "Selesai",
    symbol: "✓",
    card: "bg-white dark:bg-card border-[#E4E4E7] dark:border-border hover:border-[#5EA500]",
    text: "text-[#336400] dark:text-[#7ccf00]",
    bar: "bg-[#5EA500]",
  },
  LANCAR: {
    label: "Lancar",
    symbol: "✓",
    card: "bg-white dark:bg-card border-[#E4E4E7] dark:border-border hover:border-[#5EA500]",
    text: "text-[#336400] dark:text-[#7ccf00]",
    bar: "bg-[#5EA500]",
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

  const juzCounts = useMemo(() => {
    let selesai = 0;
    let proses = 0;
    let belum = 0;
    for (let j = 1; j <= 30; j++) {
      const meta = juzBreakdown.find((item) => item.juz === j);
      if (meta?.status === "SELESAI") selesai++;
      else if (meta?.status === "PROSES") proses++;
      else belum++;
    }
    return { selesai, proses, belum };
  }, [juzBreakdown]);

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
      status:
        selesai === juzScopedSurats.length && juzScopedSurats.length > 0
          ? "SELESAI"
          : selesai > 0 || proses > 0
          ? "PROSES"
          : "BELUM",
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
      return juzScopedSurats.filter(
        (s) => s.status === "SELESAI" || s.status === "LANCAR"
      ).length;
    }
    return juzScopedSurats.filter((s) => s.status === st).length;
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-52 bg-[#F4F4F5] dark:bg-muted animate-pulse rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-24 bg-[#F4F4F5] dark:bg-muted animate-pulse rounded-xl"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Card 1: Interactive 3x10 Matrix */}
      <section className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#09090B] dark:text-foreground">
            Peta 30 Juz (Klik Juz untuk filter)
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold tabular-nums">
            <span className="text-[#336400] dark:text-[#7ccf00]">
              ✓ Selesai ({juzCounts.selesai})
            </span>
            <span className="text-[#92400E] dark:text-amber-300">
              ◐ Proses ({juzCounts.proses})
            </span>
            <span className="text-[#52525B] dark:text-muted-foreground">
              ○ Belum ({juzCounts.belum})
            </span>
            {activeJuz !== "ALL" && (
              <button
                type="button"
                onClick={() => setActiveJuz("ALL")}
                className="rounded-full border border-[#E4E4E7] bg-[#F4F4F5] px-2.5 py-0.5 text-[11px] font-semibold text-[#09090B] hover:bg-[#E4E4E7] transition-colors cursor-pointer"
              >
                Semua Juz
              </button>
            )}
          </div>
        </div>

        <div
          className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-10 gap-2"
          role="group"
          aria-label="Matriks filter 30 Juz"
        >
          {Array.from({ length: 30 }, (_, i) => i + 1).map((juzNum) => {
            const meta = juzBreakdown.find((j) => j.juz === juzNum);
            const isSelected = activeJuz === juzNum;
            const status = meta?.status || "BELUM";
            const pct = meta ? Math.round(meta.persentase) : 0;
            const symbol =
              status === "SELESAI" ? "✓" : status === "PROSES" ? "◐" : "○";

            const cellClass = isSelected
              ? "bg-white dark:bg-card border-2 border-[#336400] text-[#09090B] dark:text-foreground"
              : status === "SELESAI"
              ? "bg-[#E2F6D4] border border-[#5EA500] text-[#336400] hover:border-[#336400]"
              : status === "PROSES"
              ? "bg-[#FEF3C7] border border-[#D97706] text-[#92400E] hover:border-[#92400E]"
              : "bg-[#FAFAFA] dark:bg-muted/30 border border-[#E4E4E7] dark:border-border text-[#52525B] dark:text-muted-foreground hover:border-[#52525B]";

            const barClass =
              status === "SELESAI"
                ? "bg-[#5EA500]"
                : status === "PROSES"
                ? "bg-[#D97706]"
                : "bg-transparent";

            return (
              <button
                key={juzNum}
                type="button"
                onClick={() => setActiveJuz(isSelected ? "ALL" : juzNum)}
                aria-pressed={isSelected}
                aria-label={`Juz ${juzNum}, ${status.toLowerCase()} ${pct}%`}
                className={`rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EA500]/50 ${cellClass}`}
              >
                <div className="text-xs font-bold leading-tight">
                  Juz {juzNum}
                </div>
                <div
                  className={`text-[11px] font-semibold mt-1 leading-none ${
                    isSelected
                      ? status === "PROSES"
                        ? "text-[#92400E]"
                        : status === "SELESAI"
                        ? "text-[#336400]"
                        : "text-[#52525B]"
                      : ""
                  }`}
                >
                  <span aria-hidden="true">{symbol}</span> {pct}%
                </div>
                <div
                  className="w-full h-1 rounded-full bg-black/5 dark:bg-white/10 overflow-hidden mt-2"
                  aria-hidden="true"
                >
                  <div
                    className={`h-full rounded-full ${barClass}`}
                    style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bar 2: Active Juz Summary + Segmented Status Filter + Search */}
      <div className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <p className="text-sm font-bold text-[#09090B] dark:text-foreground tabular-nums">
          {activeJuz === "ALL"
            ? "Semua Juz (1–30)"
            : `Juz ${activeJuz}${activeJuz === 30 ? " · Juz 'Amma" : ""}`}
          {" · "}
          {juzScopedSurats.length} Surah
          {activeJuzStats ? ` (${Math.round(activeJuzStats.persentase)}%)` : ""}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F4F4F5] dark:bg-muted p-1"
            role="group"
            aria-label="Filter status surat"
          >
            {(
              [
                { key: "ALL", label: "Semua", cls: "text-[#09090B]" },
                { key: "TUNTAS", label: "✓ Selesai", cls: "text-[#336400]" },
                { key: "PROSES", label: "◐ Proses", cls: "text-[#92400E]" },
                { key: "BELUM", label: "○ Belum", cls: "text-[#52525B]" },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  aria-pressed={active}
                  className={`h-7 px-2.5 rounded-md text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                    active
                      ? "bg-[#09090B] text-white dark:bg-foreground dark:text-background"
                      : `${tab.cls} hover:bg-white/70 dark:hover:bg-card`
                  }`}
                >
                  {tab.label} ({countByStatus(tab.key)})
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-44">
            <Search
              className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#52525B]"
              aria-hidden="true"
            />
            <Input
              placeholder="Cari surah..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari nomor atau nama surat"
              className="pl-8 h-8 text-xs rounded-lg border-[#E4E4E7] dark:border-border bg-white dark:bg-card"
            />
          </div>
        </div>
      </div>

      {/* Grid 3: 4-Column Latin & Arabic Surah Cards */}
      {filteredSurat.length === 0 ? (
        <div className="p-8 border border-dashed border-[#E4E4E7] dark:border-border bg-white dark:bg-card rounded-xl text-center text-xs text-[#52525B] dark:text-muted-foreground">
          Tidak ada surat yang cocok dengan filter atau kata kunci pencarian.
        </div>
      ) : (
        <TooltipProvider delayDuration={150}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {filteredSurat.map((surah) => {
              const meta = STATUS_META[surah.status] || STATUS_META.BELUM;
              const juzList = getSurahJuzList(surah.id_surat, surah.juz_list);
              const ayatText =
                surah.status === "PROSES" && surah.ayat_terakhir
                  ? `${surah.ayat_terakhir}/${surah.jumlah_ayat} ayat`
                  : `${surah.jumlah_ayat} ayat`;
              const pct = Math.min(100, Math.max(0, Math.round(surah.persentase)));

              return (
                <Tooltip key={surah.id_surat}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => onSelectSurah?.(surah)}
                      className={`rounded-xl border p-4 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EA500]/50 ${meta.card}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-bold text-[#09090B] dark:text-foreground truncate tabular-nums">
                          {surah.id_surat} · {surah.nama_latin}
                        </span>
                        <span
                          dir="rtl"
                          style={ARABIC_FONT_STYLE}
                          className={`text-lg font-bold leading-none shrink-0 ${meta.text}`}
                        >
                          {surah.nama_surat}
                        </span>
                      </div>

                      <p className={`text-xs font-medium mt-2 tabular-nums ${meta.text}`}>
                        {ayatText} · <span aria-hidden="true">{meta.symbol}</span>{" "}
                        {meta.label}
                      </p>

                      <div
                        className="w-full h-1.5 rounded-full bg-[#F4F4F5] dark:bg-muted overflow-hidden mt-3"
                        aria-hidden="true"
                      >
                        <div
                          className={`h-full rounded-full transition-all ${meta.bar}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  </TooltipTrigger>

                  <TooltipContent side="top" className="max-w-xs p-3 text-xs space-y-2">
                    <div className="border-b border-border pb-1.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-bold text-sm">
                          {surah.id_surat}. {surah.nama_latin}
                        </span>
                        <span
                          dir="rtl"
                          style={ARABIC_FONT_STYLE}
                          className="text-base font-bold"
                        >
                          {surah.nama_surat}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {surah.arti} · {surah.tempat_turun} · {surah.jumlah_ayat} ayat
                      </p>
                    </div>

                    <div className="space-y-1 text-[11px]">
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">Juz:</span>
                        <span className="font-semibold tabular-nums">
                          {juzList.join(", ")}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">Status:</span>
                        <span className="font-semibold tabular-nums">
                          {meta.symbol} {meta.label} ({pct}%)
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">Ayat Terakhir:</span>
                        <span className="font-semibold tabular-nums">
                          {surah.ayat_terakhir
                            ? `Ayat ${surah.ayat_terakhir}`
                            : "Belum mulai"}
                        </span>
                      </div>
                      {surah.halaman_terakhir && (
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">
                            Halaman Terakhir:
                          </span>
                          <span className="font-semibold tabular-nums">
                            Hal. {surah.halaman_terakhir}
                          </span>
                        </div>
                      )}
                      {surah.last_setoran && (
                        <div className="flex justify-between pt-1 border-t border-border text-[10px] text-muted-foreground">
                          <span>Setoran:</span>
                          <span>
                            {format(new Date(surah.last_setoran), "dd MMM yyyy", {
                              locale: idLocale,
                            })}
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
