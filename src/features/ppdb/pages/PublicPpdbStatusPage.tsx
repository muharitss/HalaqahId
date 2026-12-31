import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, Calendar, CheckCircle2, MessageCircle, Search, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { PpdbStatusBadge } from "../components/PpdbStatusBadge";
import {
  lookupPublicPpdbStatus,
  submitPublicPpdbRevision,
  uploadPublicPpdbFile,
} from "../api/ppdb.api";
import type { BerkasJson, BerkasKey, PpdbPublicStatusData } from "../types/ppdb.types";

const DOC_LABEL: Record<BerkasKey, string> = {
  kk: "Kartu Keluarga (KK)",
  akta: "Akta Kelahiran",
  foto: "Pas Foto 3x4",
  bukti_transfer: "Bukti Transfer",
};

function formatDateId(val: string | null | undefined) {
  if (!val) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(val));
}

export default function PublicPpdbStatusPage() {
  const { slug = "" } = useParams();
  const [searchParams] = useSearchParams();
  const [noReg, setNoReg] = useState(searchParams.get("reg") || "");
  const [last4, setLast4] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PpdbPublicStatusData | null>(null);
  const [revisionUploads, setRevisionUploads] = useState<BerkasJson>({});
  const [uploadingKey, setUploadingKey] = useState<BerkasKey | null>(null);
  const [sendingRevision, setSendingRevision] = useState(false);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const data = await lookupPublicPpdbStatus(slug, noReg.trim(), last4.trim());
      setResult(data);
      setRevisionUploads({});
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Data pendaftaran tidak ditemukan");
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadRevision = async (key: BerkasKey, file: File | null) => {
    if (!file) return;
    setUploadingKey(key);
    try {
      const up = await uploadPublicPpdbFile(slug, file);
      setRevisionUploads((prev) => ({ ...prev, [key]: up }));
      toast.success(`File ${file.name} siap dikirim`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Gagal mengunggah berkas");
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSubmitRevision = async () => {
    if (Object.keys(revisionUploads).length === 0) {
      toast.error("Unggah minimal satu berkas perbaikan terlebih dahulu");
      return;
    }
    setSendingRevision(true);
    try {
      await submitPublicPpdbRevision(slug, {
        no_registrasi: noReg.trim().toUpperCase(),
        last4_wa: last4.trim(),
        berkas_json: revisionUploads,
      });
      toast.success("Berkas perbaikan berhasil dikirim");
      await handleSearch();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Gagal mengirim revisi berkas");
    } finally {
      setSendingRevision(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30 py-8 px-4">
      <div className="max-w-lg mx-auto space-y-4">
        <Link
          to={`/ppdb/${slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Halaman PPDB
        </Link>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="p-5 border-b border-border bg-muted/20 space-y-1">
            <h1 className="text-lg font-semibold text-foreground">Cek Status Pendaftaran</h1>
            <p className="text-xs text-muted-foreground">
              Masukkan nomor registrasi dan 4 digit terakhir nomor WhatsApp wali yang terdaftar.
            </p>
          </div>

          <form onSubmit={handleSearch} className="p-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-8 space-y-1">
                <Label className="text-xs">Nomor Registrasi</Label>
                <Input
                  placeholder="PPDB-2026-0001"
                  value={noReg}
                  onChange={(e) => setNoReg(e.target.value)}
                />
              </div>
              <div className="sm:col-span-4 space-y-1">
                <Label className="text-xs">4 Digit Akhir WA</Label>
                <Input
                  placeholder="6789"
                  maxLength={4}
                  value={last4}
                  onChange={(e) => setLast4(e.target.value.replace(/\D/g, ""))}
                />
              </div>
            </div>
            <Button type="submit" className="w-full gap-2" disabled={loading}>
              <Search className="h-4 w-4" />
              {loading ? "Mencari..." : "Lihat Status Pendaftaran"}
            </Button>
          </form>
        </div>

        {result && (
          <div className="rounded-xl border border-border bg-card p-5 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">{result.nama_lengkap}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {result.no_registrasi} · {result.program_pilihan} · {result.nama_gelombang}
                </p>
              </div>
              <PpdbStatusBadge status={result.status} />
            </div>

            {/* Revision Alert & Partial Reupload */}
            {result.status === "PERLU_REVISI_BERKAS" && (
              <div className="space-y-3">
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3.5 space-y-1">
                  <p className="text-sm font-semibold text-destructive flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4" />
                    {result.revisi_berkas_fields.length} Berkas Perlu Diunggah Ulang
                  </p>
                  <p className="text-xs text-destructive/90 leading-relaxed">
                    Catatan panitia: {result.catatan_revisi}. Berkas lain sudah aman dan tidak perlu diisi ulang.
                  </p>
                </div>

                {result.revisi_berkas_fields.map((key) => (
                  <div key={key} className="rounded-lg border border-destructive/40 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">{DOC_LABEL[key]}</span>
                      <span className="font-medium text-destructive">Perlu Revisi</span>
                    </div>
                    <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-destructive/40 bg-muted/20 px-3 py-3 text-xs font-medium text-destructive cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      <span>
                        {uploadingKey === key
                          ? "Mengunggah..."
                          : revisionUploads[key]
                            ? `${revisionUploads[key]?.nama_file} (Siap dikirim)`
                            : `Ketuk untuk foto ulang ${DOC_LABEL[key]}`}
                      </span>
                      <Input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={uploadingKey !== null}
                        onChange={(e) => handleUploadRevision(key, e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>
                ))}

                <Button
                  type="button"
                  className="w-full"
                  disabled={sendingRevision || Object.keys(revisionUploads).length === 0}
                  onClick={handleSubmitRevision}
                >
                  {sendingRevision ? "Mengirim..." : "Kirim Ulang Berkas Perbaikan"}
                </Button>
              </div>
            )}

            {/* Jadwal Tes Highlight */}
            {result.sesi_tes && (
              <div className="rounded-lg border border-[#5ea500] bg-[#e2f6d4]/50 dark:bg-primary/15 p-3.5 space-y-1">
                <p className="text-xs font-semibold text-[#336400] dark:text-primary flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Jadwal Tes Penempatan Anda
                </p>
                <p className="text-xs text-foreground leading-relaxed">
                  {formatDateId(result.sesi_tes.tanggal)} · {result.sesi_tes.jam_mulai}-
                  {result.sesi_tes.jam_selesai} WIB
                  <br />
                  {result.sesi_tes.mode_label}
                  {result.sesi_tes.lokasi_atau_link ? ` · ${result.sesi_tes.lokasi_atau_link}` : ""}
                  <br />
                  Penguji: {result.sesi_tes.nama_penguji}
                </p>
              </div>
            )}

            {/* Hasil Kelulusan */}
            {result.hasil && (
              <div className="rounded-lg border border-[#a3d977] bg-[#e2f6d4]/60 dark:bg-primary/15 p-3.5 space-y-1">
                <p className="text-xs font-semibold text-[#336400] dark:text-primary flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Hasil Seleksi & Penempatan
                </p>
                <p className="text-xs text-foreground leading-relaxed">
                  Program: <span className="font-semibold">{result.hasil.program}</span>
                  {result.hasil.level ? ` (${result.hasil.level})` : ""}
                  <br />
                  Halaqah: <span className="font-semibold">{result.hasil.halaqah || "Menunggu penempatan"}</span>
                  {result.hasil.nis ? (
                    <>
                      <br />
                      NIS: <span className="font-semibold">{result.hasil.nis}</span>
                    </>
                  ) : null}
                </p>
              </div>
            )}

            {/* Timeline */}
            <div className="space-y-3 pt-1">
              {result.timeline.map((step) => (
                <div key={step.step} className="flex items-start gap-3">
                  <span
                    className={cn(
                      "mt-1 h-2.5 w-2.5 rounded-full shrink-0",
                      step.state === "done" && "bg-[#336400] dark:bg-primary",
                      step.state === "active" && "bg-[#5ea500] dark:bg-primary",
                      step.state === "warning" && "bg-destructive",
                      step.state === "pending" && "bg-border"
                    )}
                  />
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-xs",
                        step.state === "active" || step.state === "warning"
                          ? "font-semibold text-foreground"
                          : "font-medium text-muted-foreground"
                      )}
                    >
                      {step.label}
                    </p>
                    <p className="text-xs text-muted-foreground">{step.meta}</p>
                  </div>
                </div>
              ))}
            </div>

            {result.wa_panitia_link && (
              <Button asChild variant="outline" className="w-full gap-2">
                <a href={result.wa_panitia_link} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" />
                  Hubungi Panitia via WhatsApp
                </a>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
