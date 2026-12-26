import { useState, useEffect } from "react";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import { format } from "date-fns";
import { ShieldCheck, Search, Award, AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { evaluasiService, type IjazahVerificationResult } from "../api/evaluasiService";
import { getErrorMessage } from "@/utils/error";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
      setErrorMsg(getErrorMessage(err, "Nomor ijazah tidak ditemukan atau tidak valid."));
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

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-xl space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Kembali ke Beranda
          </Link>
          <Badge variant="outline">Verifikasi Publik Ijazah</Badge>
        </div>

        <Card>
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <Award className="h-6 w-6" />
            </div>
            <CardTitle className="text-xl">Verifikasi Keaslian Ijazah Tahfidz</CardTitle>
            <CardDescription className="text-xs">
              Masukkan nomor ijazah / syahadah untuk memvalidasi keabsahan sertifikat yang diterbitkan lembaga.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                value={queryNomor}
                onChange={(e) => setQueryNomor(e.target.value)}
                placeholder="Contoh: IJZ/2026/0001"
                className="font-mono"
              />
              <Button type="submit" disabled={loading || !queryNomor.trim()}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4 mr-1.5" />}
                Verifikasi
              </Button>
            </form>

            {errorMsg && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 flex items-start gap-3 text-sm text-destructive">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Ijazah Tidak Terverifikasi</div>
                  <p className="text-xs mt-0.5 opacity-90">{errorMsg}</p>
                </div>
              </div>
            )}

            {result && result.valid && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                    <ShieldCheck className="h-5 w-5" />
                    <span>{result.status_sah || "SAH_TERVERIFIKASI"}</span>
                  </div>
                  <Badge className="bg-emerald-600 text-white">{result.total_juz} Juz</Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t">
                  <div>
                    <div className="text-muted-foreground">Nomor Ijazah</div>
                    <div className="font-mono font-semibold text-sm">{result.nomor_ijazah}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Nama Pemegang</div>
                    <div className="font-semibold text-sm">{result.nama_santri}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Lembaga Penerbit</div>
                    <div className="font-medium">{result.nama_sekolah}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Predikat</div>
                    <div className="font-medium">{result.predikat}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Tanggal Terbit</div>
                    <div className="font-medium">
                      {format(new Date(result.tanggal_diterbitkan), "dd MMM yyyy")}
                    </div>
                  </div>
                  {result.penandatangan && (
                    <div>
                      <div className="text-muted-foreground">Penandatangan</div>
                      <div className="font-medium">{result.penandatangan}</div>
                    </div>
                  )}
                </div>

                <div className="text-[11px] text-muted-foreground border-t pt-2 break-all">
                  Hash Verifikasi: <span className="font-mono">{result.verification_hash}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
