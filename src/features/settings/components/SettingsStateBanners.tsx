import { AlertCircle, RefreshCw, ShieldAlert, WifiOff } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface SettingsOfflineBannerProps {
  visible?: boolean;
  title?: string;
  description?: string;
  className?: string;
}

export function SettingsOfflineBanner({
  visible = true,
  title = "Koneksi Internet Terputus",
  description = "Mode baca aktif. Perubahan baru dapat disimpan saat koneksi kembali tersambung.",
  className,
}: SettingsOfflineBannerProps) {
  if (!visible) return null;

  return (
    <Alert
      className={cn(
        "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200",
        className
      )}
    >
      <WifiOff className="h-4 w-4 text-amber-700 dark:text-amber-300" />
      <AlertTitle className="font-semibold">{title}</AlertTitle>
      <AlertDescription className="max-w-[65ch] text-amber-800 dark:text-amber-200/90 leading-relaxed">
        {description}
      </AlertDescription>
    </Alert>
  );
}

export interface SettingsImpersonationBannerProps {
  visible?: boolean;
  userName?: string | null;
  roleLabel?: string | null;
  note?: string;
  exitLabel?: string;
  onExit?: () => void;
  className?: string;
}

export function SettingsImpersonationBanner({
  visible = true,
  userName,
  roleLabel,
  note = "Seluruh aktivitas selama mode ini dicatat di Audit Log sebagai sesi Superadmin.",
  exitLabel = "Keluar Impersonasi",
  onExit,
  className,
}: SettingsImpersonationBannerProps) {
  if (!visible) return null;

  const identity = userName
    ? roleLabel
      ? `${userName} (${roleLabel})`
      : userName
    : "akun pengguna";

  return (
    <Alert
      className={cn(
        "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-200",
        className
      )}
    >
      <ShieldAlert className="h-4 w-4 text-blue-700 dark:text-blue-300" />
      <div className="col-start-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
        <div className="space-y-0.5 min-w-0">
          <AlertTitle className="font-semibold line-clamp-none">
            Masuk sebagai {identity} — Ubah password &amp; nonaktif akun dinonaktifkan
          </AlertTitle>
          <AlertDescription className="max-w-[65ch] text-blue-800 dark:text-blue-200/90 leading-relaxed">
            {note}
          </AlertDescription>
        </div>
        {onExit && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onExit}
            className="shrink-0 self-start sm:self-center border-blue-300 bg-background text-blue-900 hover:bg-blue-100/70 dark:border-blue-700 dark:bg-background dark:text-blue-100 dark:hover:bg-blue-900/50"
          >
            {exitLabel}
          </Button>
        )}
      </div>
    </Alert>
  );
}

export interface SettingsConflictBannerProps {
  visible?: boolean;
  title?: string;
  description?: string;
  reloadLabel?: string;
  onReload: () => void;
  className?: string;
}

export function SettingsConflictBanner({
  visible = true,
  title = "Data telah diubah admin lain",
  description = "Versi di server lebih baru. Muat ulang data agar pengaturan terbaru tidak tertimpa.",
  reloadLabel = "Muat Data Terbaru",
  onReload,
  className,
}: SettingsConflictBannerProps) {
  if (!visible) return null;

  return (
    <Alert
      variant="destructive"
      className={cn(
        "border-destructive/40 bg-destructive/5 dark:bg-destructive/10",
        className
      )}
    >
      <AlertCircle className="h-4 w-4" />
      <div className="col-start-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
        <div className="space-y-0.5 min-w-0">
          <AlertTitle className="font-semibold line-clamp-none">
            {title}
          </AlertTitle>
          <AlertDescription className="max-w-[65ch] leading-relaxed">
            {description}
          </AlertDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReload}
          className="gap-1.5 shrink-0 self-start sm:self-center"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {reloadLabel}
        </Button>
      </div>
    </Alert>
  );
}
