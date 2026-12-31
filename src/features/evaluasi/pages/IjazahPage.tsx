import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  Award,
  Plus,
  ExternalLink,
  QrCode,
  Loader2,
  FileDown,
  Eye,
  CheckCircle2,
  Circle,
  Copy,
  Check,
} from "lucide-react";
import { evaluasiService, type IjazahItem } from "../api/evaluasiService";
import { santriService } from "@/features/santri/api/services/santriService";
import { useProfilSekolah } from "@/features/sekolah/hooks/useProfilSekolah";
import { downloadBlob, sanitizeFilenameSegment } from "@/utils/download";
import { preloadLogoDataUrl } from "@/utils/pdf-logo";
import { generateQrMatrix } from "../utils/qrMatrix";
import {
  SubscriptionPaywallBanner,
  extractSubscriptionError,
} from "@/components/custom/SubscriptionPaywallBanner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function InlineQrSvg({ value, size = 84 }: { value: string; size?: number }) {
  const matrix = useMemo(() => generateQrMatrix(value), [value]);
  if (!matrix) return null;
  const quiet = 2;
  const dim = matrix.length + quiet * 2;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${dim} ${dim}`}
      role="img"
      aria-label="Kode QR verifikasi keaslian ijazah"
      className="bg-white border border-border rounded p-1 shrink-0"
    >
      <rect x={0} y={0} width={dim} height={dim} fill="#ffffff" />
      {matrix.map((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <rect
              key={`${r}-${c}`}
              x={c + quiet}
              y={r + quiet}
              width={1.04}
              height={1.04}
              fill="#09090b"
            />
          ) : null
        )
      )}
    </svg>
  );
}

export default function IjazahPage() {
  const queryClient = useQueryClient();
  const { sekolah } = useProfilSekolah();
  const [selectedSantriId, setSelectedSantriId] = useState<string>("");
  const [exportingIjazahId, setExportingIjazahId] = useState<number | null>(null);
  const [previewIjazah, setPreviewIjazah] = useState<IjazahItem | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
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

  const buildVerifyUrl = (nomor: string) =>
    `${window.location.origin}/ijazah/verify?nomor=${encodeURIComponent(nomor)}`;

  const handleDownloadIjazahPdf = async (ij: IjazahItem) => {
    setExportingIjazahId(ij.id_ijazah);
    try {
      const [{ pdf }, { IjazahPdfTemplate }, logoSrc] = await Promise.all([
        import("@react-pdf/renderer"),
        import("../components/IjazahPdfTemplate"),
        preloadLogoDataUrl(sekolah?.logo_url),
      ]);
      const verifyUrl = buildVerifyUrl(ij.nomor_ijazah);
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

  const handleCopyVerifyUrl = async (nomor: string) => {
    try {
      await navigator.clipboard.writeText(buildVerifyUrl(nomor));
      setCopiedUrl(true);
      toast.success("Tautan verifikasi disalin");
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      toast.error("Tidak dapat menyalin tautan");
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
    setPreviewIjazah(null);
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

  const { data: eligibility } = useQuery({
    queryKey: ["santri-ijazah-eligibility", activeSantriId],
    queryFn: () => evaluasiService.getIjazahEligibility(activeSantriId!),
    enabled: Boolean(activeSantriId) && !ijazahError,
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
      void queryClient.invalidateQueries({ queryKey: ["santri-ijazah-eligibility", activeSantriId] });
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2 text-foreground">
            <Award className="h-6 w-6 text-primary" aria-hidden="true" />
            Syahadah &amp; Ijazah Tahfidz
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Verifikasi kelayakan santri, terbitkan ijazah ber-QR digital, dan pratinjau dokumen PDF resmi.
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
        <SubscriptionPaywallBanner
          title="Modul Ijazah Memerlukan Paket Aktif"
          errorInfo={paywallInfo}
        />
      ) : (
        <div className="space-y-6">
          {/* Santri Selector + Checklist Kelayakan */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="lg:col-span-4 border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Pilih Santri</CardTitle>
                <CardDescription className="text-xs">
                  Tampilkan status kelayakan dan riwayat ijazah santri.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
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
                        {s.nama_santri}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {eligibility && (
                  <div className="grid grid-cols-2 gap-2 text-xs tabular-nums pt-1">
                    <div className="rounded-md border border-border bg-muted/40 p-2.5">
                      <p className="text-muted-foreground">Juz Tuntas</p>
                      <p className="text-base font-bold text-foreground">
                        {eligibility.ringkasan.total_juz_selesai}
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-muted/40 p-2.5">
                      <p className="text-muted-foreground">Ujian Siap Terbit</p>
                      <p className="text-base font-bold text-foreground">
                        {eligibility.ringkasan.ujian_siap_terbit}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-8 border-border shadow-sm">
              <CardHeader className="pb-3 flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-sm">
                    Checklist Kelayakan Penerbitan Ijazah
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Evaluasi otomatis berdasarkan hasil ujian lulus, progres hafalan, duplikasi, dan sanad.
                  </CardDescription>
                </div>
                {eligibility && (
                  <Badge variant={eligibility.siap_terbit ? "default" : "secondary"}>
                    {eligibility.siap_terbit ? "Siap Diterbitkan" : "Belum Lengkap"}
                  </Badge>
                )}
              </CardHeader>
              <CardContent>
                {!eligibility ? (
                  <p className="text-xs text-muted-foreground py-4">
                    Pilih santri untuk melihat ringkasan kelayakan penerbitan ijazah.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {eligibility.checklist.map((item) => (
                      <div
                        key={item.kode}
                        className="flex items-start gap-2.5 rounded-md border border-border bg-background p-3"
                      >
                        {item.terpenuhi ? (
                          <CheckCircle2
                            className="h-4 w-4 text-primary shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-semibold text-foreground">
                            {item.label}
                          </p>
                          <p className="text-xs text-muted-foreground">{item.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Daftar Ijazah Diterbitkan */}
          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Daftar Ijazah Diterbitkan</CardTitle>
              <CardDescription className="text-xs">
                Setiap ijazah memiliki nomor unik, kode QR vektor, dan tautan verifikasi publik.
              </CardDescription>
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
                <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border rounded-md">
                  Belum ada ijazah yang diterbitkan untuk santri ini.
                </div>
              ) : (
                <div className="rounded-md border border-border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nomor Ijazah</TableHead>
                        <TableHead>Capaian</TableHead>
                        <TableHead>Predikat</TableHead>
                        <TableHead>Tanggal Terbit</TableHead>
                        <TableHead className="text-right">Dokumen &amp; Verifikasi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ijazahList.map((ij) => (
                        <TableRow key={ij.id_ijazah}>
                          <TableCell className="font-mono text-xs font-semibold">
                            {ij.nomor_ijazah}
                          </TableCell>
                          <TableCell className="text-xs tabular-nums">
                            {ij.total_juz} Juz
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{ij.predikat}</Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground tabular-nums">
                            {format(new Date(ij.tanggal_diterbitkan), "dd MMM yyyy", {
                              locale: idLocale,
                            })}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center gap-1.5 justify-end flex-wrap">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => setPreviewIjazah(ij)}
                              >
                                <Eye className="h-3.5 w-3.5 mr-1" /> Pratinjau
                              </Button>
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
                                PDF
                              </Button>
                              <Button asChild variant="outline" size="sm" className="h-7 text-xs">
                                <a
                                  href={`/ijazah/verify?nomor=${encodeURIComponent(ij.nomor_ijazah)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <QrCode className="h-3.5 w-3.5 mr-1" /> Verifikasi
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
        </div>
      )}

      {/* Certificate Preview Dialog */}
      <Dialog
        open={Boolean(previewIjazah)}
        onOpenChange={(open) => !open && setPreviewIjazah(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Pratinjau Dokumen Ijazah Tahfidz</DialogTitle>
          </DialogHeader>
          {previewIjazah && (
            <div className="space-y-4">
              <div className="border-2 border-[#336400] bg-white text-[#09090b] p-2 rounded-sm">
                <div className="border border-[#5ea500] p-6 sm:p-8 flex flex-col justify-between gap-6 min-h-[300px]">
                  <div className="text-center space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-widest">
                      {sekolah?.nama_sekolah || "HalaqahId"}
                    </p>
                    {sekolah?.kota && (
                      <p className="text-[11px] text-[#71717b]">{sekolah.kota}</p>
                    )}
                    <h2 className="text-xl sm:text-2xl font-bold tracking-wide text-[#336400] pt-2">
                      SYAHADAH &amp; IJAZAH TAHFIDZ
                    </h2>
                    <p className="text-[11px] uppercase tracking-wider text-[#71717b]">
                      Nomor: {previewIjazah.nomor_ijazah}
                    </p>
                  </div>

                  <div className="text-center space-y-2">
                    <p className="text-xs text-[#71717b]">
                      Dengan penuh rasa syukur diberikan kepada:
                    </p>
                    <p className="text-2xl sm:text-3xl font-bold border-b border-[#09090b] inline-block px-6 pb-1">
                      {previewIjazah.santri?.nama_santri || activeSantriObj?.nama_santri || "Santri"}
                    </p>
                    <p className="text-xs sm:text-sm max-w-xl mx-auto leading-relaxed pt-1">
                      Telah menyelesaikan dan lulus ujian hafalan Al-Quran sebanyak{" "}
                      <strong className="text-[#336400]">{previewIjazah.total_juz} Juz</strong>{" "}
                      dengan predikat{" "}
                      <strong className="text-[#336400]">{previewIjazah.predikat}</strong>.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-[#e4e4e7] pt-4">
                    <div className="flex items-center gap-3">
                      <InlineQrSvg value={buildVerifyUrl(previewIjazah.nomor_ijazah)} size={72} />
                      <div className="text-[11px] space-y-0.5 max-w-[220px]">
                        <p className="font-semibold uppercase">Verifikasi Digital</p>
                        <p className="text-[#71717b]">
                          Pindai QR untuk cek keaslian dokumen resmi.
                        </p>
                      </div>
                    </div>
                    <div className="text-center sm:min-w-[180px] text-xs">
                      <p className="text-[#71717b]">
                        {sekolah?.kota ? `${sekolah.kota}, ` : ""}
                        {format(new Date(previewIjazah.tanggal_diterbitkan), "dd MMMM yyyy", {
                          locale: idLocale,
                        })}
                      </p>
                      <p className="mt-0.5">{sekolah?.jabatan_kepala || "Penandatangan Resmi"}</p>
                      <div className="h-9" />
                      <p className="font-semibold border-t border-[#09090b] pt-1">
                        {previewIjazah.penandatangan?.name ||
                          sekolah?.kepala_sekolah ||
                          "Pimpinan Lembaga"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter className="flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleCopyVerifyUrl(previewIjazah.nomor_ijazah)}
                >
                  {copiedUrl ? (
                    <Check className="h-3.5 w-3.5 mr-1.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  Salin Tautan Verifikasi
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a
                    href={`/ijazah/verify?nomor=${encodeURIComponent(previewIjazah.nomor_ijazah)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink className="h-3.5 w-3.5 mr-1.5" /> Buka Verifikasi Publik
                  </a>
                </Button>
                <Button
                  size="sm"
                  disabled={exportingIjazahId === previewIjazah.id_ijazah}
                  onClick={() => void handleDownloadIjazahPdf(previewIjazah)}
                >
                  <FileDown className="h-3.5 w-3.5 mr-1.5" /> Unduh PDF
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Issue Ijazah Dialog */}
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
                  const chosen = passedUjianHistory.find((u) => String(u.id_hasil) === v) as
                    | {
                        predikat?: string;
                        detail_jawaban?: Array<{
                          soal_detail?: { start_juz?: number; end_juz?: number };
                        }>;
                      }
                    | undefined;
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
                <SelectTrigger>
                  <SelectValue placeholder="Pilih hasil ujian yang lulus..." />
                </SelectTrigger>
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
                onChange={(e) =>
                  setIssueForm((p) => ({ ...p, file_sertifikat_url: e.target.value }))
                }
                placeholder="https://..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIssueOpen(false)}>
              Batal
            </Button>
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
