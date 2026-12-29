import { useState, useEffect } from "react";
import { KeyRound, Eye, EyeOff, Lock, ChevronDown, ChevronUp, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { gantiPasswordSchema } from "../validation/password.schema";
import type { GantiPasswordFormValues } from "../types";

interface GantiPasswordFormProps {
  isExpanded: boolean;
  isSubmitting: boolean;
  isImpersonating?: boolean;
  onToggle: () => void;
  onCancel: () => void;
  onSave: (values: GantiPasswordFormValues) => Promise<boolean | void> | void;
}

export function GantiPasswordForm({
  isExpanded,
  isSubmitting,
  isImpersonating = false,
  onToggle,
  onCancel,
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

  const clearFields = () => {
    setPasswordLama("");
    setPasswordBaru("");
    setKonfirmasiPassword("");
    setValidationErrors({});
    setShowLama(false);
    setShowBaru(false);
    setShowKonfirmasi(false);
  };

  useEffect(() => {
    if (!isExpanded) {
      clearFields();
    }
  }, [isExpanded]);

  if (isImpersonating) {
    return (
      <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200">
        <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        <AlertTitle>Ganti Password Dinonaktifkan</AlertTitle>
        <AlertDescription>
          Tidak dapat mengganti password pengguna selama berada dalam sesi impersonasi.
        </AlertDescription>
      </Alert>
    );
  }

  const parsed = gantiPasswordSchema.safeParse({
    password_lama: passwordLama,
    password_baru: passwordBaru,
    konfirmasi_password: konfirmasiPassword,
  });
  const isPasswordMismatch =
    konfirmasiPassword.length > 0 && passwordBaru !== konfirmasiPassword;
  const isFormValid = parsed.success;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

  const handleCancel = () => {
    clearFields();
    onCancel();
  };

  const passwordBaruByteError =
    passwordBaru.length > 0 && new TextEncoder().encode(passwordBaru).length > 72
      ? "Password baru maksimal 72 karakter"
      : undefined;
  const passwordSameError =
    passwordLama.length > 0 && passwordBaru.length > 0 && passwordBaru === passwordLama
      ? "Password baru tidak boleh sama dengan password saat ini"
      : undefined;

  return (
    <div className="rounded-2xl border bg-card shadow-sm overflow-hidden">
      {/* Collapsible Header */}
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-6 py-4 border-b bg-muted/20 hover:bg-muted/40 transition-colors"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-sm">Ganti Password</h3>
        </div>
        {isExpanded ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        )}
      </button>

      {/* Collapsible Body */}
      {isExpanded && (
        <form onSubmit={handleSubmit} className="p-6 space-y-5 animate-in fade-in slide-in-from-top-2 duration-200">
          {/* Password Lama */}
          <div className="space-y-1.5">
            <Label htmlFor="password-lama" className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Password Saat Ini
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="password-lama"
                type={showLama ? "text" : "password"}
                value={passwordLama}
                onChange={(e) => setPasswordLama(e.target.value)}
                placeholder="Masukkan password saat ini"
                className="pl-9 pr-9 h-10"
                required
                minLength={1}
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowLama((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                tabIndex={-1}
              >
                {showLama ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {validationErrors.password_lama && (
              <p className="text-[11px] text-destructive">{validationErrors.password_lama}</p>
            )}
          </div>

          {/* Password Baru */}
          <div className="space-y-1.5">
            <Label htmlFor="password-baru" className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Password Baru
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="password-baru"
                type={showBaru ? "text" : "password"}
                value={passwordBaru}
                onChange={(e) => setPasswordBaru(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="pl-9 pr-9 h-10"
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShowBaru((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                tabIndex={-1}
              >
                {showBaru ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {passwordBaru.length > 0 && passwordBaru.length < 8 && (
              <p className="text-[11px] text-amber-600">Password minimal 8 karakter</p>
            )}
            {(passwordBaruByteError || passwordSameError || validationErrors.password_baru) && (
              <p className="text-[11px] text-destructive">
                {passwordBaruByteError || passwordSameError || validationErrors.password_baru}
              </p>
            )}
          </div>

          {/* Konfirmasi Password */}
          <div className="space-y-1.5">
            <Label htmlFor="password-konfirmasi" className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Konfirmasi Password Baru
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="password-konfirmasi"
                type={showKonfirmasi ? "text" : "password"}
                value={konfirmasiPassword}
                onChange={(e) => setKonfirmasiPassword(e.target.value)}
                placeholder="Ulangi password baru"
                className={`pl-9 pr-9 h-10 ${isPasswordMismatch ? "border-destructive focus-visible:ring-destructive" : ""}`}
                required
              />
              <button
                type="button"
                onClick={() => setShowKonfirmasi((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                tabIndex={-1}
              >
                {showKonfirmasi ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {(isPasswordMismatch || validationErrors.konfirmasi_password) && (
              <p className="text-[11px] text-destructive">
                {isPasswordMismatch ? "Password tidak cocok" : validationErrors.konfirmasi_password}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCancel}
              disabled={isSubmitting}
              className="h-9 px-4 text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!isFormValid || isSubmitting}
              className="h-9 px-6 text-xs gap-2"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {isSubmitting ? "Menyimpan..." : "Ganti Password"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
