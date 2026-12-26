import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { School, UserCheck, Phone, IdCard, Loader2, BookOpen, KeyRound, ArrowLeft, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

import {
  portalLoginSchema,
  portalOtpSchema,
  type PortalLoginFormData,
} from "../validation/portal.schema";
import { portalService } from "../api/services/portalService";
import { usePortalContext } from "../store/portal-context";

export function PortalLoginPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { login, isAuthenticated, session } = usePortalContext();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [step, setStep] = useState<"request" | "verify">("request");
  const [pendingCredentials, setPendingCredentials] = useState<PortalLoginFormData | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const initialSlug = slug || "";

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PortalLoginFormData>({
    resolver: zodResolver(portalLoginSchema),
    defaultValues: {
      slug_sekolah: initialSlug,
      nis: "",
      no_telepon: "",
    },
  });

  useEffect(() => {
    if (slug) {
      setValue("slug_sekolah", slug);
    }
  }, [slug, setValue]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  // If already logged in for this school, redirect to dashboard
  useEffect(() => {
    if (isAuthenticated && session?.sekolah.slug) {
      const targetSlug = slug || session.sekolah.slug;
      navigate(`/${targetSlug}/portal/dashboard`, { replace: true });
    }
  }, [isAuthenticated, session, slug, navigate]);

  const sendOtp = async (data: PortalLoginFormData) => {
    setErrorMessage(null);
    try {
      await portalService.requestOtp({
        slug_sekolah: data.slug_sekolah,
        nis: data.nis,
        no_telepon: data.no_telepon,
      });
      setPendingCredentials(data);
      setStep("verify");
      setOtpCode("");
      setOtpError(null);
      setResendCooldown(60);
      toast.success("Kode OTP telah dikirim ke nomor WhatsApp wali terdaftar.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengirim kode OTP";
      setErrorMessage(msg);
      toast.error(msg);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingCredentials) return;
    setErrorMessage(null);
    setOtpError(null);

    const parsed = portalOtpSchema.safeParse({ otp: otpCode });
    if (!parsed.success) {
      setOtpError(parsed.error.issues[0]?.message || "Kode OTP harus 6 digit angka");
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const sessionData = await portalService.verifyOtp({
        slug_sekolah: pendingCredentials.slug_sekolah,
        nis: pendingCredentials.nis,
        otp: parsed.data.otp,
      });
      login(sessionData);
      toast.success(`Selamat datang, ${sessionData.wali.nama_wali}`);
      navigate(`/${sessionData.sekolah.slug}/portal/dashboard`, { replace: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Verifikasi OTP gagal";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-1 shadow-xs">
            <BookOpen className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Portal Orang Tua &amp; Wali
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Akses pemantauan progres hafalan, absensi, nilai ujian, rapor, dan ijazah santri
          </p>
        </div>

        {/* Login Form Card */}
        <Card className="border-border/80 shadow-sm bg-white">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-lg">
              {step === "request" ? "Verifikasi Akses Wali" : "Masukkan Kode OTP"}
            </CardTitle>
            <CardDescription className="text-xs">
              {step === "request"
                ? "Masukkan Nomor Induk Santri (NIS) dan Nomor WhatsApp yang terdaftar untuk menerima kode OTP."
                : "Masukkan 6 digit kode OTP yang dikirim ke WhatsApp Anda."}
            </CardDescription>
          </CardHeader>

          {step === "request" ? (
            <form onSubmit={handleSubmit(sendOtp)}>
              <CardContent className="space-y-4">
                {errorMessage && (
                  <Alert variant="destructive" className="text-xs py-2">
                    <AlertDescription>{errorMessage}</AlertDescription>
                  </Alert>
                )}

                {/* Sekolah / Slug */}
                <div className="space-y-1.5">
                  <Label htmlFor="slug_sekolah" className="text-xs font-medium">
                    ID / Slug Lembaga
                  </Label>
                  <div className="relative">
                    <School className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="slug_sekolah"
                      placeholder="contoh: nurul-quran"
                      className="pl-9 text-xs h-9"
                      readOnly={!!slug}
                      {...register("slug_sekolah")}
                    />
                  </div>
                  {errors.slug_sekolah && (
                    <p className="text-[11px] text-destructive">{errors.slug_sekolah.message}</p>
                  )}
                </div>

                {/* NIS */}
                <div className="space-y-1.5">
                  <Label htmlFor="nis" className="text-xs font-medium">
                    Nomor Induk Santri (NIS)
                  </Label>
                  <div className="relative">
                    <IdCard className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="nis"
                      placeholder="Masukkan NIS putra/putri Anda"
                      className="pl-9 text-xs h-9"
                      autoComplete="username"
                      {...register("nis")}
                    />
                  </div>
                  {errors.nis && (
                    <p className="text-[11px] text-destructive">{errors.nis.message}</p>
                  )}
                </div>

                {/* Nomor Telepon Wali */}
                <div className="space-y-1.5">
                  <Label htmlFor="no_telepon" className="text-xs font-medium">
                    Nomor WhatsApp Wali Santri
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="no_telepon"
                      type="tel"
                      placeholder="Contoh: 081234567890"
                      className="pl-9 text-xs h-9"
                      autoComplete="tel"
                      {...register("no_telepon")}
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Gunakan nomor yang terdaftar di pihak halaqah/pesantren
                  </p>
                  {errors.no_telepon && (
                    <p className="text-[11px] text-destructive">{errors.no_telepon.message}</p>
                  )}
                </div>
              </CardContent>

              <CardFooter className="pt-2">
                <Button
                  type="submit"
                  className="w-full text-xs font-semibold h-10 gap-2"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Mengirim OTP...
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4" />
                      Kirim Kode OTP
                    </>
                  )}
                </Button>
              </CardFooter>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp}>
              <CardContent className="space-y-4">
                {errorMessage && (
                  <Alert variant="destructive" className="text-xs py-2">
                    <AlertDescription>{errorMessage}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="otp_code" className="text-xs font-medium">
                    Kode OTP (6 digit)
                  </Label>
                  <Input
                    id="otp_code"
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete="one-time-code"
                    placeholder="000000"
                    className="text-center font-mono text-lg tracking-widest h-11"
                    value={otpCode}
                    onChange={(e) => {
                      setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                      setOtpError(null);
                    }}
                  />
                  {otpError && (
                    <p className="text-[11px] text-destructive">{otpError}</p>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2 text-xs text-muted-foreground"
                    onClick={() => {
                      setStep("request");
                      setErrorMessage(null);
                      setOtpCode("");
                    }}
                  >
                    <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                    Ubah Data
                  </Button>

                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="h-8 px-2 text-xs"
                    disabled={resendCooldown > 0 || !pendingCredentials}
                    onClick={() => pendingCredentials && void sendOtp(pendingCredentials)}
                  >
                    <RefreshCw className="h-3.5 w-3.5 mr-1" />
                    {resendCooldown > 0 ? `Kirim Ulang (${resendCooldown}s)` : "Kirim Ulang OTP"}
                  </Button>
                </div>
              </CardContent>

              <CardFooter className="pt-2">
                <Button
                  type="submit"
                  className="w-full text-xs font-semibold h-10 gap-2"
                  disabled={isVerifyingOtp || otpCode.length !== 6}
                >
                  {isVerifyingOtp ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Memverifikasi...
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-4 w-4" />
                      Verifikasi &amp; Masuk
                    </>
                  )}
                </Button>
              </CardFooter>
            </form>
          )}
        </Card>

        {/* Footer info */}
        <p className="text-center text-xs text-muted-foreground">
          Mengalami kendala login? Silakan hubungi koordinator atau admin tahfidz sekolah Anda.
        </p>
      </div>
    </div>
  );
}

export default PortalLoginPage;
