import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { RefreshCw, BookOpen, BarChart3, Users, Printer, Share2 } from "lucide-react";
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
  ProgressChart,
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
  const [activeTab, setActiveTab] = useState<string>("grid");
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

  const handleJumpToJuz = (juz: number) => {
    setSelectedJuz(juz);
    setActiveTab("grid");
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

  const currentSantri = filteredSantriList.find((s) => s.id_santri === selectedSantriId);

  return (
    <div className="w-full space-y-6">
      <div className="space-y-6 print:hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
              Peta Progres Hafalan <Term code="SANTRI" />
            </h3>
            <p className="text-sm text-muted-foreground mt-1 mb-0">
              Pantau capaian 30 Juz &amp; 114 surat Al-Quran serta estimasi proyeksi khatam per <Term code="SANTRI" />.
            </p>
          </div>

          {selectedSantriId && (
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              {summaryData && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleCopySummary()}
                    className="gap-1.5"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Salin Ringkasan
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.print()}
                    className="gap-1.5"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Cetak
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBackfillConfirmOpen(true)}
                disabled={isBackfilling}
                className="gap-1.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isBackfilling ? "animate-spin" : ""}`} />
                Sinkronkan
              </Button>
            </div>
          )}
        </div>

        {/* Filter Bar: Halaqah & Santri */}
        <Card className="border-border shadow-sm">
          <CardContent className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 items-center">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Pilih <Term code="HALAQAH" />
                </label>
                <Select
                  value={selectedHalaqahId}
                  onValueChange={(val) => setSelectedHalaqahId(val)}
                >
                  <SelectTrigger className="h-9 text-xs">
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
              </div>

              <div className="space-y-1.5 sm:col-span-1 md:col-span-2">
                <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" />
                  Pilih <Term code="SANTRI" />
                </label>
                <Select
                  value={selectedSantriId?.toString() || ""}
                  onValueChange={(val) => {
                    setSelectedSantriId(Number(val));
                    setSelectedJuz("ALL");
                  }}
                  disabled={isLoadingSantri || filteredSantriList.length === 0}
                >
                  <SelectTrigger className="h-9 text-xs font-medium">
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
                        {s.nama_santri} {s.nomor_induk_santri ? `(${s.nomor_induk_santri})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {!selectedSantriId ? (
          <Card className="p-12 text-center space-y-3 border-dashed border-border">
            <BookOpen className="h-10 w-10 text-muted-foreground mx-auto opacity-50" />
            <p className="text-sm font-semibold text-muted-foreground">
              Pilih seorang <Term code="SANTRI" /> untuk melihat peta progres hafalannya.
            </p>
          </Card>
        ) : (
          <div className="space-y-6">
            <ProgressOverviewCards
              summaryData={summaryData}
              isLoading={isLoadingSummary}
            />

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <TabsList className="h-9">
                  <TabsTrigger value="grid" className="gap-1.5 text-xs">
                    <BookOpen className="h-3.5 w-3.5" />
                    Peta 114 Surat
                  </TabsTrigger>
                  <TabsTrigger value="charts" className="gap-1.5 text-xs">
                    <BarChart3 className="h-3.5 w-3.5" />
                    Grafik &amp; Peta 30 Juz
                  </TabsTrigger>
                </TabsList>

                {currentSantri && (
                  <div className="text-xs text-muted-foreground hidden sm:block">
                    Santri: <span className="font-semibold text-foreground">{currentSantri.nama_santri}</span>
                  </div>
                )}
              </div>

              <TabsContent value="grid" className="space-y-4 pt-1">
                <Card className="border-border shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Peta Status 114 Surat Al-Quran</CardTitle>
                    <CardDescription className="text-xs">
                      Filter cepat berdasarkan Juz atau status hafalan. Klik kotak surat untuk memperbarui status secara manual.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <QuranProgressGrid
                      suratList={suratList}
                      isLoading={isLoadingSurat}
                      onSelectSurah={handleOpenSurahDetail}
                      juzBreakdown={juzBreakdown}
                      selectedJuz={selectedJuz}
                      onSelectJuz={setSelectedJuz}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="charts" className="space-y-4 pt-1">
                <ProgressChart
                  summaryData={summaryData}
                  juzBreakdown={juzBreakdown}
                  onSelectJuz={handleJumpToJuz}
                />
              </TabsContent>
            </Tabs>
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
