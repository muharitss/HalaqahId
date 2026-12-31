import { useState, useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { Loader2, Copy, Check, Award } from "lucide-react";
import { toast } from "sonner";
import {
  evaluasiService,
  type IjazahVerificationResult,
} from "../api/evaluasiService";
import { getErrorMessage } from "@/utils/error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function isSafeLogoUrl(url?: string | null): url is string {
  if (!url) return false;
  if (/^data:image\/(png|jpe?g|webp);base64,/i.test(url)) return true;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

function getMonogram(name: string): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "H";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
}

function formatJenisLembaga(jenis?: string | null): string | null {
  if (!jenis) return null;
  return jenis
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export default function VerifyIjazahPage() {
  const { nomor } = useParams<{ nomor?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const rawNomor = nomor ?? searchParams.get("nomor") ?? "";
  const activeNomor = rawNomor ? safeDecode(rawNomor).trim() : "";

  const [queryNomor, setQueryNomor] = useState(activeNomor);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<IjazahVerificationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const runVerification = async (targetNomor: string) => {
    const clean = targetNomor.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await evaluasiService.verifyIjazahPublic(clean);
      setResult(data);
    } catch (err: unknown) {
      setResult(null);
      setErrorMsg(
        getErrorMessage(
          err,
          "Nomor yang dimasukkan tidak terdaftar atau telah dicabut. Pastikan kode sesuai dokumen asli."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeNomor) {
      setQueryNomor(activeNomor);
      void runVerification(activeNomor);
    }
  }, [activeNomor]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = queryNomor.trim();
    if (!clean) return;
    if (clean === activeNomor && !nomor) {
      void runVerification(clean);
      return;
    }
    navigate(`/ijazah/verify?nomor=${encodeURIComponent(clean)}`);
  };

  const handleResetAndFocus = () => {
    setErrorMsg(null);
    setQueryNomor("");
    inputRef.current?.focus();
  };

  const handleCopyLink = async () => {
    const targetNomor = result?.nomor_ijazah || activeNomor || queryNomor.trim();
    const url = targetNomor
      ? `${window.location.origin}/ijazah/verify?nomor=${encodeURIComponent(targetNomor)}`
      : window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Tautan verifikasi disalin");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Tidak dapat menyalin tautan");
    }
  };

  const lembaga = result?.lembaga;
  const schoolName = lembaga?.nama_sekolah || result?.nama_sekolah || "";
  const jenisLabel = formatJenisLembaga(lembaga?.jenis_lembaga);
  const signerName = result?.penandatangan || lembaga?.kepala_sekolah;
  const signerTitle = lembaga?.jabatan_kepala || "Penandatangan Resmi";
  const institutionMeta = [
    lembaga?.kota,
    jenisLabel,
    signerName ? `${signerTitle}: ${signerName}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-background text-[#09090B] dark:text-foreground px-4 py-6 sm:py-10">
      <Helmet>
        <title>Verifikasi Ijazah Tahfidz | Halaqah.id</title>
      </Helmet>

      <div className="mx-auto w-full max-w-3xl space-y-6">
        {/* Top bar: brand + inline lookup form */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-sm font-bold text-[#09090B] dark:text-foreground hover:opacity-90 transition-opacity shrink-0"
          >
            <span className="h-8 w-8 rounded-lg bg-[#336400] text-white font-bold text-xs flex items-center justify-center shrink-0">
              H
            </span>
            <span className="hidden sm:inline">
              Halaqah.id · Portal Verifikasi Ijazah Publik
            </span>
            <span className="sm:hidden">Halaqah.id · Verifikasi Publik</span>
          </Link>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <Input
              ref={inputRef}
              value={queryNomor}
              onChange={(e) => setQueryNomor(e.target.value)}
              placeholder="Contoh: PTH/2026/0001"
              aria-label="Nomor ijazah"
              className="font-mono text-sm h-9 bg-white dark:bg-card border-[#E4E4E7] dark:border-border rounded-lg sm:w-52"
            />
            <Button
              type="submit"
              disabled={loading || !queryNomor.trim()}
              className="h-9 rounded-lg bg-[#336400] hover:bg-[#285000] text-white text-xs font-semibold px-4 shrink-0"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
              <span className="hidden sm:inline">Periksa</span>
              <span className="sm:hidden">Cek</span>
            </Button>
          </form>
        </header>

        <main aria-live="polite" className="space-y-4">
          {loading && !result && (
            <div className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-10 flex items-center justify-center gap-2.5 text-sm text-[#52525B]">
              <Loader2 className="h-4 w-4 animate-spin text-[#336400]" />
              Memeriksa keaslian dokumen ijazah...
            </div>
          )}

          {/* Official Credential Pass */}
          {result && result.valid && (
            <section className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card overflow-hidden">
              {/* Verified Banner */}
              <div className="bg-[#E2F6D4] border-b border-[#5EA500]/50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-9 w-9 rounded-full bg-[#336400] text-white font-bold text-sm flex items-center justify-center shrink-0"
                  >
                    ✓
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#336400] tracking-tight">
                      SAH &amp; TERVERIFIKASI
                    </p>
                    <p className="text-xs text-[#336400] hidden sm:block">
                      Dokumen asli tercatat pada sistem resmi Halaqah.id
                    </p>
                    {result.terverifikasi_pada && (
                      <p className="text-xs text-[#336400] sm:hidden tabular-nums">
                        {format(
                          new Date(result.terverifikasi_pada),
                          "dd MMM yyyy · HH:mm",
                          { locale: idLocale }
                        )}{" "}
                        WIB
                      </p>
                    )}
                  </div>
                </div>

                {result.terverifikasi_pada && (
                  <p className="text-xs font-medium text-[#336400] tabular-nums hidden sm:block shrink-0">
                    Diverifikasi{" "}
                    {format(
                      new Date(result.terverifikasi_pada),
                      "dd MMM yyyy · HH:mm",
                      { locale: idLocale }
                    )}{" "}
                    WIB
                  </p>
                )}
              </div>

              {/* Institution Identity Strip */}
              <div className="px-5 sm:px-6 py-4 border-b border-[#E4E4E7] dark:border-border flex items-center gap-3.5">
                {isSafeLogoUrl(lembaga?.logo_url) ? (
                  <img
                    src={lembaga.logo_url}
                    alt={`Logo ${schoolName}`}
                    className="h-11 w-11 rounded-lg object-contain bg-white border border-[#E4E4E7] p-1 shrink-0"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="h-11 w-11 rounded-lg bg-[#E2F6D4] border border-[#5EA500] text-[#336400] font-bold text-sm flex items-center justify-center shrink-0"
                  >
                    {getMonogram(schoolName || "HalaqahId")}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-base font-bold text-[#09090B] dark:text-foreground truncate">
                    {schoolName}
                  </p>
                  {institutionMeta && (
                    <p className="text-xs text-[#52525B] dark:text-muted-foreground truncate">
                      {institutionMeta}
                    </p>
                  )}
                </div>
              </div>

              {/* Holder & Metadata */}
              <div className="px-5 sm:px-6 py-5 space-y-5">
                <div className="space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52525B] dark:text-muted-foreground">
                    Pemegang Ijazah Tahfidz
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#09090B] dark:text-foreground">
                    {result.nama_santri}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E2F6D4] px-3 py-1 text-xs font-semibold text-[#336400] tabular-nums">
                      <span aria-hidden="true">✓</span> {result.total_juz} Juz Al-Qur&rsquo;an
                    </span>
                    <span className="inline-flex items-center rounded-full bg-[#F4F4F5] dark:bg-muted border border-[#E4E4E7] dark:border-border px-3 py-1 text-xs font-semibold text-[#09090B] dark:text-foreground">
                      Predikat: {result.predikat}
                    </span>
                  </div>
                </div>

                <div className="border-t border-[#E4E4E7] dark:border-border pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="space-y-0.5">
                    <p className="text-xs text-[#52525B] dark:text-muted-foreground">
                      Nomor Ijazah
                    </p>
                    <p className="font-mono font-bold text-[#09090B] dark:text-foreground">
                      {result.nomor_ijazah}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-[#52525B] dark:text-muted-foreground">
                      Tanggal Terbit
                    </p>
                    <p className="font-bold text-[#09090B] dark:text-foreground tabular-nums">
                      {format(new Date(result.tanggal_diterbitkan), "dd MMMM yyyy", {
                        locale: idLocale,
                      })}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-[#52525B] dark:text-muted-foreground">
                      Capaian
                    </p>
                    <p className="font-bold text-[#09090B] dark:text-foreground tabular-nums">
                      Tahfidz {result.total_juz} Juz
                    </p>
                  </div>
                  {signerName && (
                    <div className="space-y-0.5">
                      <p className="text-xs text-[#52525B] dark:text-muted-foreground">
                        {signerTitle}
                      </p>
                      <p className="font-bold text-[#09090B] dark:text-foreground">
                        {signerName}
                      </p>
                    </div>
                  )}
                </div>

                {/* Cryptographic Hash & Copy Link */}
                <div className="rounded-lg border border-[#E4E4E7] dark:border-border bg-[#FAFAFA] dark:bg-muted/40 px-4 py-3 flex items-center justify-between gap-3">
                  <p className="font-mono text-xs text-[#52525B] dark:text-muted-foreground break-all min-w-0">
                    Hash: {result.verification_hash}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleCopyLink()}
                    className="hidden sm:inline-flex h-8 rounded-lg bg-white dark:bg-card border-[#E4E4E7] dark:border-border text-xs font-medium shrink-0"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 mr-1.5 text-[#336400]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 mr-1.5" />
                    )}
                    Salin Tautan
                  </Button>
                </div>

                <Button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="sm:hidden w-full h-10 rounded-lg bg-[#336400] hover:bg-[#285000] text-white text-xs font-semibold"
                >
                  {copied ? (
                    <Check className="h-4 w-4 mr-1.5" />
                  ) : (
                    <Copy className="h-4 w-4 mr-1.5" />
                  )}
                  Salin Tautan Verifikasi
                </Button>
              </div>
            </section>
          )}

          {/* Error State Card */}
          {errorMsg && (
            <section className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <span
                  aria-hidden="true"
                  className="h-9 w-9 rounded-full bg-[#FEE2E2] text-[#991B1B] font-bold text-sm flex items-center justify-center shrink-0 mt-0.5"
                >
                  ✕
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-[#991B1B]">
                    Kode Ijazah Tidak Ditemukan
                  </p>
                  <p className="text-xs text-[#52525B] leading-relaxed">
                    {errorMsg}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetAndFocus}
                className="h-9 rounded-lg bg-white border-[#E4E4E7] text-xs font-semibold text-[#09090B] shrink-0"
              >
                Periksa Kode Lain
              </Button>
            </section>
          )}

          {/* Initial Idle Prompt */}
          {!activeNomor && !loading && !result && !errorMsg && (
            <section className="rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card p-8 sm:p-10 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-xl bg-[#E2F6D4] border border-[#5EA500] text-[#336400] flex items-center justify-center">
                <Award className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-[#09090B] dark:text-foreground">
                Verifikasi Keaslian Ijazah Tahfidz
              </h1>
              <p className="text-sm text-[#52525B] dark:text-muted-foreground max-w-md mx-auto leading-relaxed">
                Masukkan nomor ijazah pada kolom di atas atau pindai kode QR pada sertifikat resmi untuk memeriksa keabsahan dokumen.
              </p>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
