import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { Award, Plus, ExternalLink, QrCode, Loader2, FileDown } from "lucide-react";
import { evaluasiService, type IjazahItem } from "../api/evaluasiService";
import { santriService } from "@/features/santri/api/services/santriService";
import { useProfilSekolah } from "@/features/sekolah/hooks/useProfilSekolah";
import { downloadBlob, sanitizeFilenameSegment } from "@/utils/download";
import { preloadLogoDataUrl } from "@/utils/pdf-logo";
import {
  SubscriptionPaywallBanner,
  extractSubscriptionError,
} from "@/components/custom/SubscriptionPaywallBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export default function IjazahPage() {
  const queryClient = useQueryClient();
  const { sekolah } = useProfilSekolah();
  const [selectedSantriId, setSelectedSantriId] = useState<string>("");
  const [exportingIjazahId, setExportingIjazahId] = useState<number | null>(null);
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueForm, setIssueForm] = useState({
    id_hasil_ujian: "",
    total_juz: "30",
    predikat: "Mumtaz",
    file_sertifikat_url: "",
  });

  const { data: santriList = [] } = useQuery({
    queryKey: ["santri-list-all"],
    queryFn: () => santriService.getAll(),
  });

  const activeSantriId = selectedSantriId
    ? Number(selectedSantriId)
    : santriList[0]?.id_santri;

  const activeSantriObj = santriList.find((s) => s.id_santri === activeSantriId);

  const handleDownloadIjazahPdf = async (ij: IjazahItem) => {
    setExportingIjazahId(ij.id_ijazah);
    try {
      const [{ pdf }, { IjazahPdfTemplate }, logoSrc] = await Promise.all([
        import("@react-pdf/renderer"),
        import("../components/IjazahPdfTemplate"),
        preloadLogoDataUrl(sekolah?.logo_url),
      ]);
      const verifyUrl = `${window.location.origin}/ijazah/verify?nomor=${encodeURIComponent(ij.nomor_ijazah)}`;
      const doc = (
        <IjazahPdfTemplate
          ijazah={ij}
          santriName={activeSantriObj?.nama_santri || "Santri"}
          sekolah={sekolah}
          logoSrc={logoSrc}
          verifyUrl={verifyUrl}
        />
      );
      const blob = await pdf(doc).toBlob();
      const safeNomor = sanitizeFilenameSegment(ij.nomor_ijazah) || "ijazah";
      downloadBlob(blob, `ijazah-${safeNomor}.pdf`);
      toast.success("PDF Ijazah berhasil diunduh");
    } catch (err) {
      console.error("Ijazah PDF export error:", err);
      toast.error("Gagal membuat PDF ijazah");
    } finally {
      setExportingIjazahId(null);
    }
  };

  const resetIssueForm = () => {
    setIssueForm({
      id_hasil_ujian: "",
      total_juz: "30",
      predikat: "Mumtaz",
      file_sertifikat_url: "",
    });
  };

  useEffect(() => {
    resetIssueForm();
  }, [activeSantriId]);

  const {
    data: ijazahList = [],
    isLoading,
    error: ijazahError,
  } = useQuery({
    queryKey: ["santri-ijazah", activeSantriId],
    queryFn: () => evaluasiService.getSantriIjazahList(activeSantriId!),
    enabled: Boolean(activeSantriId),
    retry: false,
  });

  const { data: ujianHistory = [] } = useQuery({
    queryKey: ["santri-ujian-history", activeSantriId],
    queryFn: () => evaluasiService.getSantriUjianHistory(activeSantriId!),
    enabled: Boolean(activeSantriId) && issueOpen,
  });

  const paywallInfo = extractSubscriptionError(ijazahError);
  const issuedHasilIds = useMemo(
    () => new Set(ijazahList.map((ij) => ij.id_hasil_ujian)),
    [ijazahList]
  );
  const passedUjianHistory = useMemo(
    () => ujianHistory.filter((u) => u.is_lulus),
    [ujianHistory]
  );

  const issueMutation = useMutation({
    mutationFn: () => {
      const parsedJuz = issueForm.total_juz ? Number(issueForm.total_juz) : 30;
      if (!Number.isInteger(parsedJuz) || parsedJuz < 1 || parsedJuz > 30) {
        throw new Error("Total Juz harus berupa bilangan bulat 1–30");
      }
      const trimmedUrl = issueForm.file_sertifikat_url.trim();
      if (trimmedUrl) {
        let validHttps = false;
        try {
          validHttps = new URL(trimmedUrl).protocol === "https:";
        } catch {
          validHttps = false;
        }
        if (!validHttps) {
          throw new Error("URL sertifikat harus berupa URL valid dengan protokol https://");
        }
      }
      return evaluasiService.createIjazah({
        id_hasil_ujian: Number(issueForm.id_hasil_ujian),
        total_juz: parsedJuz,
        predikat: issueForm.predikat.trim() || undefined,
        file_sertifikat_url: trimmedUrl || undefined,
      });
    },
    onSuccess: () => {
      toast.success("Ijazah / Syahadah berhasil diterbitkan");
      setIssueOpen(false);
      resetIssueForm();
      void queryClient.invalidateQueries({ queryKey: ["santri-ijazah", activeSantriId] });
    },
    onError: (err: unknown) => {
      const sub = extractSubscriptionError(err);
      toast.error(
        sub?.message ||
          (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          (err instanceof Error ? err.message : "") ||
          "Gagal menerbitkan ijazah"
      );
    },
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Award className="h-6 w-6 text-primary" />
            Syahadah &amp; Ijazah Tahfidz
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Terbitkan sertifikat ijazah dari hasil ujian yang lulus beserta tautan verifikasi publik.
          </p>
        </div>

        <Button
          size="sm"
          disabled={!activeSantriId}
          onClick={() => setIssueOpen(true)}
        >
          <Plus className="h-4 w-4 mr-1.5" /> Terbitkan Ijazah
        </Button>
      </div>

      {paywallInfo ? (
        <SubscriptionPaywallBanner title="Modul Ijazah Memerlukan Paket Aktif" errorInfo={paywallInfo} />
      ) : (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Daftar Ijazah Diterbitkan</CardTitle>
              <CardDescription className="text-xs">
                Setiap ijazah memiliki nomor sertifikat unik dan kode hash verifikasi keaslian.
              </CardDescription>
            </div>
            <div className="w-full sm:w-72">
              <Select
                value={activeSantriId ? String(activeSantriId) : ""}
                onValueChange={setSelectedSantriId}
              >
                <SelectTrigger><SelectValue placeholder="Pilih santri..." /></SelectTrigger>
                <SelectContent>
                  {santriList.map((s) => (
                    <SelectItem key={s.id_santri} value={String(s.id_santri)}>
                      {s.nama_santri}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-muted-foreground text-sm">
                <Loader2 className="h-4 w-4 animate-spin" /> Memuat daftar ijazah...
              </div>
            ) : ijazahError ? (
              <div className="py-10 text-center text-sm text-destructive border border-destructive/30 bg-destructive/5 rounded-md">
                Gagal memuat daftar ijazah:{" "}
                {(ijazahError as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                  (ijazahError instanceof Error ? ijazahError.message : "Terjadi kesalahan")}
              </div>
            ) : ijazahList.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                Belum ada ijazah yang diterbitkan untuk santri ini.
              </div>
            ) : (
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nomor Ijazah</TableHead>
                      <TableHead>Capaian</TableHead>
                      <TableHead>Predikat</TableHead>
                      <TableHead>Tanggal Terbit</TableHead>
                      <TableHead className="text-right">Verifikasi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ijazahList.map((ij) => (
                      <TableRow key={ij.id_ijazah}>
                        <TableCell className="font-mono text-xs font-semibold">
                          {ij.nomor_ijazah}
                        </TableCell>
                        <TableCell className="text-xs">{ij.total_juz} Juz</TableCell>
                        <TableCell>
                          <Badge>{ij.predikat}</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {format(new Date(ij.tanggal_diterbitkan), "dd MMM yyyy")}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs"
                              disabled={exportingIjazahId === ij.id_ijazah}
                              onClick={() => void handleDownloadIjazahPdf(ij)}
                            >
                              {exportingIjazahId === ij.id_ijazah ? (
                                <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                              ) : (
                                <FileDown className="h-3.5 w-3.5 mr-1" />
                              )}
                              Unduh PDF
                            </Button>
                            <Button asChild variant="outline" size="sm" className="h-7 text-xs">
                              <a
                                href={`/ijazah/verify?nomor=${encodeURIComponent(ij.nomor_ijazah)}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <QrCode className="h-3.5 w-3.5 mr-1" /> Cek Keaslian
                                <ExternalLink className="h-3 w-3 ml-1" />
                              </a>
                            </Button>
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

      <Dialog open={issueOpen} onOpenChange={setIssueOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Terbitkan Ijazah Santri</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Hasil Ujian Dasar Penerbitan</Label>
              <Select
                value={issueForm.id_hasil_ujian}
                onValueChange={(v) => {
                  const chosen = passedUjianHistory.find((u) => String(u.id_hasil) === v) as any;
                  const firstDetail = chosen?.detail_jawaban?.[0]?.soal_detail;
                  const estJuz =
                    firstDetail?.start_juz && firstDetail?.end_juz
                      ? Math.max(1, Math.min(30, firstDetail.end_juz - firstDetail.start_juz + 1))
                      : null;
                  setIssueForm((p) => ({
                    ...p,
                    id_hasil_ujian: v,
                    ...(chosen?.predikat ? { predikat: chosen.predikat } : {}),
                    ...(estJuz ? { total_juz: String(estJuz) } : {}),
                  }));
                }}
              >
                <SelectTrigger><SelectValue placeholder="Pilih hasil ujian yang lulus..." /></SelectTrigger>
                <SelectContent>
                  {passedUjianHistory.length === 0 ? (
                    <div className="p-2 text-xs text-muted-foreground text-center">
                      Belum ada hasil ujian lulus untuk santri ini.
                    </div>
                  ) : (
                    passedUjianHistory.map((u) => {
                      const alreadyIssued = issuedHasilIds.has(u.id_hasil);
                      return (
                        <SelectItem
                          key={u.id_hasil}
                          value={String(u.id_hasil)}
                          disabled={alreadyIssued}
                        >
                          {u.jadwal?.judul_jadwal || `Ujian #${u.id_hasil}`} — Nilai {u.nilai_akhir} ({u.predikat})
                          {alreadyIssued ? " [Sudah Terbit]" : ""}
                        </SelectItem>
                      );
                    })
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Total Juz Diakui</Label>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={issueForm.total_juz}
                  onChange={(e) => setIssueForm((p) => ({ ...p, total_juz: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Predikat</Label>
                <Input
                  value={issueForm.predikat}
                  onChange={(e) => setIssueForm((p) => ({ ...p, predikat: e.target.value }))}
                  placeholder="Mumtaz / Jayyid Jiddan"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">URL Dokumen PDF Sertifikat (opsional)</Label>
              <Input
                value={issueForm.file_sertifikat_url}
                onChange={(e) => setIssueForm((p) => ({ ...p, file_sertifikat_url: e.target.value }))}
                placeholder="https://..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIssueOpen(false)}>Batal</Button>
            <Button
              disabled={!issueForm.id_hasil_ujian || issueMutation.isPending}
              onClick={() => issueMutation.mutate()}
            >
              Terbitkan Ijazah
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
