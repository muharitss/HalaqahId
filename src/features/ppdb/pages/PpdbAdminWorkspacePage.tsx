import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  ClipboardList,
  Copy,
  ExternalLink,
  MessageCircle,
  Plus,
  Search,
  Settings2,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Term } from "@/components/ui/Term";
import { cn } from "@/lib/utils";
import { PpdbStatusBadge } from "../components/PpdbStatusBadge";
import { VerificationDrawer } from "../components/VerificationDrawer";
import { WaveSettingsDialog } from "../components/WaveSettingsDialog";
import { TestSessionDialog } from "../components/TestSessionDialog";
import { PlacementTestWorkspace } from "../components/PlacementTestWorkspace";
import { ConversionConfirmDialog } from "../components/ConversionConfirmDialog";
import {
  useConvertApplicantsMutation,
  useDecideApplicantsMutation,
  usePpdbConversionPreview,
  usePpdbExaminerQueue,
  usePpdbPipeline,
  usePpdbWaves,
  usePromoteWaitlistMutation,
  useSendAnnouncementWaMutation,
} from "../hooks/usePpdbQueries";
import type { PpdbApplicant, PpdbWave } from "../types/ppdb.types";

const STATUS_TABS = [
  { key: "ALL", label: "Semua" },
  { key: "BARU_MASUK", label: "Baru Masuk" },
  { key: "PERLU_REVISI_BERKAS", label: "Perlu Revisi" },
  { key: "DAFTAR_TUNGGU", label: "Waitlist" },
  { key: "BERKAS_TERVERIFIKASI", label: "Terverifikasi" },
  { key: "TERJADWAL_TES", label: "Terjadwal Tes" },
  { key: "SELESAI_TES", label: "Selesai Tes" },
  { key: "LULUS", label: "Lulus" },
  { key: "CADANGAN", label: "Cadangan" },
  { key: "TERKONVERSI", label: "Terkonversi" },
];

export default function PpdbAdminWorkspacePage({
  defaultTab = "pipeline",
}: {
  defaultTab?: "pipeline" | "tes" | "kelulusan";
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get("tab") || defaultTab) as "pipeline" | "tes" | "kelulusan";

  const [selectedWaveId, setSelectedWaveId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [programFilter, setProgramFilter] = useState("ALL");
  const [genderFilter, setGenderFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [drawerApplicant, setDrawerApplicant] = useState<PpdbApplicant | null>(null);
  const [waveDialogOpen, setWaveDialogOpen] = useState(false);
  const [editingWave, setEditingWave] = useState<PpdbWave | null>(null);
  const [sessionDialogOpen, setSessionDialogOpen] = useState(false);

  const [selectedDecisionIds, setSelectedDecisionIds] = useState<number[]>([]);
  const [selectedConvertIds, setSelectedConvertIds] = useState<number[]>([]);
  const [previewCandidateId, setPreviewCandidateId] = useState<number | null>(null);
  const [convertModalOpen, setConvertModalOpen] = useState(false);

  const { data: wavesData } = usePpdbWaves();
  const effectiveWaveId = selectedWaveId ?? wavesData?.waves?.[0]?.id_gelombang ?? null;

  const { data: pipeline, isLoading: loadingPipeline } = usePpdbPipeline({
    id_gelombang: effectiveWaveId,
    status: statusFilter,
    id_program: programFilter,
    jenis_kelamin: genderFilter,
    search,
  });

  const { data: examinerData } = usePpdbExaminerQueue(effectiveWaveId);
  const { data: conversionData, isLoading: loadingConversion } = usePpdbConversionPreview(effectiveWaveId);

  const promoteMut = usePromoteWaitlistMutation();
  const decideMut = useDecideApplicantsMutation();
  const waMut = useSendAnnouncementWaMutation();
  const convertMut = useConvertApplicantsMutation();

  const micrositeUrl =
    pipeline?.microsite_url ||
    (wavesData?.sekolah?.slug ? `${window.location.origin}/ppdb/${wavesData.sekolah.slug}` : null);

  const eligibleConvertCandidates = useMemo(
    () => (conversionData?.candidates || []).filter((c) => !c.converted_santri_id),
    [conversionData?.candidates]
  );

  const selectedCandidates = useMemo(
    () => eligibleConvertCandidates.filter((c) => selectedConvertIds.includes(c.id_pendaftar)),
    [eligibleConvertCandidates, selectedConvertIds]
  );

  const previewCandidate = useMemo(() => {
    const all = conversionData?.candidates || [];
    if (previewCandidateId) {
      const found = all.find((c) => c.id_pendaftar === previewCandidateId);
      if (found) return found;
    }
    return all[0] || null;
  }, [conversionData?.candidates, previewCandidateId]);

  const setTab = (tab: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", tab);
    setSearchParams(next, { replace: true });
  };

  const toggleAllConvert = (checked: boolean) => {
    setSelectedConvertIds(
      checked ? eligibleConvertCandidates.map((c) => c.id_pendaftar) : []
    );
  };

  const toggleOneConvert = (id: number, checked: boolean) => {
    setSelectedConvertIds((prev) =>
      checked ? Array.from(new Set([...prev, id])) : prev.filter((x) => x !== id)
    );
  };

  const handleConfirmConvert = async () => {
    await convertMut.mutateAsync(selectedConvertIds);
    setSelectedConvertIds([]);
    setConvertModalOpen(false);
  };

  const currentWaveObj =
    wavesData?.waves.find((w) => w.id_gelombang === effectiveWaveId) || null;

  return (
    <div className="w-full space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            Penerimaan <Term code="SANTRI" /> Baru (PPDB)
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {currentWaveObj
              ? `${currentWaveObj.nama_gelombang} · Kelola kuota, verifikasi berkas, tes penempatan, dan konversi aktif.`
              : "Atur gelombang pendaftaran pertama untuk membuka microsite PPDB lembaga Anda."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(wavesData?.waves?.length || 0) > 0 && (
            <Select
              value={effectiveWaveId ? String(effectiveWaveId) : ""}
              onValueChange={(v) => setSelectedWaveId(Number(v))}
            >
              <SelectTrigger className="h-9 w-52 text-xs">
                <SelectValue placeholder="Pilih gelombang" />
              </SelectTrigger>
              <SelectContent>
                {wavesData?.waves.map((w) => (
                  <SelectItem key={w.id_gelombang} value={String(w.id_gelombang)}>
                    {w.nama_gelombang} ({w.status})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {micrositeUrl && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => {
                navigator.clipboard.writeText(micrositeUrl);
                toast.success("Link microsite PPDB disalin");
              }}
            >
              <Copy className="h-3.5 w-3.5" />
              Salin Link Publik
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            className="gap-1.5"
            onClick={() => {
              setEditingWave(currentWaveObj);
              setWaveDialogOpen(true);
            }}
          >
            <Settings2 className="h-3.5 w-3.5" />
            {currentWaveObj ? "Atur Gelombang" : "Buat Gelombang"}
          </Button>
        </div>
      </div>

      {/* Empty state if no wave configured */}
      {!loadingPipeline && !pipeline?.wave && (
        <div className="rounded-xl border border-border bg-card p-10 text-center space-y-3">
          <UserPlus className="h-8 w-8 text-muted-foreground mx-auto" />
          <h2 className="text-base font-semibold text-foreground">
            Belum Ada Gelombang PPDB
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Buat gelombang pendaftaran, tentukan kuota per program, dan bagikan tautan microsite
            kepada calon wali santri melalui WhatsApp atau Instagram.
          </p>
          <Button
            type="button"
            onClick={() => {
              setEditingWave(null);
              setWaveDialogOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Buat Gelombang Pertama
          </Button>
        </div>
      )}

      {pipeline?.wave && (
        <Tabs value={activeTab} onValueChange={setTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="pipeline" className="gap-1.5">
              <ClipboardList className="h-3.5 w-3.5" />
              Pipeline Seleksi
            </TabsTrigger>
            <TabsTrigger value="tes" className="gap-1.5">
              <UserCheck className="h-3.5 w-3.5" />
              Tes Penempatan
            </TabsTrigger>
            <TabsTrigger value="kelulusan" className="gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Kelulusan & Konversi
            </TabsTrigger>
          </TabsList>

          {/* ── TAB 1: PIPELINE SELEKSI ── */}
          <TabsContent value="pipeline" className="space-y-4">
            {/* Summary Quota Strip */}
            <div className="rounded-xl border border-border bg-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border">
              <div className="p-4 space-y-0.5">
                <p className="text-xs text-muted-foreground">Total Pendaftar</p>
                <p className="text-xl font-semibold text-foreground">
                  {pipeline.summary.total_pendaftar}
                </p>
              </div>
              <div className="p-4 space-y-0.5">
                <p className="text-xs text-muted-foreground">Sisa Kuota Total</p>
                <p className="text-xl font-semibold text-foreground">
                  {pipeline.summary.sisa_kuota} / {pipeline.summary.kuota_total}
                </p>
              </div>
              <div className="p-4 space-y-0.5">
                <p className="text-xs text-muted-foreground">Perlu Verifikasi Berkas</p>
                <p className="text-xl font-semibold text-foreground">
                  {pipeline.summary.menunggu_verifikasi}
                </p>
                {pipeline.summary.perlu_revisi > 0 && (
                  <p className="text-xs text-destructive font-medium">
                    {pipeline.summary.perlu_revisi} menunggu revisi wali
                  </p>
                )}
              </div>
              <div className="p-4 space-y-0.5">
                <p className="text-xs text-muted-foreground">Lulus & Siap Konversi</p>
                <p className="text-xl font-semibold text-[#336400] dark:text-primary">
                  {pipeline.summary.siap_konversi}
                </p>
              </div>
            </div>

            {/* Status Filter Strip */}
            <div className="flex items-center gap-1 overflow-x-auto rounded-lg border border-border bg-muted/30 p-1">
              {STATUS_TABS.map((t) => {
                const count =
                  t.key === "ALL"
                    ? pipeline.summary.total_pendaftar
                    : pipeline.counts_by_status[t.key] || 0;
                const active = statusFilter === t.key;
                return (
                  <Button
                    key={t.key}
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setStatusFilter(t.key)}
                    className={cn(
                      "h-8 text-xs whitespace-nowrap shrink-0",
                      active &&
                        "bg-[#e2f6d4] text-[#336400] hover:bg-[#e2f6d4] hover:text-[#336400] font-semibold dark:bg-primary/20 dark:text-primary"
                    )}
                  >
                    {t.label} ({count})
                  </Button>
                );
              })}
            </div>

            {/* Search & Filter Row */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  className="pl-9"
                  placeholder="Cari nama calon santri, no. registrasi, atau nomor WA wali..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select value={programFilter} onValueChange={setProgramFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Program" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Program</SelectItem>
                  {pipeline.programs.map((p) => (
                    <SelectItem key={p.id_program} value={String(p.id_program)}>
                      {p.nama_program}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={genderFilter} onValueChange={setGenderFilter}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Putra & Putri</SelectItem>
                  <SelectItem value="LAKI_LAKI">Putra (Ikhwan)</SelectItem>
                  <SelectItem value="PEREMPUAN">Putri (Akhwat)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Bulk Decision Toolbar when SELESAI_TES selected */}
            {selectedDecisionIds.length > 0 && (
              <div className="rounded-lg border border-[#5ea500] bg-[#e2f6d4]/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#336400]">
                  {selectedDecisionIds.length} pendaftar dipilih untuk keputusan seleksi
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 text-xs"
                    disabled={decideMut.isPending}
                    onClick={async () => {
                      await decideMut.mutateAsync({ ids: selectedDecisionIds, keputusan: "LULUS" });
                      setSelectedDecisionIds([]);
                    }}
                  >
                    Tetapkan Lulus
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    disabled={decideMut.isPending}
                    onClick={async () => {
                      await decideMut.mutateAsync({ ids: selectedDecisionIds, keputusan: "CADANGAN" });
                      setSelectedDecisionIds([]);
                    }}
                  >
                    Cadangan
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs text-destructive"
                    disabled={decideMut.isPending}
                    onClick={async () => {
                      await decideMut.mutateAsync({ ids: selectedDecisionIds, keputusan: "TIDAK_LULUS" });
                      setSelectedDecisionIds([]);
                    }}
                  >
                    Tidak Lulus
                  </Button>
                </div>
              </div>
            )}

            {/* Applicants Table */}
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="w-10" />
                    <TableHead className="text-xs">No. Registrasi</TableHead>
                    <TableHead className="text-xs">Calon <Term code="SANTRI" /></TableHead>
                    <TableHead className="text-xs">Program</TableHead>
                    <TableHead className="text-xs">Wali & WhatsApp</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingPipeline ? (
                    <TableRow>
                      <TableCell colSpan={7} className="p-6">
                        <Skeleton className="h-10 w-full" />
                      </TableCell>
                    </TableRow>
                  ) : pipeline.applicants.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-10 text-sm text-muted-foreground">
                        Tidak ada pendaftar yang sesuai dengan filter.
                      </TableCell>
                    </TableRow>
                  ) : (
                    pipeline.applicants.map((a) => {
                      const canDecide = a.status === "SELESAI_TES" || a.status === "CADANGAN";
                      return (
                        <TableRow key={a.id_pendaftar}>
                          <TableCell>
                            {canDecide && (
                              <Checkbox
                                checked={selectedDecisionIds.includes(a.id_pendaftar)}
                                onCheckedChange={(chk) =>
                                  setSelectedDecisionIds((prev) =>
                                    chk
                                      ? Array.from(new Set([...prev, a.id_pendaftar]))
                                      : prev.filter((id) => id !== a.id_pendaftar)
                                  )
                                }
                              />
                            )}
                          </TableCell>
                          <TableCell className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                            {a.no_registrasi}
                          </TableCell>
                          <TableCell>
                            <p className="text-sm font-medium text-foreground">{a.nama_lengkap}</p>
                            <p className="text-xs text-muted-foreground">
                              {a.jenis_kelamin === "LAKI_LAKI" ? "Putra" : "Putri"}
                              {a.asal_sekolah ? ` · ${a.asal_sekolah}` : ""}
                            </p>
                          </TableCell>
                          <TableCell className="text-xs text-foreground">
                            {a.kuota_program.program.nama_program}
                            {a.rekomendasi_halaqah && (
                              <p className="text-[11px] text-[#336400] dark:text-primary">
                                Rec: {a.rekomendasi_halaqah.name_halaqah}
                              </p>
                            )}
                          </TableCell>
                          <TableCell>
                            <p className="text-xs font-medium text-foreground">{a.nama_wali}</p>
                            <p className="text-xs text-muted-foreground">{a.no_wa_wali}</p>
                          </TableCell>
                          <TableCell>
                            <PpdbStatusBadge status={a.status} />
                          </TableCell>
                          <TableCell className="text-right">
                            {a.status === "DAFTAR_TUNGGU" ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 text-xs"
                                onClick={() => promoteMut.mutate(a.id_pendaftar)}
                              >
                                Promosikan
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant={a.status === "BARU_MASUK" ? "default" : "outline"}
                                className="h-8 text-xs"
                                onClick={() => setDrawerApplicant(a)}
                              >
                                {a.status === "BARU_MASUK" ? "Periksa Berkas" : "Detail"}
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* ── TAB 2: TES PENEMPATAN ── */}
          <TabsContent value="tes" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                Kelola sesi tes penempatan dan nilai bacaan/hafalan awal calon{" "}
                <Term code="SANTRI" />.
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={() => setSessionDialogOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                Buat Sesi Tes
              </Button>
            </div>

            <PlacementTestWorkspace waveId={effectiveWaveId} />
          </TabsContent>

          {/* ── TAB 3: KELULUSAN & KONVERSI 1-KLIK ── */}
          <TabsContent value="kelulusan" className="space-y-4">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-8 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-foreground">
                      <Term code="SANTRI" /> Lulus Siap Konversi ({eligibleConvertCandidates.length})
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {selectedConvertIds.length} dipilih · Otomatis buat data Santri, NIS, Wali OTP & penempatan Halaqah.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      disabled={selectedConvertIds.length === 0 || waMut.isPending}
                      onClick={() => waMut.mutate(selectedConvertIds)}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Kirim WA ({selectedConvertIds.length})
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={selectedConvertIds.length === 0}
                      onClick={() => setConvertModalOpen(true)}
                    >
                      Konversi {selectedConvertIds.length} ke <Term code="SANTRI" /> Aktif
                    </Button>
                  </div>
                </div>

                {conversionData?.saas_quota && (
                  <div className="rounded-lg border border-[#a3d977] bg-[#e2f6d4]/50 dark:bg-primary/10 dark:border-primary/40 px-4 py-2.5 text-xs text-[#336400] dark:text-primary font-medium">
                    {conversionData.saas_quota.batas_santri
                      ? `Pre-check kuota paket ${conversionData.saas_quota.plan_name || ""}: ${conversionData.saas_quota.current_santri} santri aktif + ${selectedConvertIds.length} terpilih = ${conversionData.saas_quota.current_santri + selectedConvertIds.length} / ${conversionData.saas_quota.batas_santri} slot`
                      : `Kuota paket tidak dibatasi · ${conversionData.saas_quota.current_santri} santri aktif saat ini`}
                  </div>
                )}

                <div className="rounded-xl border border-border bg-card overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead className="w-10">
                          <Checkbox
                            checked={
                              eligibleConvertCandidates.length > 0 &&
                              selectedConvertIds.length === eligibleConvertCandidates.length
                            }
                            onCheckedChange={(chk) => toggleAllConvert(Boolean(chk))}
                          />
                        </TableHead>
                        <TableHead className="text-xs">Calon <Term code="SANTRI" /></TableHead>
                        <TableHead className="text-xs">NIS Otomatis</TableHead>
                        <TableHead className="text-xs">
                          <Term code="HALAQAH" /> Tujuan
                        </TableHead>
                        <TableHead className="text-xs">Status WA</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loadingConversion ? (
                        <TableRow>
                          <TableCell colSpan={5} className="p-6">
                            <Skeleton className="h-10 w-full" />
                          </TableCell>
                        </TableRow>
                      ) : (conversionData?.candidates || []).length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-10 text-sm text-muted-foreground">
                            Belum ada pendaftar berstatus Lulus untuk dikonversi.
                          </TableCell>
                        </TableRow>
                      ) : (
                        (conversionData?.candidates || []).map((c) => {
                          const converted = Boolean(c.converted_santri_id);
                          return (
                            <TableRow
                              key={c.id_pendaftar}
                              className={cn(
                                "cursor-pointer",
                                previewCandidate?.id_pendaftar === c.id_pendaftar && "bg-muted/40"
                              )}
                              onClick={() => setPreviewCandidateId(c.id_pendaftar)}
                            >
                              <TableCell onClick={(e) => e.stopPropagation()}>
                                {!converted && (
                                  <Checkbox
                                    checked={selectedConvertIds.includes(c.id_pendaftar)}
                                    onCheckedChange={(chk) =>
                                      toggleOneConvert(c.id_pendaftar, Boolean(chk))
                                    }
                                  />
                                )}
                              </TableCell>
                              <TableCell>
                                <p className="text-sm font-medium text-foreground">{c.nama_lengkap}</p>
                                <p className="text-xs text-muted-foreground">
                                  {c.program_nama} {c.level_nama ? `· ${c.level_nama}` : ""}
                                </p>
                              </TableCell>
                              <TableCell className="text-xs font-semibold text-foreground whitespace-nowrap">
                                {c.preview_nis}
                              </TableCell>
                              <TableCell>
                                <p className="text-xs font-medium text-foreground">
                                  {c.halaqah_nama || "Belum dipilih"}
                                </p>
                                {c.halaqah_sisa_kursi !== null && (
                                  <p className="text-[11px] text-[#336400] dark:text-primary">
                                    Sisa {c.halaqah_sisa_kursi} kursi
                                  </p>
                                )}
                              </TableCell>
                              <TableCell>
                                {converted ? (
                                  <PpdbStatusBadge status="TERKONVERSI" />
                                ) : (
                                  <Badge
                                    variant="secondary"
                                    className={cn(
                                      "text-[11px]",
                                      c.wa_pengumuman_terkirim_at &&
                                        "bg-[#e2f6d4] text-[#336400] dark:bg-primary/20 dark:text-primary"
                                    )}
                                  >
                                    {c.wa_pengumuman_terkirim_at ? "Terkirim" : "Belum Kirim"}
                                  </Badge>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Panel Kanan: Preview Pesan WA Kelulusan */}
              <div className="xl:col-span-4 rounded-xl border border-border bg-muted/20 p-5 space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-foreground">
                    Preview Pesan WA Kelulusan
                  </h3>
                  <p className="text-xs text-[#336400] dark:text-primary font-medium mt-0.5">
                    Kanal: {conversionData?.wa_provider || "console-dev"} · Fallback wa.me
                  </p>
                </div>

                {previewCandidate ? (
                  <>
                    <div className="rounded-xl border border-[#a3d977] bg-[#e2f6d4]/70 dark:bg-primary/15 dark:border-primary/40 p-4">
                      <pre className="text-xs font-sans whitespace-pre-wrap leading-relaxed text-foreground">
                        {previewCandidate.wa_message_preview}
                      </pre>
                    </div>
                    {previewCandidate.wa_link && (
                      <Button asChild variant="outline" className="w-full gap-2">
                        <a href={previewCandidate.wa_link} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3.5 w-3.5" />
                          Buka di WhatsApp ({previewCandidate.nama_wali})
                        </a>
                      </Button>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Pilih salah satu kandidat lulus untuk melihat pratinjau pesan WhatsApp.
                  </p>
                )}

                <div className="rounded-lg border border-border bg-card p-3 text-xs text-muted-foreground space-y-1">
                  <p className="font-medium text-foreground">Variabel otomatis:</p>
                  <p>
                    {"{{nama_wali}} · {{nama_santri}} · {{program}} · {{level}} · {{halaqah}} · {{nis}} · {{link_portal_wali}}"}
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      )}

      {/* Drawers & Dialogs */}
      <VerificationDrawer
        applicant={drawerApplicant}
        sessions={pipeline?.sessions || []}
        open={Boolean(drawerApplicant)}
        onOpenChange={(open) => {
          if (!open) setDrawerApplicant(null);
        }}
      />

      <WaveSettingsDialog
        open={waveDialogOpen}
        onOpenChange={setWaveDialogOpen}
        wavesData={wavesData}
        editingWave={editingWave}
      />

      <TestSessionDialog
        open={sessionDialogOpen}
        onOpenChange={setSessionDialogOpen}
        waveId={effectiveWaveId}
        examiners={examinerData?.examiners || []}
      />

      <ConversionConfirmDialog
        open={convertModalOpen}
        onOpenChange={setConvertModalOpen}
        selectedCandidates={selectedCandidates}
        saasQuota={conversionData?.saas_quota}
        loading={convertMut.isPending}
        onConfirm={handleConfirmConvert}
      />
    </div>
  );
}
