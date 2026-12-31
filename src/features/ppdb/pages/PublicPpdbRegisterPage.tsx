import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Copy, Upload, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { PpdbFormStepper } from "../components/PpdbFormStepper";
import { usePublicMicrosite } from "../hooks/usePpdbQueries";
import { registerPublicPpdb, uploadPublicPpdbFile } from "../api/ppdb.api";
import type { BerkasJson, BerkasKey, PpdbRegisterReceipt } from "../types/ppdb.types";

const BERKAS_LIST: Array<{ key: BerkasKey; label: string; hint: string }> = [
  { key: "kk", label: "Kartu Keluarga (KK)", hint: "Format JPG, PNG, atau WebP (maks. 2 MB)" },
  { key: "akta", label: "Akta Kelahiran", hint: "Foto jelas dokumen asli atau salinan" },
  { key: "foto", label: "Pas Foto 3x4", hint: "Foto setengah badan terbaru" },
  { key: "bukti_transfer", label: "Bukti Transfer", hint: "Jika diminta oleh panitia lembaga" },
];

export default function PublicPpdbRegisterPage() {
  const { slug = "" } = useParams();
  const { data, isLoading } = usePublicMicrosite(slug);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<BerkasKey | null>(null);
  const [receipt, setReceipt] = useState<PpdbRegisterReceipt | null>(null);

  // Step 1
  const [kuotaProgramId, setKuotaProgramId] = useState<string>("");
  const [namaLengkap, setNamaLengkap] = useState("");
  const [jenisKelamin, setJenisKelamin] = useState<"LAKI_LAKI" | "PEREMPUAN">("LAKI_LAKI");
  const [tempatLahir, setTempatLahir] = useState("");
  const [tanggalLahir, setTanggalLahir] = useState("");
  const [asalSekolah, setAsalSekolah] = useState("");
  const [alamat, setAlamat] = useState("");

  // Step 2
  const [namaWali, setNamaWali] = useState("");
  const [hubunganWali, setHubunganWali] = useState("AYAH");
  const [noWaWali, setNoWaWali] = useState("");
  const [emailWali, setEmailWali] = useState("");
  const [waOptIn, setWaOptIn] = useState(true);

  // Step 3
  const [berkasJson, setBerkasJson] = useState<BerkasJson>({});

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/30 p-4 max-w-lg mx-auto pt-12 space-y-4">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (!data?.wave) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-xl border border-border bg-card p-6 text-center space-y-3">
          <h1 className="text-lg font-semibold">Pendaftaran Sedang Ditutup</h1>
          <p className="text-sm text-muted-foreground">
            Belum ada gelombang pendaftaran yang aktif saat ini.
          </p>
          <Button asChild variant="outline">
            <Link to={`/ppdb/${slug}`}>Kembali ke Informasi PPDB</Link>
          </Button>
        </div>
      </div>
    );
  }

  const effectiveKuotaId =
    kuotaProgramId || (data.programs[0] ? String(data.programs[0].id_kuota) : "");
  const selectedProgram = data.programs.find((p) => String(p.id_kuota) === effectiveKuotaId);
  const aturanBerkas = data.wave.aturan_berkas;

  const handleNextStep1 = () => {
    if (!effectiveKuotaId) {
      toast.error("Pilih program pendaftaran terlebih dahulu");
      return;
    }
    if (namaLengkap.trim().length < 3) {
      toast.error("Nama lengkap calon santri minimal 3 karakter");
      return;
    }
    setStep(2);
  };

  const handleNextStep2 = () => {
    if (namaWali.trim().length < 2) {
      toast.error("Nama orang tua / wali wajib diisi");
      return;
    }
    const digits = noWaWali.replace(/\D/g, "");
    if (digits.length < 9) {
      toast.error("Nomor WhatsApp wali tidak valid");
      return;
    }
    setStep(3);
  };

  const handleFileUpload = async (key: BerkasKey, file: File | null) => {
    if (!file) return;
    setUploadingKey(key);
    try {
      const uploaded = await uploadPublicPpdbFile(slug, file);
      setBerkasJson((prev) => ({
        ...prev,
        [key]: { ...uploaded, uploaded_at: new Date().toISOString() },
      }));
      toast.success(`Berkas ${file.name} berhasil diunggah`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Gagal mengunggah berkas");
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await registerPublicPpdb(slug, {
        id_kuota_program: Number(effectiveKuotaId),
        nama_lengkap: namaLengkap.trim(),
        jenis_kelamin: jenisKelamin,
        tempat_lahir: tempatLahir.trim() || undefined,
        tanggal_lahir: tanggalLahir || undefined,
        asal_sekolah: asalSekolah.trim() || undefined,
        alamat: alamat.trim() || undefined,
        nama_wali: namaWali.trim(),
        hubungan_wali: hubunganWali,
        no_wa_wali: noWaWali.trim(),
        email_wali: emailWali.trim() || undefined,
        wa_opt_in: waOptIn,
        berkas_json: berkasJson,
      });
      setReceipt(res);
      toast.success("Pendaftaran berhasil diterima");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Gagal mengirim pendaftaran");
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    const isWaitlist = receipt.status === "DAFTAR_TUNGGU";
    return (
      <div className="min-h-screen bg-muted/30 py-10 px-4">
        <div className="max-w-md mx-auto rounded-xl border border-border bg-card p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <div className="mx-auto h-12 w-12 rounded-full bg-[#e2f6d4] text-[#336400] flex items-center justify-center">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-foreground">
              {isWaitlist ? "Masuk Daftar Tunggu" : "Pendaftaran Diterima"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isWaitlist
                ? `Anda berada pada antrean #${receipt.urutan_daftar_tunggu}. Panitia akan menghubungi WA Anda bila kursi terbuka.`
                : "Simpan nomor registrasi berikut untuk memantau verifikasi berkas dan jadwal tes penempatan."}
            </p>
          </div>

          <div className="rounded-xl border border-[#5ea500] bg-muted/30 p-5 text-center space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Nomor Registrasi Anda</p>
            <p className="text-2xl font-bold tracking-tight text-foreground">{receipt.no_registrasi}</p>
            <Badge className="bg-[#e2f6d4] text-[#336400] hover:bg-[#e2f6d4] border-transparent">
              {receipt.wa_sent
                ? `Konfirmasi WA terkirim ke ${receipt.no_wa_masked}`
                : `Simpan nomor ini (${receipt.no_wa_masked})`}
            </Badge>
          </div>

          <div className="rounded-lg border border-border divide-y divide-border text-xs">
            <div className="p-3 flex justify-between gap-3">
              <span className="text-muted-foreground">Calon Santri</span>
              <span className="font-semibold text-foreground text-right">{receipt.nama_lengkap}</span>
            </div>
            <div className="p-3 flex justify-between gap-3">
              <span className="text-muted-foreground">Program Pilihan</span>
              <span className="font-semibold text-foreground text-right">{receipt.program}</span>
            </div>
            <div className="p-3 flex justify-between gap-3">
              <span className="text-muted-foreground">Wali Terdaftar</span>
              <span className="font-semibold text-foreground text-right">
                {receipt.nama_wali} ({receipt.hubungan_wali})
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2"
              onClick={() => {
                navigator.clipboard.writeText(receipt.no_registrasi);
                toast.success("Nomor registrasi disalin");
              }}
            >
              <Copy className="h-4 w-4" />
              Salin Nomor Registrasi
            </Button>
            <Button asChild className="w-full">
              <Link to={`/ppdb/${slug}/status?reg=${encodeURIComponent(receipt.no_registrasi)}`}>
                Pantau Status Pendaftaran
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 py-6 sm:py-10 px-4">
      <div className="max-w-lg mx-auto space-y-4">
        <Link
          to={`/ppdb/${slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke {data.sekolah.nama_sekolah}
        </Link>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border bg-muted/20 space-y-3">
            <div>
              <h1 className="text-lg font-semibold text-foreground">Formulir Pendaftaran</h1>
              <p className="text-xs text-muted-foreground">{data.wave.nama_gelombang}</p>
            </div>
            <PpdbFormStepper currentStep={step} />
          </div>

          <div className="p-5 space-y-4">
            {step === 1 && (
              <>
                <div className="space-y-1.5">
                  <Label>Program Pilihan</Label>
                  <Select value={effectiveKuotaId} onValueChange={setKuotaProgramId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih program" />
                    </SelectTrigger>
                    <SelectContent>
                      {data.programs.map((p) => (
                        <SelectItem key={p.id_kuota} value={String(p.id_kuota)}>
                          {p.nama_program}{" "}
                          {p.is_full ? "(Daftar Tunggu)" : `(Sisa ${p.sisa_kursi} kursi)`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedProgram?.is_full && (
                    <div className="rounded-lg border border-border bg-muted/40 p-3 flex items-start gap-2 text-xs text-muted-foreground">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <p>
                        Kuota {selectedProgram.nama_program} sudah terpenuhi ({selectedProgram.terisi}/{selectedProgram.kuota_maks}).
                        Pendaftaran Anda akan masuk{" "}
                        <span className="font-semibold text-foreground">
                          Daftar Tunggu (Antrean #{selectedProgram.waitlist_count + 1})
                        </span>{" "}
                        atau pilih program lain yang masih tersedia.
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label>Nama Lengkap Calon Santri</Label>
                  <Input
                    placeholder="Contoh: Muhammad Rayyan Al-Fatih"
                    value={namaLengkap}
                    onChange={(e) => setNamaLengkap(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Jenis Kelamin (Penentuan Halaqah)</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setJenisKelamin("LAKI_LAKI")}
                      className={cn(
                        jenisKelamin === "LAKI_LAKI" &&
                          "bg-[#e2f6d4] text-[#336400] border-[#5ea500] font-semibold"
                      )}
                    >
                      Putra (Ikhwan)
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setJenisKelamin("PEREMPUAN")}
                      className={cn(
                        jenisKelamin === "PEREMPUAN" &&
                          "bg-[#e2f6d4] text-[#336400] border-[#5ea500] font-semibold"
                      )}
                    >
                      Putri (Akhwat)
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Tempat Lahir</Label>
                    <Input
                      placeholder="Contoh: Bandung"
                      value={tempatLahir}
                      onChange={(e) => setTempatLahir(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Tanggal Lahir</Label>
                    <Input
                      type="date"
                      value={tanggalLahir}
                      onChange={(e) => setTanggalLahir(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Asal Sekolah (Opsional)</Label>
                  <Input
                    placeholder="Contoh: SDIT Al-Falah Bandung"
                    value={asalSekolah}
                    onChange={(e) => setAsalSekolah(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Alamat Domisili</Label>
                  <Textarea
                    rows={2}
                    placeholder="Jalan, kelurahan, kecamatan, kota"
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                  />
                </div>

                <Button type="button" className="w-full h-11" onClick={handleNextStep1}>
                  Lanjut ke Data Wali
                </Button>
              </>
            )}

            {step === 2 && (
              <>
                <div className="space-y-1.5">
                  <Label>Nama Lengkap Orang Tua / Wali</Label>
                  <Input
                    placeholder="Contoh: H. Hendra Gunawan"
                    value={namaWali}
                    onChange={(e) => setNamaWali(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Hubungan dengan Calon Santri</Label>
                  <Select value={hubunganWali} onValueChange={setHubunganWali}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AYAH">Ayah</SelectItem>
                      <SelectItem value="IBU">Ibu</SelectItem>
                      <SelectItem value="KAKEK">Kakek</SelectItem>
                      <SelectItem value="NENEK">Nenek</SelectItem>
                      <SelectItem value="PAMAN">Paman</SelectItem>
                      <SelectItem value="WALI">Wali</SelectItem>
                      <SelectItem value="LAINNYA">Lainnya</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Nomor WhatsApp Aktif (Wajib)</Label>
                  <Input
                    placeholder="0812-2345-6789"
                    value={noWaWali}
                    onChange={(e) => setNoWaWali(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Dipakai untuk bukti registrasi, jadwal tes, cek status, dan login Portal Wali OTP setelah diterima.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label>Email (Opsional)</Label>
                  <Input
                    type="email"
                    placeholder="nama@email.id"
                    value={emailWali}
                    onChange={(e) => setEmailWali(e.target.value)}
                  />
                </div>

                <label className="flex items-start gap-2.5 rounded-lg bg-[#e2f6d4]/60 dark:bg-primary/10 p-3 cursor-pointer">
                  <Checkbox
                    checked={waOptIn}
                    onCheckedChange={(chk) => setWaOptIn(Boolean(chk))}
                    className="mt-0.5"
                  />
                  <span className="text-xs text-[#336400] dark:text-primary leading-relaxed">
                    Saya setuju menerima informasi seleksi PPDB melalui WhatsApp dari panitia.
                  </span>
                </label>

                <div className="flex gap-2.5">
                  <Button type="button" variant="outline" className="w-28" onClick={() => setStep(1)}>
                    Kembali
                  </Button>
                  <Button type="button" className="flex-1 h-11" onClick={handleNextStep2}>
                    Lanjut ke Berkas
                  </Button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <p className="text-xs text-muted-foreground">
                  Format JPG, PNG, atau WebP maksimal 2 MB. Berkas opsional dapat menyusul saat daftar ulang.
                </p>

                <div className="space-y-3">
                  {BERKAS_LIST.filter(({ key }) => aturanBerkas[key] !== "NONAKTIF").map(
                    ({ key, label, hint }) => {
                      const req = aturanBerkas[key];
                      const uploaded = berkasJson[key];
                      const isUploading = uploadingKey === key;
                      return (
                        <div
                          key={key}
                          className={cn(
                            "rounded-xl border p-4 space-y-2.5",
                            uploaded ? "border-[#5ea500] bg-card" : "border-border bg-muted/10"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-medium text-foreground">{label}</p>
                              <p className="text-xs text-muted-foreground">{hint}</p>
                            </div>
                            <Badge
                              variant="secondary"
                              className={cn(
                                uploaded && "bg-[#e2f6d4] text-[#336400] dark:bg-primary/20 dark:text-primary"
                              )}
                            >
                              {uploaded ? "Terunggah" : req === "WAJIB" ? "Wajib" : "Opsional"}
                            </Badge>
                          </div>

                          <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-background px-3 py-3 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer">
                            <Upload className="h-3.5 w-3.5" />
                            <span>
                              {isUploading
                                ? "Mengunggah..."
                                : uploaded
                                  ? `${uploaded.nama_file} (Ketuk untuk ganti)`
                                  : "Pilih foto berkas dari HP"}
                            </span>
                            <Input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="sr-only"
                              disabled={isUploading}
                              onChange={(e) => handleFileUpload(key, e.target.files?.[0] || null)}
                            />
                          </label>
                        </div>
                      );
                    }
                  )}
                </div>

                <div className="flex gap-2.5 pt-1">
                  <Button type="button" variant="outline" className="w-28" onClick={() => setStep(2)}>
                    Kembali
                  </Button>
                  <Button
                    type="button"
                    className="flex-1 h-11"
                    disabled={submitting || uploadingKey !== null}
                    onClick={handleSubmit}
                  >
                    {submitting
                      ? "Mengirim..."
                      : selectedProgram?.is_full
                        ? "Masuk Daftar Tunggu"
                        : "Kirim Pendaftaran"}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
