import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  Plus,
  ExternalLink,
  Loader2,
  FileDown,
  Copy,
  Check,
  Award,
} from "lucide-react";
import { evaluasiService } from "../api/evaluasiService";
import { santriService } from "@/features/santri/api/services/santriService";
import { useProfilSekolah } from "@/features/sekolah/hooks/useProfilSekolah";
import { downloadBlob, sanitizeFilenameSegment } from "@/utils/download";
import { preloadLogoDataUrl } from "@/utils/pdf-logo";
import { generateQrMatrix } from "../utils/qrMatrix";
import {
  SubscriptionPaywallBanner,
  extractSubscriptionError,
} from "@/components/custom/SubscriptionPaywallBanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

const ARABIC_FONT_STYLE = { fontFamily: "'Scheherazade New', 'Amiri', serif" };

function getMonogram(name: string): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "H";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
}

function InlineQrSvg({ value, size = 80 }: { value: string; size?: number }) {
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
      className="bg-white border border-[#E4E4E7] rounded p-1 shrink-0"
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
  const [selectedIjazahId, setSelectedIjazahId] = useState<number | null>(null);
  const [exportingIjazahId, setExportingIjazahId] = useState<number | null>(null);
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
    setSelectedIjazahId(null);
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

  useEffect(() => {
    if (ijazahList.length === 0) {
      setSelectedIjazahId(null);
      return;
    }
    if (!selectedIjazahId || !ijazahList.some((ij) => ij.id_ijazah === selectedIjazahId)) {
      setSelectedIjazahId(ijazahList[0].id_ijazah);
    }
  }, [ijazahList, selectedIjazahId]);

  const activeIjazah = useMemo(
    () => ijazahList.find((ij) => ij.id_ijazah === selectedIjazahId) || ijazahList[0] || null,
    [ijazahList, selectedIjazahId]
  );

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

  const handleDownloadIjazahPdf = async (ij = activeIjazah) => {
    if (!ij) return;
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
    onSuccess: (created) => {
      toast.success("Ijazah / Syahadah berhasil diterbitkan");
      setIssueOpen(false);
      resetIssueForm();
      if (created?.id_ijazah) {
        setSelectedIjazahId(created.id_ijazah);
      }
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

  const schoolName = sekolah?.nama_sekolah || "HalaqahId";
  const schoolMeta = [schoolName, sekolah?.kota].filter(Boolean).join(" · ");

  return (
    <div className="space-y-6">
      {/* Header matching FigCraft Page 04 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#09090B] dark:text-foreground">
            Ijazah &amp; Syahadah Tahfidz
          </h1>
          <p className="text-sm text-[#52525B] dark:text-muted-foreground mt-1">
            Validasi kelayakan penerbitan dan pratinjau dokumen resmi ber-QR verifikasi publik.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Select
            value={activeSantriId ? String(activeSantriId) : ""}
            onValueChange={setSelectedSantriId}
          >
            <SelectTrigger
              aria-label="Pilih santri"
              className="h-9 w-52 rounded-lg bg-white dark:bg-card border-[#E4E4E7] dark:border-border text-xs font-semibold"
            >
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

          <Button
            size="sm"
            disabled={!activeSantriId}
            onClick={() => setIssueOpen(true)}
            className="h-9 rounded-lg bg-[#336400] hover:bg-[#285000] text-white text-xs font-semibold"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Terbitkan Ijazah
          </Button>
        </div>
      </div>

      {paywallInfo ? (
        <SubscriptionPaywallBanner
          title="Modul Ijazah Memerlukan Paket Aktif"
          errorInfo={paywallInfo}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4/12: Checklist Kelayakan + Ijazah Terbit */}
          <div className="lg:col-span-4 space-y-5">
            <section className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#09090B] dark:text-foreground">
                  Checklist Kelayakan
                </h2>
                {eligibility && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold shrink-0 ${
                      eligibility.siap_terbit
                        ? "bg-[#E2F6D4] text-[#336400]"
                        : "bg-[#F4F4F5] text-[#52525B]"
                    }`}
                  >
                    <span aria-hidden="true">
                      {eligibility.siap_terbit ? "✓" : "○"}
                    </span>
                    {eligibility.siap_terbit ? "Siap Diterbitkan" : "Belum Lengkap"}
                  </span>
                )}
              </div>

              {!eligibility ? (
                <p className="text-xs text-[#52525B] dark:text-muted-foreground py-3">
                  Pilih santri untuk melihat ringkasan kelayakan penerbitan ijazah.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {eligibility.checklist.map((item) => (
                    <div
                      key={item.kode}
                      className="rounded-lg border border-[#E4E4E7] dark:border-border bg-[#FAFAFA] dark:bg-muted/30 px-3.5 py-2.5 space-y-0.5"
                    >
                      <p
                        className={`text-xs font-bold flex items-center gap-1.5 ${
                          item.terpenuhi
                            ? "text-[#336400] dark:text-[#7ccf00]"
                            : "text-[#52525B] dark:text-muted-foreground"
                        }`}
                      >
                        <span aria-hidden="true">{item.terpenuhi ? "✓" : "○"}</span>
                        <span>{item.label}</span>
                      </p>
                      <p className="text-xs text-[#52525B] dark:text-muted-foreground pl-4">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#09090B] dark:text-foreground">
                  Ijazah Terbit
                </h2>
                <span className="inline-flex items-center rounded-full bg-[#F4F4F5] dark:bg-muted border border-[#E4E4E7] dark:border-border px-2 py-0.5 text-[11px] font-semibold text-[#52525B] tabular-nums">
                  {ijazahList.length}
                </span>
              </div>

              {isLoading ? (
                <div className="py-8 flex items-center justify-center gap-2 text-[#52525B] text-xs">
                  <Loader2 className="h-4 w-4 animate-spin" /> Memuat daftar ijazah...
                </div>
              ) : ijazahError ? (
                <div className="py-5 px-3 text-center text-xs text-[#991B1B] border border-[#FECACA] bg-[#FEF2F2] rounded-lg">
                  Gagal memuat daftar ijazah:{" "}
                  {(ijazahError as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                    (ijazahError instanceof Error ? ijazahError.message : "Terjadi kesalahan")}
                </div>
              ) : ijazahList.length === 0 ? (
                <div className="py-6 px-3 text-center text-xs text-[#52525B] border border-dashed border-[#E4E4E7] rounded-lg">
                  Belum ada ijazah yang diterbitkan untuk santri ini.
                </div>
              ) : (
                <div className="space-y-2.5" role="listbox" aria-label="Daftar ijazah terbit">
                  {ijazahList.map((ij) => {
                    const isSelected = activeIjazah?.id_ijazah === ij.id_ijazah;
                    const nama = ij.santri?.nama_santri || activeSantriObj?.nama_santri || "Santri";
                    return (
                      <button
                        key={ij.id_ijazah}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => setSelectedIjazahId(ij.id_ijazah)}
                        className={`w-full text-left rounded-lg border px-3.5 py-2.5 transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#E2F6D4] border-[#5EA500]"
                            : "bg-[#FAFAFA] dark:bg-muted/30 border-[#E4E4E7] dark:border-border hover:bg-[#F4F4F5]"
                        }`}
                      >
                        <p className="text-xs font-bold text-[#09090B] truncate">
                          <span className="font-mono">{ij.nomor_ijazah}</span> · {nama}
                        </p>
                        <p
                          className={`text-xs mt-0.5 tabular-nums ${
                            isSelected ? "text-[#336400] font-medium" : "text-[#52525B]"
                          }`}
                        >
                          {ij.total_juz} Juz · {ij.predikat} ·{" "}
                          {format(new Date(ij.tanggal_diterbitkan), "dd MMM yyyy", {
                            locale: idLocale,
                          })}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Right 8/12: Action Bar + A4 Landscape Mat Stage Preview */}
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <h2 className="text-sm font-bold text-[#09090B] dark:text-foreground">
                  Pratinjau Dokumen Resmi (A4 Lanskap)
                </h2>
                {activeIjazah && (
                  <span className="inline-flex items-center rounded-md border border-[#E4E4E7] dark:border-border bg-[#F4F4F5] dark:bg-muted px-2.5 py-0.5 font-mono text-xs font-semibold text-[#09090B] dark:text-foreground">
                    {activeIjazah.nomor_ijazah}
                  </span>
                )}
              </div>

              {activeIjazah && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-lg bg-white dark:bg-card border-[#E4E4E7] dark:border-border text-xs font-medium"
                    onClick={() => void handleCopyVerifyUrl(activeIjazah.nomor_ijazah)}
                  >
                    {copiedUrl ? (
                      <Check className="h-3.5 w-3.5 mr-1.5 text-[#336400]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 mr-1.5" />
                    )}
                    Salin Tautan
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-lg bg-white dark:bg-card border-[#E4E4E7] dark:border-border text-xs font-medium"
                  >
                    <a
                      href={`/ijazah/verify?nomor=${encodeURIComponent(activeIjazah.nomor_ijazah)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Verifikasi Publik
                      <ExternalLink className="h-3 w-3 ml-1.5" />
                    </a>
                  </Button>
                  <Button
                    size="sm"
                    className="h-8 rounded-lg bg-[#336400] hover:bg-[#285000] text-white text-xs font-semibold"
                    disabled={exportingIjazahId === activeIjazah.id_ijazah}
                    onClick={() => void handleDownloadIjazahPdf(activeIjazah)}
                  >
                    {exportingIjazahId === activeIjazah.id_ijazah ? (
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <FileDown className="h-3.5 w-3.5 mr-1.5" />
                    )}
                    Unduh PDF
                  </Button>
                </div>
              )}
            </div>

            {/* Mat Stage */}
            <div className="rounded-xl border border-[#E4E4E7] dark:border-border bg-[#F4F4F5] dark:bg-muted/40 p-4 sm:p-6 lg:p-8">
              {activeIjazah ? (
                <div className="border-2 border-[#336400] bg-white text-[#09090B] p-2 sm:p-2.5">
                  <div className="border border-[#5EA500] p-6 sm:p-9 flex flex-col justify-between gap-7 min-h-[420px]">
                    {/* Top: Logo + School + Basmalah + Title */}
                    <div className="text-center space-y-2">
                      <div className="h-9 w-9 rounded-lg border border-[#5EA500] text-[#336400] font-bold text-xs mx-auto flex items-center justify-center">
                        {getMonogram(schoolName)}
                      </div>
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-[#52525B]">
                        {schoolMeta}
                      </p>
                      <p
                        dir="rtl"
                        style={ARABIC_FONT_STYLE}
                        className="text-2xl sm:text-3xl text-[#336400] leading-relaxed pt-1"
                      >
                        بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                      </p>
                      <h3 className="text-lg sm:text-xl font-bold tracking-wide text-[#09090B]">
                        SYAHADAH &amp; IJAZAH TAHFIDZ AL-QUR&rsquo;AN
                      </h3>
                      <div>
                        <span className="inline-flex items-center rounded-full bg-[#E2F6D4] px-3.5 py-1 font-mono text-xs font-semibold text-[#336400]">
                          No. {activeIjazah.nomor_ijazah}
                        </span>
                      </div>
                    </div>

                    {/* Center: Recipient & Statement */}
                    <div className="text-center space-y-2">
                      <p className="text-2xl sm:text-3xl font-bold text-[#09090B] tracking-tight">
                        {activeIjazah.santri?.nama_santri ||
                          activeSantriObj?.nama_santri ||
                          "Santri"}
                      </p>
                      <div
                        className="w-16 h-0.5 bg-[#5EA500] mx-auto"
                        aria-hidden="true"
                      />
                      <p className="text-xs sm:text-sm max-w-xl mx-auto leading-relaxed text-[#09090B] pt-2">
                        Telah menyelesaikan hafalan Al-Qur&rsquo;an{" "}
                        <strong className="text-[#336400]">
                          {activeIjazah.total_juz} Juz
                        </strong>{" "}
                        dengan predikat{" "}
                        <strong className="text-[#336400]">
                          {activeIjazah.predikat}
                        </strong>{" "}
                        pada tanggal{" "}
                        <span className="tabular-nums">
                          {format(
                            new Date(activeIjazah.tanggal_diterbitkan),
                            "dd MMMM yyyy",
                            { locale: idLocale }
                          )}
                        </span>{" "}
                        serta tercatat pada sistem resmi {schoolName}.
                      </p>
                    </div>

                    {/* Footer: QR + Verify URL + Signature */}
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pt-2">
                      <div className="flex items-center gap-3">
                        <InlineQrSvg
                          value={buildVerifyUrl(activeIjazah.nomor_ijazah)}
                          size={76}
                        />
                        <p className="text-[10px] font-mono text-[#52525B] max-w-[200px] break-all">
                          {`halaqah.id/ijazah/verify?nomor=${activeIjazah.nomor_ijazah}`}
                        </p>
                      </div>

                      <div className="text-center sm:min-w-[190px] text-xs">
                        <div className="h-8" />
                        <p className="font-bold text-[#09090B] border-t border-[#09090B] pt-1.5">
                          {activeIjazah.penandatangan?.name ||
                            sekolah?.kepala_sekolah ||
                            "Pimpinan Lembaga"}
                        </p>
                        <p className="text-[11px] text-[#52525B] mt-0.5">
                          {sekolah?.jabatan_kepala || `Mudir ${schoolName}`}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-[#E4E4E7] bg-white dark:bg-card min-h-[360px] flex flex-col items-center justify-center p-8 text-center space-y-2">
                  <Award className="h-10 w-10 text-[#52525B] opacity-40" aria-hidden="true" />
                  <p className="text-sm font-bold text-[#09090B] dark:text-foreground">
                    Belum Ada Pratinjau Ijazah
                  </p>
                  <p className="text-xs text-[#52525B] dark:text-muted-foreground max-w-sm">
                    Pilih ijazah terbit di panel kiri atau terbitkan ijazah baru setelah seluruh syarat kelayakan terpenuhi.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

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
              className="bg-[#336400] hover:bg-[#285000] text-white"
            >
              Terbitkan Ijazah
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
