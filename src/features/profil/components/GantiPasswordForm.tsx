import { useState } from "react";
import { KeyRound, Eye, EyeOff, Lock, Check, ShieldAlert, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { gantiPasswordSchema } from "../validation/password.schema";
import type { GantiPasswordFormValues } from "../types";

interface GantiPasswordFormProps {
  isExpanded?: boolean;
  isSubmitting: boolean;
  isImpersonating?: boolean;
  isOnline?: boolean;
  onToggle?: () => void;
  onCancel?: () => void;
  onSave: (values: GantiPasswordFormValues) => Promise<boolean | void> | void;
}

function getPasswordStrength(password: string, oldPassword: string) {
  const bytes = new TextEncoder().encode(password).length;
  const minOk = password.length >= 8 && bytes <= 72;
  const diffOk = password.length > 0 && password !== oldPassword;
  const upperNumOk = /[A-Z]/.test(password) && /[0-9]/.test(password);
  const symbolOk = /[^A-Za-z0-9]/.test(password);

  const score = [minOk, diffOk, upperNumOk, symbolOk].filter(Boolean).length;
  const label =
    password.length === 0
      ? ""
      : score <= 1
        ? "Lemah"
        : score === 2
          ? "Cukup"
          : score === 3
            ? "Baik"
            : "Kuat";

  return { minOk, diffOk, upperNumOk, symbolOk, score, label };
}

export function GantiPasswordForm({
  isSubmitting,
  isImpersonating = false,
  isOnline = true,
  onSave,
}: GantiPasswordFormProps) {
  const [passwordLama, setPasswordLama] = useState("");
  const [passwordBaru, setPasswordBaru] = useState("");
  const [konfirmasiPassword, setKonfirmasiPassword] = useState("");
  const [validationErrors, setValidationErrors] = useState<{
    password_lama?: string;
    password_baru?: string;
    konfirmasi_password?: string;
  }>({});

  const [showLama, setShowLama] = useState(false);
  const [showBaru, setShowBaru] = useState(false);
  const [showKonfirmasi, setShowKonfirmasi] = useState(false);

  const isDisabled = isImpersonating || !isOnline || isSubmitting;

  const clearFields = () => {
    setPasswordLama("");
    setPasswordBaru("");
    setKonfirmasiPassword("");
    setValidationErrors({});
    setShowLama(false);
    setShowBaru(false);
    setShowKonfirmasi(false);
  };

  const parsed = gantiPasswordSchema.safeParse({
    password_lama: passwordLama,
    password_baru: passwordBaru,
    konfirmasi_password: konfirmasiPassword,
  });
  const isPasswordMismatch =
    konfirmasiPassword.length > 0 && passwordBaru !== konfirmasiPassword;
  const strength = getPasswordStrength(passwordBaru, passwordLama);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isImpersonating || !isOnline) return;
    if (!parsed.success) {
      const nextErrors: typeof validationErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof typeof validationErrors | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setValidationErrors(nextErrors);
      return;
    }
    setValidationErrors({});
    const result = await onSave(parsed.data);
    if (result !== false) {
      clearFields();
    }
  };

  const passwordBaruByteError =
    passwordBaru.length > 0 && new TextEncoder().encode(passwordBaru).length > 72
      ? "Password baru maksimal 72 byte"
      : undefined;
  const passwordSameError =
    passwordLama.length > 0 && passwordBaru.length > 0 && passwordBaru === passwordLama
      ? "Password baru tidak boleh sama dengan password saat ini"
      : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <KeyRound className="h-4 w-4 text-primary" />
          Ubah Password
        </CardTitle>
        <CardDescription>
          Gunakan minimal 8 karakter (maks. 72 byte). Anda disarankan menggabungkan huruf besar, angka, dan simbol.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {isImpersonating && (
          <Alert className="border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>Ganti Password Dinonaktifkan</AlertTitle>
            <AlertDescription>
              Perubahan password tidak diizinkan selama sesi impersonasi Superadmin aktif.
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Password Lama */}
          <div className="space-y-2">
            <Label htmlFor="password-lama">Password Saat Ini *</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                id="password-lama"
                type={showLama ? "text" : "password"}
                value={passwordLama}
                onChange={(e) => setPasswordLama(e.target.value)}
                placeholder="Masukkan password saat ini"
                className="pl-9 pr-10 h-10"
                disabled={isDisabled}
                aria-invalid={Boolean(validationErrors.password_lama)}
                aria-describedby={validationErrors.password_lama ? "password-lama-error" : undefined}
                required
              />
              <button
                type="button"
                onClick={() => setShowLama((v) => !v)}
                disabled={isImpersonating}
                aria-label={showLama ? "Sembunyikan password saat ini" : "Tampilkan password saat ini"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm cursor-pointer"
              >
                {showLama ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {validationErrors.password_lama && (
              <p id="password-lama-error" className="text-xs text-destructive">
                {validationErrors.password_lama}
              </p>
            )}
          </div>

          {/* Password Baru & Konfirmasi (2-col on desktop, Artboard 07) */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="password-baru">Password Baru *</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    id="password-baru"
                    type={showBaru ? "text" : "password"}
                    value={passwordBaru}
                    onChange={(e) => setPasswordBaru(e.target.value)}
                    placeholder="Minimal 8 karakter"
                    className="pl-9 pr-10 h-10"
                    disabled={isDisabled}
                    aria-invalid={Boolean(passwordBaruByteError || passwordSameError || validationErrors.password_baru)}
                    aria-describedby={
                      passwordBaruByteError || passwordSameError || validationErrors.password_baru
                        ? "password-baru-error password-baru-criteria"
                        : "password-baru-criteria"
                    }
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowBaru((v) => !v)}
                    disabled={isImpersonating}
                    aria-label={showBaru ? "Sembunyikan password baru" : "Tampilkan password baru"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm cursor-pointer"
                  >
                    {showBaru ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {(passwordBaruByteError || passwordSameError || validationErrors.password_baru) && (
                  <p id="password-baru-error" className="text-xs text-destructive">
                    {passwordBaruByteError || passwordSameError || validationErrors.password_baru}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password-konfirmasi">Konfirmasi Password Baru *</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    id="password-konfirmasi"
                    type={showKonfirmasi ? "text" : "password"}
                    value={konfirmasiPassword}
                    onChange={(e) => setKonfirmasiPassword(e.target.value)}
                    placeholder="Ulangi password baru"
                    className={cn("pl-9 pr-10 h-10", isPasswordMismatch && "border-destructive")}
                    disabled={isDisabled}
                    aria-invalid={Boolean(isPasswordMismatch || validationErrors.konfirmasi_password)}
                    aria-describedby={
                      isPasswordMismatch || validationErrors.konfirmasi_password
                        ? "password-konfirmasi-error"
                        : undefined
                    }
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowKonfirmasi((v) => !v)}
                    disabled={isImpersonating}
                    aria-label={
                      showKonfirmasi ? "Sembunyikan konfirmasi password" : "Tampilkan konfirmasi password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm cursor-pointer"
                  >
                    {showKonfirmasi ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {(isPasswordMismatch || validationErrors.konfirmasi_password) && (
                  <p id="password-konfirmasi-error" className="text-xs text-destructive">
                    {isPasswordMismatch ? "Password tidak cocok" : validationErrors.konfirmasi_password}
                  </p>
                )}
              </div>
            </div>

            {/* Strength Meter */}
            {passwordBaru.length > 0 && (
              <div className="flex items-center gap-3 pt-1">
                <div className="grid grid-cols-4 gap-1.5 flex-1" aria-hidden="true">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={cn(
                        "h-1.5 rounded-full transition-colors",
                        strength.score >= step
                          ? strength.score <= 1
                            ? "bg-destructive"
                            : strength.score === 2
                              ? "bg-amber-500"
                              : "bg-primary"
                          : "bg-muted"
                      )}
                    />
                  ))}
                </div>
                <span
                  className={cn(
                    "text-xs font-semibold shrink-0",
                    strength.score <= 1
                      ? "text-destructive"
                      : strength.score === 2
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-sidebar-accent-foreground"
                  )}
                >
                  {strength.label}
                </span>
              </div>
            )}

            {/* Real-time 2x2 Checklist */}
            <ul id="password-baru-criteria" className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
              {[
                { ok: strength.minOk, text: "Minimal 8 karakter, maks. 72 byte" },
                { ok: strength.diffOk, text: "Berbeda dari password saat ini" },
                { ok: strength.upperNumOk, text: "Huruf besar dan angka (disarankan)" },
                { ok: strength.symbolOk, text: "Simbol khusus (disarankan)" },
              ].map((item) => (
                <li
                  key={item.text}
                  className={cn(
                    "flex items-center gap-1.5 text-xs",
                    item.ok
                      ? "text-sidebar-accent-foreground font-medium"
                      : "text-muted-foreground"
                  )}
                >
                  <Check className={cn("h-3.5 w-3.5 shrink-0", item.ok ? "opacity-100" : "opacity-30")} />
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Security Notice */}
          <div className="rounded-lg border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
            Setelah password diperbarui, seluruh sesi aktif akan dicabut demi keamanan dan Anda akan diarahkan untuk masuk kembali menggunakan password baru.
          </div>

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              disabled={!parsed.success || isDisabled}
              className="gap-2"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              {isSubmitting ? "Memperbarui..." : "Perbarui Password"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
