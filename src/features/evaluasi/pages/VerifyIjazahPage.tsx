import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  ShieldCheck,
  Search,
  Award,
  AlertCircle,
  ArrowLeft,
  Loader2,
  Building2,
  Copy,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import {
  evaluasiService,
  type IjazahVerificationResult,
} from "../api/evaluasiService";
import { getErrorMessage } from "@/utils/error";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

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
        getErrorMessage(err, "Nomor ijazah tidak ditemukan atau tidak valid.")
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
  const jenisLabel = formatJenisLembaga(lembaga?.jenis_lembaga);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center px-4 py-8">
      <Helmet>
        <title>Verifikasi Ijazah Tahfidz | Halaqah.id</title>
      </Helmet>

      <div className="w-full max-w-xl space-y-5">
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/"
            className="inline-flex items-center text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            Kembali ke Beranda
          </Link>
          <Badge variant="outline" className="text-xs">
            Verifikasi Resmi
          </Badge>
        </div>

        <Card className="border-border shadow-sm">
          <CardHeader className="text-center space-y-2 pb-4">
            <div className="mx-auto w-11 h-11 rounded-lg bg-muted text-primary flex items-center justify-center border border-border">
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle className="text-xl sm:text-2xl tracking-tight">
              Verifikasi Keaslian Ijazah Tahfidz
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm max-w-md mx-auto">
              Masukkan nomor ijazah atau pindai QR pada sertifikat untuk memeriksa keabsahan dokumen yang diterbitkan lembaga.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
              <Input
                value={queryNomor}
                onChange={(e) => setQueryNomor(e.target.value)}
                placeholder="Contoh: PTH/2026/0001"
                aria-label="Nomor ijazah"
                className="font-mono text-sm"
              />
              <Button
                type="submit"
                disabled={loading || !queryNomor.trim()}
                className="shrink-0"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                ) : (
                  <Search className="h-4 w-4 mr-1.5" />
                )}
                Verifikasi
              </Button>
            </form>

            <div aria-live="polite" className="space-y-4">
              {errorMsg && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 flex items-start gap-3 text-sm">
                  <AlertCircle
                    className="h-5 w-5 text-destructive shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-semibold text-destructive">
                      Ijazah Tidak Terverifikasi
                    </p>
                    <p className="text-xs text-foreground">{errorMsg}</p>
                    <p className="text-xs text-muted-foreground">
                      Pastikan format nomor sesuai dengan yang tertera di sertifikat (mis. <span className="font-mono">KODE/TAHUN/0001</span>) atau hubungi lembaga penerbit.
                    </p>
                  </div>
                </div>
              )}

              {result && result.valid && (
                <div className="rounded-lg border border-border bg-card overflow-hidden">
                  {/* Status Banner */}
                  <div className="bg-[#e2f6d4] text-[#336400] px-4 py-3 flex items-center justify-between gap-2 flex-wrap border-b border-border">
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>SAH &amp; TERVERIFIKASI</span>
                    </div>
                    <Badge className="tabular-nums">{result.total_juz} Juz</Badge>
                  </div>

                  <div className="p-4 sm:p-5 space-y-4">
                    {/* Identitas Lembaga Penerbit */}
                    <div className="flex items-center gap-3 rounded-md border border-border bg-muted/40 p-3">
                      {isSafeLogoUrl(lembaga?.logo_url) ? (
                        <img
                          src={lembaga.logo_url}
                          alt={`Logo ${result.nama_sekolah}`}
                          className="h-11 w-11 rounded-md object-contain bg-white border border-border p-1 shrink-0"
                        />
                      ) : (
                        <div className="h-11 w-11 rounded-md bg-background border border-border flex items-center justify-center shrink-0">
                          <Building2 className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Lembaga Penerbit</p>
                        <p className="text-sm font-semibold text-foreground truncate">
                          {lembaga?.nama_sekolah || result.nama_sekolah}
                        </p>
                        {(jenisLabel || lembaga?.kota) && (
                          <p className="text-xs text-muted-foreground truncate">
                            {[jenisLabel, lembaga?.kota].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-0.5">
                        <p className="text-muted-foreground">Nomor Ijazah</p>
                        <p className="font-mono font-semibold text-sm text-foreground">
                          {result.nomor_ijazah}
                        </p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-muted-foreground">Nama Pemegang</p>
                        <p className="font-semibold text-sm text-foreground">
                          {result.nama_santri}
                        </p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-muted-foreground">Predikat</p>
                        <p className="font-medium text-foreground">{result.predikat}</p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-muted-foreground">Tanggal Terbit</p>
                        <p className="font-medium text-foreground tabular-nums">
                          {format(new Date(result.tanggal_diterbitkan), "dd MMMM yyyy", {
                            locale: idLocale,
                          })}
                        </p>
                      </div>
                      {(result.penandatangan || lembaga?.kepala_sekolah) && (
                        <div className="space-y-0.5 sm:col-span-2">
                          <p className="text-muted-foreground">
                            {lembaga?.jabatan_kepala || "Penandatangan Resmi"}
                          </p>
                          <p className="font-medium text-foreground">
                            {result.penandatangan || lembaga?.kepala_sekolah}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Cryptographic Hash & Share */}
                    <div className="border-t border-border pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-[11px] text-muted-foreground space-y-0.5 min-w-0">
                        <p>
                          Kode Hash: <span className="font-mono text-foreground">{result.verification_hash}</span>
                        </p>
                        {result.terverifikasi_pada && (
                          <p className="tabular-nums">
                            Diperiksa pada{" "}
                            {format(new Date(result.terverifikasi_pada), "dd MMM yyyy HH:mm", {
                              locale: idLocale,
                            })}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs shrink-0"
                        onClick={() => void handleCopyLink()}
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 mr-1.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 mr-1.5" />
                        )}
                        Salin Tautan
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
