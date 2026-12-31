import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  FileSpreadsheet,
  Sparkles,
  Layers,
  Send,
  Eye,
  Loader2,
  CheckCircle2,
  FileDown,
  Search,
  Download,
  Users,
  Clock,
  Award,
  AlertCircle,
} from "lucide-react";
import {
  evaluasiService,
  type RaporItem,
  type RaporOverviewItem,
} from "../api/evaluasiService";
import { akademikService } from "@/features/akademik";
import { santriService } from "@/features/santri/api/services/santriService";
import { halaqahManagementService } from "@/features/halaqah/api/halaqahManagementService";
import {
  SubscriptionPaywallBanner,
  extractSubscriptionError,
} from "@/components/custom/SubscriptionPaywallBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";
import { useProfilSekolah } from "@/features/sekolah/hooks/useProfilSekolah";
import { downloadBlob, sanitizeFilenameSegment } from "@/utils/download";
import { preloadLogoDataUrl } from "@/utils/pdf-logo";

const OVERVIEW_PAGE_SIZE = 15;
const PREDIKAT_KEYS = ["A", "B", "C", "D", "E"] as const;

export default function RaporPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { sekolah } = useProfilSekolah();
  const isKepala = user?.role ? isKepalaRole(user.role) : false;

  const [activeTab, setActiveTab] = useState<string>(isKepala ? "overview" : "santri");
  const [exportingRaporId, setExportingRaporId] = useState<number | null>(null);
  const [isExportingCsv, setIsExportingCsv] = useState(false);

  // Overview state
  const [ovTahunAjaran, setOvTahunAjaran] = useState<string>("ALL");
  const [ovSemester, setOvSemester] = useState<string>("ALL");
  const [ovHalaqah, setOvHalaqah] = useState<string>("ALL");
  const [ovStatus, setOvStatus] = useState<string>("ALL");
  const [ovSearch, setOvSearch] = useState<string>("");
  const [ovDebouncedSearch, setOvDebouncedSearch] = useState<string>("");
  const [ovPage, setOvPage] = useState<number>(1);
  const [selectedDraftIds, setSelectedDraftIds] = useState<number[]>([]);

  // Batch publish dialog state
  const [batchPublishMode, setBatchPublishMode] = useState<"selected" | "filtered" | null>(null);
  const [batchCatatanWali, setBatchCatatanWali] = useState<string>("");
  const [overwriteCatatanWali, setOverwriteCatatanWali] = useState<boolean>(false);

  // Single Santri tab state
  const [selectedSantriId, setSelectedSantriId] = useState<string>("");
  const [genDialogOpen, setGenDialogOpen] = useState(false);
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [detailRapor, setDetailRapor] = useState<RaporItem | null>(null);
  const [publishDialog, setPublishDialog] = useState<RaporItem | null>(null);
  const [catatanWali, setCatatanWali] = useState("");

  const [genForm, setGenForm] = useState({
    id_tahun_ajaran: "",
    id_semester: "",
    judul: "",
    periode_awal: "",
    periode_akhir: "",
    catatan_muhafiz: "",
  });

  const [batchForm, setBatchForm] = useState({
    id_halaqah: "",
    id_tahun_ajaran: "",
    id_semester: "",
    judul: "",
    periode_awal: "",
    periode_akhir: "",
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setOvDebouncedSearch(ovSearch.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [ovSearch]);

  const { data: santriList = [] } = useQuery({
    queryKey: ["santri-list-all"],
    queryFn: () => santriService.getAll(),
  });

  const activeSantriId = selectedSantriId
    ? Number(selectedSantriId)
    : santriList[0]?.id_santri;

  const { data: tahunList = [] } = useQuery({
    queryKey: ["kurikulum-tahun-ajaran"],
    queryFn: async () => (await akademikService.getTahunAjaranList()).data || [],
  });

  const { data: ovSemesters = [] } = useQuery({
    queryKey: ["kurikulum-semesters", ovTahunAjaran],
    queryFn: async () =>
      (await akademikService.getSemesters(Number(ovTahunAjaran))).data || [],
    enabled: ovTahunAjaran !== "ALL",
  });

  const { data: genSemesters = [] } = useQuery({
    queryKey: ["kurikulum-semesters", genForm.id_tahun_ajaran],
    queryFn: async () =>
      (await akademikService.getSemesters(Number(genForm.id_tahun_ajaran))).data || [],
    enabled: Boolean(genForm.id_tahun_ajaran),
  });

  const { data: batchSemesters = [] } = useQuery({
    queryKey: ["kurikulum-semesters", batchForm.id_tahun_ajaran],
    queryFn: async () =>
      (await akademikService.getSemesters(Number(batchForm.id_tahun_ajaran))).data || [],
    enabled: Boolean(batchForm.id_tahun_ajaran),
  });

  const { data: halaqahList = [] } = useQuery({
    queryKey: ["halaqah-all"],
    queryFn: () => halaqahManagementService.getAllHalaqah(),
    enabled: isKepala,
  });

  const overviewFilterParams = useMemo(
    () => ({
      ...(ovTahunAjaran !== "ALL" ? { id_tahun_ajaran: Number(ovTahunAjaran) } : {}),
      ...(ovSemester !== "ALL" ? { id_semester: Number(ovSemester) } : {}),
      ...(ovHalaqah !== "ALL" ? { id_halaqah: Number(ovHalaqah) } : {}),
      ...(ovStatus !== "ALL"
        ? { status: ovStatus as "DRAFT" | "PUBLISHED" | "ARSIP" }
        : {}),
      ...(ovDebouncedSearch ? { search: ovDebouncedSearch } : {}),
    }),
    [ovTahunAjaran, ovSemester, ovHalaqah, ovStatus, ovDebouncedSearch]
  );

  const {
    data: overviewRes,
    isLoading: loadingOverview,
    error: overviewError,
    refetch: refetchOverview,
  } = useQuery({
    queryKey: ["rapor-overview", ovPage, overviewFilterParams],
    queryFn: () =>
      evaluasiService.getRaporOverview({
        page: ovPage,
        limit: OVERVIEW_PAGE_SIZE,
        ...overviewFilterParams,
      }),
    retry: false,
  });

  const overviewItems: RaporOverviewItem[] = overviewRes?.data || [];
  const overviewSummary = overviewRes?.summary;
  const overviewTotalPages = Math.max(1, overviewRes?.pagination?.totalPages ?? 1);

  const visibleDraftIds = useMemo(
    () =>
      overviewItems
        .filter((item) => !item.is_published && item.status === "DRAFT")
        .map((item) => item.id_rapor),
    [overviewItems]
  );

  const allVisibleDraftsSelected =
    visibleDraftIds.length > 0 &&
    visibleDraftIds.every((id) => selectedDraftIds.includes(id));

  const toggleDraftSelection = (id: number, checked: boolean) => {
    setSelectedDraftIds((prev) => {
      if (checked) return prev.includes(id) ? prev : [...prev, id];
      return prev.filter((item) => item !== id);
    });
  };

  const toggleAllVisibleDrafts = (checked: boolean) => {
    setSelectedDraftIds((prev) => {
      if (checked) {
        return Array.from(new Set([...prev, ...visibleDraftIds]));
      }
      return prev.filter((id) => !visibleDraftIds.includes(id));
    });
  };

  const {
    data: raporList = [],
    isLoading: loadingRapor,
    error: raporError,
  } = useQuery({
    queryKey: ["rapor-santri", activeSantriId],
    queryFn: () => evaluasiService.getSantriRaporList(activeSantriId!),
    enabled: Boolean(activeSantriId),
    retry: false,
  });

  const paywallInfo = extractSubscriptionError(overviewError || raporError);

  const invalidateRaporQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ["rapor-overview"] });
    void queryClient.invalidateQueries({ queryKey: ["rapor-santri"] });
  };

  const generateMutation = useMutation({
    mutationFn: () => {
      if (!activeSantriId) throw new Error("Santri belum dipilih");
      const hasSemester = Boolean(genForm.id_semester);
      const hasRange = Boolean(genForm.periode_awal && genForm.periode_akhir);
      if (!hasSemester && !hasRange) {
        throw new Error("Pilih Semester atau isi Periode Awal dan Periode Akhir");
      }
      if (!hasSemester && genForm.periode_awal > genForm.periode_akhir) {
        throw new Error("Periode awal tidak boleh lebih besar dari periode akhir");
      }
      return evaluasiService.generateRapor(activeSantriId, {
        ...(genForm.id_tahun_ajaran ? { id_tahun_ajaran: Number(genForm.id_tahun_ajaran) } : {}),
        ...(genForm.id_semester ? { id_semester: Number(genForm.id_semester) } : {}),
        ...(genForm.judul.trim() ? { judul: genForm.judul.trim() } : {}),
        ...(genForm.periode_awal ? { periode_awal: genForm.periode_awal } : {}),
        ...(genForm.periode_akhir ? { periode_akhir: genForm.periode_akhir } : {}),
        ...(genForm.catatan_muhafiz.trim() ? { catatan_muhafiz: genForm.catatan_muhafiz.trim() } : {}),
      });
    },
    onSuccess: () => {
      toast.success("Rapor hafalan berhasil digenerate");
      setGenDialogOpen(false);
      invalidateRaporQueries();
    },
    onError: (err: unknown) => {
      const sub = extractSubscriptionError(err);
      if (sub) {
        toast.error(sub.message);
        return;
      }
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          (err instanceof Error ? err.message : "") ||
          "Gagal generate rapor"
      );
    },
  });

  const batchMutation = useMutation({
    mutationFn: () => {
      const hasSemester = Boolean(batchForm.id_semester);
      const hasRange = Boolean(batchForm.periode_awal && batchForm.periode_akhir);
      if (!hasSemester && !hasRange) {
        throw new Error("Pilih Semester atau isi Periode Awal dan Periode Akhir");
      }
      if (!hasSemester && batchForm.periode_awal > batchForm.periode_akhir) {
        throw new Error("Periode awal tidak boleh lebih besar dari periode akhir");
      }
      return evaluasiService.batchGenerateRapor({
        ...(batchForm.id_halaqah ? { id_halaqah: Number(batchForm.id_halaqah) } : {}),
        ...(batchForm.id_tahun_ajaran ? { id_tahun_ajaran: Number(batchForm.id_tahun_ajaran) } : {}),
        ...(batchForm.id_semester ? { id_semester: Number(batchForm.id_semester) } : {}),
        ...(batchForm.judul.trim() ? { judul: batchForm.judul.trim() } : {}),
        ...(batchForm.periode_awal ? { periode_awal: batchForm.periode_awal } : {}),
        ...(batchForm.periode_akhir ? { periode_akhir: batchForm.periode_akhir } : {}),
      });
    },
    onSuccess: (res) => {
      const successCount = res.success_count ?? res.total_generated ?? res.generated ?? 0;
      const failedCount = res.failed_count ?? 0;
      if (failedCount > 0) {
        toast.warning(
          `Batch generate rapor selesai: ${successCount} berhasil, ${failedCount} dilewati/gagal`
        );
      } else {
        toast.success(`Batch generate rapor selesai (${successCount} rapor)`);
      }
      setBatchDialogOpen(false);
      invalidateRaporQueries();
    },
    onError: (err: unknown) => {
      const sub = extractSubscriptionError(err);
      toast.error(
        sub?.message ||
          (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          (err instanceof Error ? err.message : "") ||
          "Gagal batch generate rapor"
      );
    },
  });

  const publishMutation = useMutation({
    mutationFn: () =>
      evaluasiService.publishRapor(publishDialog!.id_rapor, {
        catatan_wali: catatanWali.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("Rapor berhasil diterbitkan ke Portal Wali");
      setPublishDialog(null);
      setCatatanWali("");
      setSelectedDraftIds((prev) =>
        publishDialog ? prev.filter((id) => id !== publishDialog.id_rapor) : prev
      );
      invalidateRaporQueries();
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menerbitkan rapor"
      );
    },
  });

  const batchPublishMutation = useMutation({
    mutationFn: () => {
      const note = batchCatatanWali.trim() || undefined;
      if (batchPublishMode === "selected") {
        return evaluasiService.batchPublishRapor({
          rapor_ids: selectedDraftIds,
          ...(note ? { catatan_wali: note, overwrite_catatan_wali: overwriteCatatanWali } : {}),
        });
      }
      return evaluasiService.batchPublishRapor({
        ...(ovTahunAjaran !== "ALL" ? { id_tahun_ajaran: Number(ovTahunAjaran) } : {}),
        ...(ovSemester !== "ALL" ? { id_semester: Number(ovSemester) } : {}),
        ...(ovHalaqah !== "ALL" ? { id_halaqah: Number(ovHalaqah) } : {}),
        publish_all_drafts: true,
        ...(note ? { catatan_wali: note, overwrite_catatan_wali: overwriteCatatanWali } : {}),
      });
    },
    onSuccess: (res) => {
      if (res.skipped_count > 0) {
        toast.success(
          `${res.published_count} rapor berhasil diterbitkan (${res.skipped_count} dilewati)`
        );
      } else {
        toast.success(`${res.published_count} rapor berhasil diterbitkan ke Portal Wali`);
      }
      setBatchPublishMode(null);
      setBatchCatatanWali("");
      setOverwriteCatatanWali(false);
      setSelectedDraftIds([]);
      invalidateRaporQueries();
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menerbitkan rapor secara massal"
      );
    },
  });

  const handleExportCsv = async () => {
    setIsExportingCsv(true);
    try {
      const blob = await evaluasiService.exportRaporCsv(overviewFilterParams);
      const stamp = format(new Date(), "yyyy-MM-dd");
      downloadBlob(blob, `leger-rapor-${stamp}.csv`);
      toast.success("Leger rapor CSV berhasil diunduh");
    } catch (err: unknown) {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal mengekspor CSV leger rapor"
      );
    } finally {
      setIsExportingCsv(false);
    }
  };

  const openDetail = async (item: RaporItem) => {
    try {
      const fresh = await evaluasiService.getRaporDetail(item.id_rapor);
      setDetailRapor(fresh);
    } catch {
      setDetailRapor(item);
    }
  };

  const handleDownloadRaporPdf = async (item: RaporItem) => {
    setExportingRaporId(item.id_rapor);
    try {
      let fullRapor = item;
      if (!fullRapor.data_snapshot) {
        fullRapor = await evaluasiService.getRaporDetail(item.id_rapor);
      }
      const [{ pdf }, { RaporPdfTemplate }, logoSrc] = await Promise.all([
        import("@react-pdf/renderer"),
        import("../components/RaporPdfTemplate"),
        preloadLogoDataUrl(sekolah?.logo_url),
      ]);
      const generatedAt = format(new Date(), "dd MMMM yyyy, HH:mm");
      const doc = (
        <RaporPdfTemplate
          rapor={fullRapor}
          sekolah={sekolah}
          logoSrc={logoSrc}
          generatedAt={generatedAt}
        />
      );
      const blob = await pdf(doc).toBlob();
      const safeName =
        sanitizeFilenameSegment(
          fullRapor.data_snapshot?.santri_info?.nama_santri || "santri"
        ) || "santri";
      const safeTitle = sanitizeFilenameSegment(fullRapor.judul) || "rapor";
      downloadBlob(blob, `rapor-${safeName}-${safeTitle}.pdf`);
      toast.success("PDF Rapor berhasil diunduh");
    } catch (err) {
      console.error("Rapor PDF export error:", err);
      toast.error("Gagal membuat PDF rapor");
    } finally {
      setExportingRaporId(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="h-6 w-6 text-primary" />
            Rapor Hafalan Santri
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Pantau kesiapan rapor lembaga, terbitkan secara massal, ekspor leger CSV, dan unduh PDF satuan.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isKepala && (
            <Button variant="outline" size="sm" onClick={() => setBatchDialogOpen(true)}>
              <Layers className="h-4 w-4 mr-1.5" /> Batch Halaqah
            </Button>
          )}
          <Button
            size="sm"
            disabled={!activeSantriId}
            onClick={() => setGenDialogOpen(true)}
          >
            <Sparkles className="h-4 w-4 mr-1.5" /> Generate Rapor Santri
          </Button>
        </div>
      </div>

      {paywallInfo ? (
        <SubscriptionPaywallBanner title="Modul Rapor Memerlukan Paket Aktif" errorInfo={paywallInfo} />
      ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
          <TabsList>
            <TabsTrigger value="overview">Rekap Lembaga</TabsTrigger>
            <TabsTrigger value="santri">Per Santri</TabsTrigger>
          </TabsList>

          {/* ── TAB 1: REKAP LEMBAGA ───────────────────────────────────────── */}
          <TabsContent value="overview" className="space-y-5 mt-0">
            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Cakupan Rapor</span>
                    <Users className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold tabular-nums">
                      {overviewSummary?.unique_santri_with_rapor ?? 0}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      / {overviewSummary?.total_santri_aktif ?? 0} santri aktif
                    </span>
                  </div>
                  <Progress value={overviewSummary?.cakupan_persen ?? 0} className="h-1.5" />
                  <p className="text-[11px] text-muted-foreground">
                    {overviewSummary?.belum_digenerate_count ?? 0} santri belum digenerate ({overviewSummary?.cakupan_persen ?? 0}%)
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Draft Siap Terbit</span>
                    <Clock className="h-4 w-4 text-amber-500" />
                  </div>
                  <div className="text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                    {overviewSummary?.draft_count ?? 0}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Menunggu tinjauan &amp; publikasi ke Portal Wali
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Terbit (Portal Wali)</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  </div>
                  <div className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {overviewSummary?.published_count ?? 0}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Total rapor sesuai filter: {overviewSummary?.total_rapor ?? 0}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Rata-rata Nilai &amp; Hadir</span>
                    <Award className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex items-baseline gap-3">
                    <span className="text-2xl font-bold tabular-nums">
                      {overviewSummary?.rata_rata_nilai !== null && overviewSummary?.rata_rata_nilai !== undefined
                        ? overviewSummary.rata_rata_nilai
                        : "-"}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      Hadir:{" "}
                      {overviewSummary?.rata_rata_kehadiran !== null &&
                      overviewSummary?.rata_rata_kehadiran !== undefined
                        ? `${overviewSummary.rata_rata_kehadiran}%`
                        : "-"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {PREDIKAT_KEYS.map((key) => {
                      const count = overviewSummary?.distribusi_predikat?.[key] ?? 0;
                      return (
                        <Badge
                          key={key}
                          variant="outline"
                          className="text-[10px] px-1.5 py-0 tabular-nums"
                        >
                          {key}: {count}
                        </Badge>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">Leger Rapor Lembaga</CardTitle>
                    <CardDescription className="text-xs">
                      Filter per semester atau halaqah, pilih rapor draft untuk diterbitkan massal, atau ekspor CSV.
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isExportingCsv}
                      onClick={() => void handleExportCsv()}
                    >
                      {isExportingCsv ? (
                        <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                      ) : (
                        <Download className="h-4 w-4 mr-1.5" />
                      )}
                      Ekspor CSV
                    </Button>
                    {isKepala && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={selectedDraftIds.length === 0}
                          onClick={() => setBatchPublishMode("selected")}
                        >
                          <Send className="h-4 w-4 mr-1.5" />
                          Terbitkan Terpilih ({selectedDraftIds.length})
                        </Button>
                        <Button
                          size="sm"
                          disabled={(overviewSummary?.draft_count ?? 0) === 0}
                          onClick={() => setBatchPublishMode("filtered")}
                        >
                          <Send className="h-4 w-4 mr-1.5" />
                          Terbitkan Semua Draft
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* Filter Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div className="relative">
                    <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Cari nama atau NIS..."
                      className="pl-9 h-9 text-xs"
                      value={ovSearch}
                      onChange={(e) => {
                        setOvSearch(e.target.value);
                        setOvPage(1);
                      }}
                    />
                  </div>

                  <Select
                    value={ovTahunAjaran}
                    onValueChange={(v) => {
                      setOvTahunAjaran(v);
                      setOvSemester("ALL");
                      setOvPage(1);
                      setSelectedDraftIds([]);
                    }}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Semua Tahun Ajaran" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Semua Tahun Ajaran</SelectItem>
                      {tahunList.map((t) => (
                        <SelectItem key={t.id_tahun_ajaran} value={String(t.id_tahun_ajaran)}>
                          {t.nama}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select
                    value={ovSemester}
                    onValueChange={(v) => {
                      setOvSemester(v);
                      setOvPage(1);
                      setSelectedDraftIds([]);
                    }}
                    disabled={ovTahunAjaran === "ALL"}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Semua Semester" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Semua Semester</SelectItem>
                      {ovSemesters.map((s) => (
                        <SelectItem key={s.id_semester} value={String(s.id_semester)}>
                          {s.nama}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {halaqahList.length > 0 && (
                    <Select
                      value={ovHalaqah}
                      onValueChange={(v) => {
                        setOvHalaqah(v);
                        setOvPage(1);
                        setSelectedDraftIds([]);
                      }}
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue placeholder="Semua Halaqah" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">Semua Halaqah</SelectItem>
                        {halaqahList.map((h) => (
                          <SelectItem key={h.id_halaqah} value={String(h.id_halaqah)}>
                            {h.name_halaqah}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  <Select
                    value={ovStatus}
                    onValueChange={(v) => {
                      setOvStatus(v);
                      setOvPage(1);
                      setSelectedDraftIds([]);
                    }}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Semua Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Semua Status</SelectItem>
                      <SelectItem value="DRAFT">Draft</SelectItem>
                      <SelectItem value="PUBLISHED">Terbit (Published)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>

              <CardContent>
                {loadingOverview ? (
                  <div className="py-12 flex items-center justify-center gap-2 text-muted-foreground text-sm">
                    <Loader2 className="h-4 w-4 animate-spin" /> Memuat rekap rapor lembaga...
                  </div>
                ) : overviewError ? (
                  <div className="py-10 text-center space-y-3 text-destructive border border-destructive/30 bg-destructive/5 rounded-md">
                    <div className="flex items-center justify-center gap-2 text-sm">
                      <AlertCircle className="h-4 w-4" />
                      <span>
                        {(overviewError as { response?: { data?: { message?: string } } })?.response?.data
                          ?.message || "Gagal memuat rekap rapor lembaga"}
                      </span>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => void refetchOverview()}>
                      Coba Lagi
                    </Button>
                  </div>
                ) : overviewItems.length === 0 ? (
                  <div className="py-12 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                    Belum ada rapor yang cocok dengan filter aktif. Gunakan tombol &ldquo;Batch Halaqah&rdquo; untuk membuat rapor massal.
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-md border overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            {isKepala && (
                              <TableHead className="w-10">
                                <Checkbox
                                  checked={allVisibleDraftsSelected}
                                  disabled={visibleDraftIds.length === 0}
                                  onCheckedChange={(checked) =>
                                    toggleAllVisibleDrafts(Boolean(checked))
                                  }
                                  aria-label="Pilih semua draft di halaman ini"
                                />
                              </TableHead>
                            )}
                            <TableHead>Santri</TableHead>
                            <TableHead>Halaqah</TableHead>
                            <TableHead>Judul &amp; Periode</TableHead>
                            <TableHead className="text-right">Setoran</TableHead>
                            <TableHead className="text-right">Kehadiran</TableHead>
                            <TableHead className="text-right">Nilai / Predikat</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Aksi</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {overviewItems.map((r) => {
                            const isDraft = !r.is_published && r.status === "DRAFT";
                            const snap = r.data_snapshot;
                            const namaSantri =
                              r.santri?.nama_santri || snap?.santri_info?.nama_santri || "-";
                            const nis =
                              r.santri?.nomor_induk_santri || snap?.santri_info?.nomor_induk_santri;
                            const namaHalaqah =
                              r.santri?.halaqah?.name_halaqah ||
                              snap?.santri_info?.nama_halaqah ||
                              "-";
                            const jmlSetoran = snap?.total_setoran_periode?.jumlah_setoran ?? 0;
                            const jmlHalaman = snap?.total_setoran_periode?.total_halaman ?? 0;
                            const kehadiranPct = snap?.kehadiran?.persentase_kehadiran;
                            const nilaiAkhir = snap?.rata_rata_nilai?.nilai_keseluruhan;
                            const predikat = snap?.rata_rata_nilai?.predikat;

                            return (
                              <TableRow key={r.id_rapor}>
                                {isKepala && (
                                  <TableCell>
                                    <Checkbox
                                      checked={selectedDraftIds.includes(r.id_rapor)}
                                      disabled={!isDraft}
                                      onCheckedChange={(checked) =>
                                        toggleDraftSelection(r.id_rapor, Boolean(checked))
                                      }
                                      aria-label={`Pilih rapor ${namaSantri}`}
                                    />
                                  </TableCell>
                                )}
                                <TableCell>
                                  <div className="text-xs font-semibold">{namaSantri}</div>
                                  {nis && (
                                    <div className="text-[11px] text-muted-foreground font-mono">
                                      {nis}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell className="text-xs">{namaHalaqah}</TableCell>
                                <TableCell>
                                  <div className="text-xs font-medium">{r.judul}</div>
                                  <div className="text-[11px] text-muted-foreground">
                                    {format(new Date(r.periode_awal), "dd MMM yyyy")} –{" "}
                                    {format(new Date(r.periode_akhir), "dd MMM yyyy")}
                                  </div>
                                </TableCell>
                                <TableCell className="text-right text-xs tabular-nums">
                                  <div className="font-medium">{jmlSetoran}x</div>
                                  <div className="text-[11px] text-muted-foreground">
                                    {jmlHalaman} hlm
                                  </div>
                                </TableCell>
                                <TableCell className="text-right text-xs tabular-nums">
                                  {kehadiranPct !== undefined && kehadiranPct !== null
                                    ? `${kehadiranPct}%`
                                    : "-"}
                                </TableCell>
                                <TableCell className="text-right text-xs tabular-nums">
                                  <div className="font-semibold">
                                    {nilaiAkhir !== undefined && nilaiAkhir !== null
                                      ? nilaiAkhir
                                      : "-"}
                                  </div>
                                  {predikat && (
                                    <div className="text-[10px] text-muted-foreground">
                                      {predikat}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <Badge variant={r.is_published ? "default" : "secondary"}>
                                    {r.is_published ? "Terbit" : r.status}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex justify-end gap-1.5">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-7 text-xs"
                                      onClick={() => openDetail(r)}
                                    >
                                      <Eye className="h-3.5 w-3.5 mr-1" /> Detail
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-7 text-xs"
                                      disabled={exportingRaporId === r.id_rapor}
                                      onClick={() => void handleDownloadRaporPdf(r)}
                                    >
                                      {exportingRaporId === r.id_rapor ? (
                                        <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                      ) : (
                                        <FileDown className="h-3.5 w-3.5 mr-1" />
                                      )}
                                      PDF
                                    </Button>
                                    {isDraft && isKepala && (
                                      <Button
                                        size="sm"
                                        className="h-7 text-xs"
                                        onClick={() => {
                                          setPublishDialog(r);
                                          setCatatanWali(r.catatan_wali || "");
                                        }}
                                      >
                                        <Send className="h-3.5 w-3.5 mr-1" /> Terbitkan
                                      </Button>
                                    )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>

                    {overviewTotalPages > 1 && (
                      <div className="flex items-center justify-between pt-2">
                        <div className="text-xs text-muted-foreground">
                          Halaman {ovPage} dari {overviewTotalPages} (total{" "}
                          {overviewRes?.pagination?.total ?? overviewItems.length} rapor)
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={ovPage <= 1}
                            onClick={() => setOvPage((p) => Math.max(1, p - 1))}
                          >
                            Sebelumnya
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={ovPage >= overviewTotalPages}
                            onClick={() => setOvPage((p) => Math.min(overviewTotalPages, p + 1))}
                          >
                            Selanjutnya
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── TAB 2: PER SANTRI ──────────────────────────────────────────── */}
          <TabsContent value="santri" className="mt-0">
            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base">Daftar Rapor Santri</CardTitle>
                  <CardDescription className="text-xs">
                    Pilih santri untuk melihat seluruh riwayat rapor yang sudah dibuat.
                  </CardDescription>
                </div>
                <div className="w-full sm:w-72">
                  <Select
                    value={activeSantriId ? String(activeSantriId) : ""}
                    onValueChange={setSelectedSantriId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih santri..." />
                    </SelectTrigger>
                    <SelectContent>
                      {santriList.map((s) => (
                        <SelectItem key={s.id_santri} value={String(s.id_santri)}>
                          {s.nama_santri} {s.nomor_induk_santri ? `(${s.nomor_induk_santri})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                {!activeSantriId ? (
                  <div className="py-10 text-center text-sm text-muted-foreground">
                    Belum ada santri tersedia.
                  </div>
                ) : loadingRapor ? (
                  <div className="py-10 flex items-center justify-center gap-2 text-muted-foreground text-sm">
                    <Loader2 className="h-4 w-4 animate-spin" /> Memuat rapor santri...
                  </div>
                ) : raporError ? (
                  <div className="py-10 text-center text-sm text-destructive border border-destructive/30 bg-destructive/5 rounded-md">
                    Gagal memuat daftar rapor:{" "}
                    {(raporError as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                      (raporError instanceof Error ? raporError.message : "Terjadi kesalahan")}
                  </div>
                ) : raporList.length === 0 ? (
                  <div className="py-10 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                    Belum ada rapor untuk santri ini. Klik &ldquo;Generate Rapor Santri&rdquo; untuk membuatnya.
                  </div>
                ) : (
                  <div className="rounded-md border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Judul Rapor</TableHead>
                          <TableHead>Periode</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {raporList.map((r) => (
                          <TableRow key={r.id_rapor}>
                            <TableCell className="font-medium text-sm">{r.judul}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {format(new Date(r.periode_awal), "dd MMM yyyy")} –{" "}
                              {format(new Date(r.periode_akhir), "dd MMM yyyy")}
                            </TableCell>
                            <TableCell>
                              <Badge variant={r.is_published ? "default" : "secondary"}>
                                {r.is_published ? "Terbit (Portal Wali)" : r.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1.5">
                                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => openDetail(r)}>
                                  <Eye className="h-3.5 w-3.5 mr-1" /> Detail
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs"
                                  disabled={exportingRaporId === r.id_rapor}
                                  onClick={() => void handleDownloadRaporPdf(r)}
                                >
                                  {exportingRaporId === r.id_rapor ? (
                                    <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                  ) : (
                                    <FileDown className="h-3.5 w-3.5 mr-1" />
                                  )}
                                  PDF
                                </Button>
                                {!r.is_published && (
                                  <Button
                                    size="sm"
                                    className="h-7 text-xs"
                                    onClick={() => {
                                      setPublishDialog(r);
                                      setCatatanWali(r.catatan_wali || "");
                                    }}
                                  >
                                    <Send className="h-3.5 w-3.5 mr-1" /> Terbitkan
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Dialog Konfirmasi Batch Publish */}
      <Dialog
        open={batchPublishMode !== null}
        onOpenChange={(open) => {
          if (!open) {
            setBatchPublishMode(null);
            setBatchCatatanWali("");
            setOverwriteCatatanWali(false);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="h-5 w-5 text-primary" />
              Konfirmasi Terbitkan Rapor Massal
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-xs text-muted-foreground">
              {batchPublishMode === "selected" ? (
                <>
                  Sebanyak{" "}
                  <span className="font-semibold text-foreground">
                    {selectedDraftIds.length} rapor draft terpilih
                  </span>{" "}
                  akan diterbitkan ke Portal Wali.
                </>
              ) : (
                <>
                  Seluruh{" "}
                  <span className="font-semibold text-foreground">
                    {overviewSummary?.draft_count ?? 0} rapor draft
                  </span>{" "}
                  yang cocok dengan filter Tahun Ajaran, Semester, dan Halaqah aktif akan
                  diterbitkan ke Portal Wali.
                </>
              )}
            </p>
            <div className="space-y-1.5">
              <Label className="text-xs">Catatan Wali Default (opsional)</Label>
              <Textarea
                value={batchCatatanWali}
                onChange={(e) => setBatchCatatanWali(e.target.value)}
                placeholder="Pesan penyemangat atau rekomendasi murajaah di rumah..."
              />
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <Checkbox
                checked={overwriteCatatanWali}
                onCheckedChange={(checked) => setOverwriteCatatanWali(Boolean(checked))}
              />
              <span>Timpa catatan wali yang sudah ada pada rapor draft</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBatchPublishMode(null)}>
              Batal
            </Button>
            <Button
              disabled={batchPublishMutation.isPending}
              onClick={() => batchPublishMutation.mutate()}
            >
              {batchPublishMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
              )}
              Terbitkan Sekarang
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Generate Single */}
      <Dialog open={genDialogOpen} onOpenChange={setGenDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Rapor Santri</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Judul Rapor (opsional)</Label>
              <Input
                value={genForm.judul}
                onChange={(e) => setGenForm((p) => ({ ...p, judul: e.target.value }))}
                placeholder="Contoh: Rapor Semester Ganjil 2026/2027"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Tahun Ajaran</Label>
                <Select
                  value={genForm.id_tahun_ajaran}
                  onValueChange={(v) => setGenForm((p) => ({ ...p, id_tahun_ajaran: v, id_semester: "" }))}
                >
                  <SelectTrigger><SelectValue placeholder="Pilih..." /></SelectTrigger>
                  <SelectContent>
                    {tahunList.map((t) => (
                      <SelectItem key={t.id_tahun_ajaran} value={String(t.id_tahun_ajaran)}>
                        {t.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Semester</Label>
                <Select
                  value={genForm.id_semester}
                  onValueChange={(v) => setGenForm((p) => ({ ...p, id_semester: v }))}
                >
                  <SelectTrigger><SelectValue placeholder="Pilih..." /></SelectTrigger>
                  <SelectContent>
                    {genSemesters.map((s) => (
                      <SelectItem key={s.id_semester} value={String(s.id_semester)}>
                        {s.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Periode Awal (opsional)</Label>
                <Input
                  type="date"
                  value={genForm.periode_awal}
                  onChange={(e) => setGenForm((p) => ({ ...p, periode_awal: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Periode Akhir (opsional)</Label>
                <Input
                  type="date"
                  value={genForm.periode_akhir}
                  onChange={(e) => setGenForm((p) => ({ ...p, periode_akhir: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Catatan Muhafiz</Label>
              <Textarea
                value={genForm.catatan_muhafiz}
                onChange={(e) => setGenForm((p) => ({ ...p, catatan_muhafiz: e.target.value }))}
                placeholder="Apresiasi dan arahan evaluasi..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenDialogOpen(false)}>Batal</Button>
            <Button disabled={generateMutation.isPending} onClick={() => generateMutation.mutate()}>
              Generate Sekarang
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Batch Generate */}
      <Dialog open={batchDialogOpen} onOpenChange={setBatchDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Batch Generate Rapor Halaqah</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Filter Halaqah (kosongkan untuk semua santri aktif)</Label>
              <Select
                value={batchForm.id_halaqah}
                onValueChange={(v) => setBatchForm((p) => ({ ...p, id_halaqah: v }))}
              >
                <SelectTrigger><SelectValue placeholder="Semua Halaqah" /></SelectTrigger>
                <SelectContent>
                  {halaqahList.map((h) => (
                    <SelectItem key={h.id_halaqah} value={String(h.id_halaqah)}>
                      {h.name_halaqah}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Tahun Ajaran</Label>
                <Select
                  value={batchForm.id_tahun_ajaran}
                  onValueChange={(v) => setBatchForm((p) => ({ ...p, id_tahun_ajaran: v, id_semester: "" }))}
                >
                  <SelectTrigger><SelectValue placeholder="Pilih..." /></SelectTrigger>
                  <SelectContent>
                    {tahunList.map((t) => (
                      <SelectItem key={t.id_tahun_ajaran} value={String(t.id_tahun_ajaran)}>
                        {t.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Semester</Label>
                <Select
                  value={batchForm.id_semester}
                  onValueChange={(v) => setBatchForm((p) => ({ ...p, id_semester: v }))}
                >
                  <SelectTrigger><SelectValue placeholder="Pilih..." /></SelectTrigger>
                  <SelectContent>
                    {batchSemesters.map((s) => (
                      <SelectItem key={s.id_semester} value={String(s.id_semester)}>
                        {s.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Periode Awal (jika tanpa semester)</Label>
                <Input
                  type="date"
                  value={batchForm.periode_awal}
                  onChange={(e) => setBatchForm((p) => ({ ...p, periode_awal: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Periode Akhir (jika tanpa semester)</Label>
                <Input
                  type="date"
                  value={batchForm.periode_akhir}
                  onChange={(e) => setBatchForm((p) => ({ ...p, periode_akhir: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Judul Default (opsional)</Label>
              <Input
                value={batchForm.judul}
                onChange={(e) => setBatchForm((p) => ({ ...p, judul: e.target.value }))}
                placeholder="Rapor Semester..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBatchDialogOpen(false)}>Batal</Button>
            <Button disabled={batchMutation.isPending} onClick={() => batchMutation.mutate()}>
              Jalankan Batch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Detail Rapor */}
      <Dialog open={Boolean(detailRapor)} onOpenChange={(o) => !o && setDetailRapor(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{detailRapor?.judul}</DialogTitle>
          </DialogHeader>
          {detailRapor?.data_snapshot && (
            <div className="space-y-4 text-sm">
              <div className="rounded-lg border p-3 bg-muted/20 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Santri: </span>
                  <span className="font-semibold">{detailRapor.data_snapshot.santri_info?.nama_santri}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Halaqah: </span>
                  <span className="font-semibold">{detailRapor.data_snapshot.santri_info?.nama_halaqah || "-"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Muhafiz: </span>
                  <span className="font-semibold">{detailRapor.data_snapshot.santri_info?.nama_muhafiz || "-"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Predikat: </span>
                  <Badge variant="outline">{detailRapor.data_snapshot.rata_rata_nilai?.predikat || "-"}</Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-md border p-3">
                  <div className="text-muted-foreground">Total Setoran</div>
                  <div className="text-lg font-bold mt-0.5">
                    {detailRapor.data_snapshot.total_setoran_periode?.jumlah_setoran ?? 0}x
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {detailRapor.data_snapshot.total_setoran_periode?.total_halaman ?? 0} halaman
                  </div>
                </div>
                <div className="rounded-md border p-3">
                  <div className="text-muted-foreground">Kehadiran</div>
                  <div className="text-lg font-bold mt-0.5">
                    {detailRapor.data_snapshot.kehadiran?.persentase_kehadiran ?? 0}%
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {detailRapor.data_snapshot.kehadiran?.hadir ?? 0} /{" "}
                    {detailRapor.data_snapshot.kehadiran?.total_pertemuan ?? 0} hadir
                  </div>
                </div>
                <div className="rounded-md border p-3">
                  <div className="text-muted-foreground">Progres Hafalan</div>
                  <div className="text-lg font-bold mt-0.5">
                    {detailRapor.data_snapshot.progress_hafalan?.total_persentase ?? 0}%
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {detailRapor.data_snapshot.progress_hafalan?.surat_terakhir || "-"}
                  </div>
                </div>
              </div>

              {detailRapor.data_snapshot.hasil_ujian?.list &&
                detailRapor.data_snapshot.hasil_ujian.list.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">Rincian Hasil Ujian</span>
                      <span className="text-muted-foreground tabular-nums">
                        {detailRapor.data_snapshot.hasil_ujian.total_ujian_lulus ?? 0}/
                        {detailRapor.data_snapshot.hasil_ujian.total_ujian_diikuti ??
                          detailRapor.data_snapshot.hasil_ujian.list.length}{" "}
                        lulus
                      </span>
                    </div>
                    <div className="rounded-md border overflow-x-auto">
                      <Table>
                        <TableHeader className="bg-muted/30">
                          <TableRow>
                            <TableHead className="text-[11px]">Ujian</TableHead>
                            <TableHead className="text-[11px]">Tanggal</TableHead>
                            <TableHead className="text-[11px]">Percobaan</TableHead>
                            <TableHead className="text-[11px] text-right">Nilai</TableHead>
                            <TableHead className="text-[11px]">Predikat</TableHead>
                            <TableHead className="text-[11px]">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {detailRapor.data_snapshot.hasil_ujian.list.map((u) => (
                            <TableRow key={u.id_hasil}>
                              <TableCell className="text-xs font-medium">
                                {u.judul_jadwal || `Ujian #${u.id_jadwal}`}
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground tabular-nums">
                                {u.tanggal_ujian ? u.tanggal_ujian.slice(0, 10) : "-"}
                              </TableCell>
                              <TableCell className="text-xs">
                                {u.tipe_percobaan || "UTAMA"}
                                {(u.jumlah_percobaan ?? 1) > 1 ? ` (${u.jumlah_percobaan}x)` : ""}
                              </TableCell>
                              <TableCell className="text-xs text-right font-semibold tabular-nums">
                                {u.nilai_akhir}
                              </TableCell>
                              <TableCell className="text-xs">{u.predikat}</TableCell>
                              <TableCell className="text-xs">
                                <Badge variant={u.is_lulus ? "default" : "destructive"} className="text-[10px]">
                                  {u.is_lulus ? "Lulus" : "Remedial"}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}

              {detailRapor.catatan_muhafiz && (
                <div className="rounded-md border p-3 text-xs space-y-1">
                  <div className="font-semibold">Catatan Muhafiz</div>
                  <p className="text-muted-foreground">{detailRapor.catatan_muhafiz}</p>
                </div>
              )}
              {detailRapor.catatan_wali && (
                <div className="rounded-md border p-3 text-xs space-y-1">
                  <div className="font-semibold">Catatan untuk Wali</div>
                  <p className="text-muted-foreground">{detailRapor.catatan_wali}</p>
                </div>
              )}
              <div className="flex justify-end pt-2 border-t">
                <Button
                  size="sm"
                  disabled={exportingRaporId === detailRapor.id_rapor}
                  onClick={() => void handleDownloadRaporPdf(detailRapor)}
                >
                  {exportingRaporId === detailRapor.id_rapor ? (
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4 mr-1.5" />
                  )}
                  Unduh PDF Rapor
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Publish Rapor */}
      <Dialog open={Boolean(publishDialog)} onOpenChange={(o) => !o && setPublishDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              Terbitkan Rapor ke Portal Wali
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-xs text-muted-foreground">
              Setelah diterbitkan, rapor <span className="font-semibold text-foreground">{publishDialog?.judul}</span> dapat diakses langsung oleh wali santri melalui Portal Wali.
            </p>
            <div className="space-y-1.5">
              <Label className="text-xs">Catatan Tambahan untuk Wali (opsional)</Label>
              <Textarea
                value={catatanWali}
                onChange={(e) => setCatatanWali(e.target.value)}
                placeholder="Pesan penyemangat atau rekomendasi murajaah di rumah..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPublishDialog(null)}>Batal</Button>
            <Button disabled={publishMutation.isPending} onClick={() => publishMutation.mutate()}>
              Terbitkan Rapor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
