import { useNavigate, Link } from "react-router-dom";
import {
  Sparkles,
  CheckCircle2,
  LogIn,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import { ThemeToggle } from "@/components/custom/theme/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { useOnboardingWizard } from "../hooks/useOnboardingWizard";
import { OnboardingWizard } from "../components/OnboardingWizard";
import { POST_SIGNUP_GUIDE_STEPS } from "../utils/readiness";
import {
  buildTenantAccessUrl,
  isPlatformHostname,
} from "@/utils/tenant";

export function OnboardingPage() {
  const navigate = useNavigate();
  const wizard = useOnboardingWizard();
  const { successResult } = wizard;
  const accessInfo = successResult
    ? buildTenantAccessUrl(successResult.tenant.slug)
    : null;

  return (
    <div className="min-h-screen w-full bg-background flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Header */}
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between pb-6">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="font-bold text-xl tracking-tight text-foreground">
            Halaqah<span className="text-primary">.id</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/login")}
            className="text-xs gap-1.5"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sudah punya akun?</span> Masuk
          </Button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="w-full max-w-4xl mx-auto flex-1 flex flex-col items-center justify-center py-6">
        {successResult ? (
          /* SUCCESS SCREEN */
          <Card className="w-full max-w-xl mx-auto border bg-card shadow-sm">
            <CardHeader className="text-center pb-2">
              <div className="w-12 h-12 rounded-full bg-muted text-primary mx-auto flex items-center justify-center mb-3">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <CardTitle className="text-2xl text-foreground font-bold tracking-tight">
                Pendaftaran Berhasil!
              </CardTitle>
              <CardDescription className="text-sm">
                Lembaga Anda telah siap digunakan di platform Halaqah.id
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              <div className="rounded-xl border bg-muted/40 p-4 space-y-2.5 text-xs">
                <div className="flex justify-between items-center py-1 border-b">
                  <span className="text-muted-foreground">Nama Lembaga</span>
                  <span className="font-semibold text-foreground">
                    {successResult.tenant.nama_tenant}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b">
                  <span className="text-muted-foreground">
                    {accessInfo?.mode === "apex" ? "URL Akses Login" : "Subdomain Akses"}
                  </span>
                  <span className="font-mono text-primary font-bold truncate max-w-[65%]">
                    {accessInfo?.url}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b">
                  <span className="text-muted-foreground">Admin Utama</span>
                  <span className="font-semibold text-foreground">
                    {successResult.user.email}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-muted-foreground">Unit Sekolah</span>
                  <span className="font-semibold text-foreground">
                    {successResult.sekolah.nama_sekolah}
                  </span>
                </div>
              </div>

              {successResult.verification_email_sent === false ? (
                <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900/40 p-3 text-xs text-amber-900 dark:text-amber-200 text-center">
                  Akun Anda sudah terdaftar, namun <strong>email verifikasi gagal dikirim</strong>. Silakan ke halaman login dan gunakan tombol <strong>Verifikasi Ulang</strong> atau hubungi dukungan.
                </div>
              ) : !successResult.user.is_verified ? (
                <p className="text-xs text-muted-foreground text-center">
                  Kami telah mengirim tautan verifikasi ke <strong className="text-foreground">{successResult.user.email}</strong>. Silakan periksa inbox atau folder spam Anda untuk memverifikasi akun sebelum login.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground text-center">
                  Silakan masuk menggunakan email dan kata sandi yang telah Anda daftarkan untuk mulai mengatur kurikulum dan halaqah santri.
                </p>
              )}

              <div className="rounded-lg border bg-background p-4 space-y-2.5">
                <p className="text-xs font-semibold text-foreground">
                  Langkah Awal Setelah Masuk
                </p>
                <ol className="space-y-1.5 text-xs text-muted-foreground">
                  {POST_SIGNUP_GUIDE_STEPS.map((step, idx) => (
                    <li key={step.key} className="flex items-start gap-2">
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-medium text-foreground mt-0.5 tabular-nums">
                        {idx + 1}
                      </span>
                      <span>
                        <strong className="font-medium text-foreground">{step.title}</strong> — {step.description}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </CardContent>

            <CardFooter className="pt-2 flex flex-col gap-2">
              <Button
                className="w-full gap-2"
                onClick={() => {
                  if (
                    typeof window !== "undefined" &&
                    accessInfo?.mode === "subdomain" &&
                    !isPlatformHostname(window.location.hostname)
                  ) {
                    const targetHost = new URL(accessInfo.url).hostname;
                    if (window.location.hostname !== targetHost) {
                      window.location.href = accessInfo.url;
                      return;
                    }
                  }

                  navigate("/login");
                }}
              >
                <span>Masuk ke Halaman Login</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </CardFooter>
          </Card>
        ) : (
          /* ONBOARDING WIZARD */
          <div className="w-full space-y-6">
            <div className="text-center space-y-2 max-w-xl mx-auto">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Registrasi Mandiri Lembaga Baru
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Mulai Kelola Halaqah Tahfidz Anda
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Daftarkan lembaga Anda dalam beberapa langkah mudah untuk mendapatkan akses penuh ke manajemen tahfidz modern.
              </p>
            </div>

            <OnboardingWizard wizard={wizard} />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full max-w-6xl mx-auto pt-6 text-center text-xs text-muted-foreground">
        <p>© {new Date().getFullYear()} Halaqah.id — Platform Ekosistem Pendidikan Tahfidz Multi-Tenant.</p>
      </footer>
    </div>
  );
}
