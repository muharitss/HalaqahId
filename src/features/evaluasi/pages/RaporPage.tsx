import { useState } from "react";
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
} from "lucide-react";
import {
  evaluasiService,
  type RaporItem,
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

export default function RaporPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { sekolah } = useProfilSekolah();
  const isKepala = user?.role ? isKepalaRole(user.role) : false;
  const [exportingRaporId, setExportingRaporId] = useState<number | null>(null);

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

  const paywallInfo = extractSubscriptionError(raporError);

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
      void queryClient.invalidateQueries({ queryKey: ["rapor-santri", activeSantriId] });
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
      void queryClient.invalidateQueries({ queryKey: ["rapor-santri"] });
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
      void queryClient.invalidateQueries({ queryKey: ["rapor-santri", activeSantriId] });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Gagal menerbitkan rapor"
      );
    },
  });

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
            Generate, pratinjau rekap nilai &amp; kehadiran, lalu terbitkan rapor ke Portal Wali.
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
      )}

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
