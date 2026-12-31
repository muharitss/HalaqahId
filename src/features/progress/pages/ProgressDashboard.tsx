import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RefreshCw, BookOpen } from "lucide-react";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";

import { santriService } from "@/features/santri";
import { halaqahManagementService } from "@/features/halaqah/api/halaqahManagementService";
import {
  useSantriProgressList,
  useSantriProgressSummary,
} from "../api/queries/useProgressQueries";
import { useProgressMutations } from "../api/mutations/useProgressMutations";
import {
  ProgressOverviewCards,
  QuranProgressGrid,
  UpdateSurahProgressModal,
  ProgressPrintSummary,
} from "../components";
import {
  buildClientJuzBreakdown,
  buildShareableProgressSummary,
} from "../utils/quranJuzMap";
import type { SurahProgressItem } from "../types";

export function ProgressDashboard() {
  const { activeSekolah } = useAuth();
  const labelHalaqah = useTerminology("HALAQAH");
  const labelSantri = useTerminology("SANTRI");
  const [selectedHalaqahId, setSelectedHalaqahId] = useState<string>("ALL");
  const [selectedSantriId, setSelectedSantriId] = useState<number | undefined>(undefined);
  const [selectedSurah, setSelectedSurah] = useState<SurahProgressItem | null>(null);
  const [selectedJuz, setSelectedJuz] = useState<number | "ALL">("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [backfillConfirmOpen, setBackfillConfirmOpen] = useState(false);
  const [isBackfilling, setIsBackfilling] = useState(false);

  useEffect(() => {
    setSelectedHalaqahId("ALL");
    setSelectedSantriId(undefined);
    setSelectedSurah(null);
    setSelectedJuz("ALL");
    setModalOpen(false);
  }, [activeSekolah?.id_sekolah]);

  const { data: halaqahList = [] } = useQuery({
    queryKey: ["halaqah", "list"],
    queryFn: () => halaqahManagementService.getAllHalaqah(),
  });

  const { data: rawSantriList = [], isLoading: isLoadingSantri } = useQuery({
    queryKey: ["santri", "all"],
    queryFn: () => santriService.getAll(),
  });

  const filteredSantriList = useMemo(() => {
    if (selectedHalaqahId === "ALL") return rawSantriList;
    return rawSantriList.filter(
      (s) => s.id_halaqah?.toString() === selectedHalaqahId
    );
  }, [rawSantriList, selectedHalaqahId]);

  useEffect(() => {
    if (filteredSantriList.length > 0) {
      if (!selectedSantriId || !filteredSantriList.some((s) => s.id_santri === selectedSantriId)) {
        setSelectedSantriId(filteredSantriList[0].id_santri);
        setSelectedJuz("ALL");
      }
    } else {
      setSelectedSantriId(undefined);
    }
  }, [filteredSantriList, selectedSantriId]);

  const { data: summaryData = null, isLoading: isLoadingSummary } =
    useSantriProgressSummary(selectedSantriId);
  const { data: suratList = [], isLoading: isLoadingSurat } =
    useSantriProgressList(selectedSantriId);

  const { backfillMutation } = useProgressMutations(selectedSantriId);

  const juzBreakdown = useMemo(() => {
    if (summaryData?.summary.juz_breakdown && summaryData.summary.juz_breakdown.length === 30) {
      return summaryData.summary.juz_breakdown;
    }
    return buildClientJuzBreakdown(suratList, summaryData?.summary.daftar_juz_selesai || []);
  }, [summaryData, suratList]);

  const handleOpenSurahDetail = (surah: SurahProgressItem) => {
    setSelectedSurah(surah);
    setModalOpen(true);
  };

  const handleCopySummary = async () => {
    if (!summaryData) return;
    const text = buildShareableProgressSummary(summaryData, activeSekolah?.nama_sekolah);
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Ringkasan progres berhasil disalin ke clipboard");
    } catch {
      toast.error("Tidak dapat menyalin ringkasan secara otomatis");
    }
  };

  const handleBackfill = async () => {
    if (!selectedSantriId) return;
    setIsBackfilling(true);
    try {
      const res = await backfillMutation.mutateAsync();
      const updated = res.data?.total_surat_updated ?? 0;
      toast.success(
        `Sinkronisasi berhasil! ${updated} status surat telah diperbarui dari riwayat setoran.`
      );
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal melakukan sinkronisasi"));
    } finally {
      setIsBackfilling(false);
      setBackfillConfirmOpen(false);
    }
  };

  return (
    <div className="w-full space-y-5">
      <div className="space-y-5 print:hidden">
        {/* Header with inline Halaqah & Santri selectors matching FigCraft Page 03 */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-3 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#09090B] dark:text-foreground">
              Peta Progres Al-Qur&rsquo;an
            </h1>

            <div className="flex flex-wrap items-center gap-2.5">
              <Select
                value={selectedHalaqahId}
                onValueChange={(val) => setSelectedHalaqahId(val)}
              >
                <SelectTrigger
                  aria-label={`Pilih ${labelHalaqah}`}
                  className="h-9 w-auto min-w-[160px] rounded-lg bg-white dark:bg-card border-[#E4E4E7] dark:border-border text-xs font-medium text-[#09090B] dark:text-foreground"
                >
                  <SelectValue placeholder={`Semua ${labelHalaqah}`} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua {labelHalaqah}</SelectItem>
                  {halaqahList.map((h) => (
                    <SelectItem key={h.id_halaqah} value={h.id_halaqah.toString()}>
                      {h.name_halaqah}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={selectedSantriId?.toString() || ""}
                onValueChange={(val) => {
                  setSelectedSantriId(Number(val));
                  setSelectedJuz("ALL");
                }}
                disabled={isLoadingSantri || filteredSantriList.length === 0}
              >
                <SelectTrigger
                  aria-label={`Pilih ${labelSantri}`}
                  className="h-9 w-auto min-w-[210px] rounded-lg bg-white dark:bg-card border-[#E4E4E7] dark:border-border text-xs font-semibold text-[#09090B] dark:text-foreground"
                >
                  <SelectValue
                    placeholder={
                      isLoadingSantri
                        ? `Memuat data ${labelSantri.toLowerCase()}...`
                        : `Pilih ${labelSantri}`
                    }
                  />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {filteredSantriList.map((s) => (
                    <SelectItem key={s.id_santri} value={s.id_santri.toString()}>
                      {s.nama_santri}
                      {s.nomor_induk_santri ? ` (${s.nomor_induk_santri})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedSantriId && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {summaryData && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleCopySummary()}
                    className="h-9 rounded-lg bg-white dark:bg-card border-[#E4E4E7] dark:border-border text-xs font-medium text-[#09090B] dark:text-foreground"
                  >
                    Salin Ringkasan
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.print()}
                    className="h-9 rounded-lg bg-white dark:bg-card border-[#E4E4E7] dark:border-border text-xs font-medium text-[#09090B] dark:text-foreground"
                  >
                    Cetak A4
                  </Button>
                </>
              )}
              <Button
                size="sm"
                onClick={() => setBackfillConfirmOpen(true)}
                disabled={isBackfilling}
                className="h-9 rounded-lg bg-[#336400] hover:bg-[#285000] text-white text-xs font-semibold gap-1.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isBackfilling ? "animate-spin" : ""}`} />
                Sinkronkan
              </Button>
            </div>
          )}
        </div>

        {!selectedSantriId ? (
          <div className="rounded-xl border border-dashed border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-12 text-center space-y-3">
            <BookOpen className="h-10 w-10 text-[#52525B] mx-auto opacity-50" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#52525B] dark:text-muted-foreground">
              Pilih seorang <Term code="SANTRI" /> untuk melihat peta progres hafalannya.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <ProgressOverviewCards
              summaryData={summaryData}
              isLoading={isLoadingSummary}
            />

            <QuranProgressGrid
              suratList={suratList}
              isLoading={isLoadingSurat}
              onSelectSurah={handleOpenSurahDetail}
              juzBreakdown={juzBreakdown}
              selectedJuz={selectedJuz}
              onSelectJuz={setSelectedJuz}
            />
          </div>
        )}
      </div>

      {/* Print-only A4 Summary */}
      {summaryData && (
        <ProgressPrintSummary
          summaryData={summaryData}
          juzBreakdown={juzBreakdown}
          sekolahName={activeSekolah?.nama_sekolah}
        />
      )}

      <UpdateSurahProgressModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        surah={selectedSurah}
        santriId={selectedSantriId}
      />

      <AlertDialog
        open={backfillConfirmOpen}
        onOpenChange={setBackfillConfirmOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sinkronkan Riwayat Setoran?</AlertDialogTitle>
            <AlertDialogDescription>
              Sistem akan memindai seluruh data setoran historis santri ini dan menghitung ulang status ketuntasan tiap surat secara otomatis.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBackfilling}>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#336400] hover:bg-[#285000] text-white"
              onClick={(e) => {
                e.preventDefault();
                void handleBackfill();
              }}
              disabled={isBackfilling}
            >
              {isBackfilling ? "Memproses..." : "Sinkronkan Sekarang"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default ProgressDashboard;
