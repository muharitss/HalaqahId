import { Loader2, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface UnsavedChangesBarProps {
  visible: boolean;
  isSaving?: boolean;
  isOnline?: boolean;
  errorCount?: number;
  dirtyCount?: number;
  message?: string;
  saveLabel?: string;
  savingLabel?: string;
  discardLabel?: string;
  offlineHint?: string;
  onDiscard: () => void;
  onSave: () => void;
  className?: string;
}

const DEFAULT_MESSAGE = "Perubahan belum disimpan";
const OFFLINE_HINT_ID = "unsaved-changes-bar-offline-hint";

export function UnsavedChangesBar({
  visible,
  isSaving = false,
  isOnline = true,
  errorCount = 0,
  dirtyCount,
  message = DEFAULT_MESSAGE,
  saveLabel = "Simpan Perubahan",
  savingLabel = "Menyimpan...",
  discardLabel = "Batalkan",
  offlineHint = "Offline",
  onDiscard,
  onSave,
  className,
}: UnsavedChangesBarProps) {
  if (!visible) return null;

  const hasErrors = errorCount > 0;
  const displayMessage = hasErrors
    ? `${errorCount} kesalahan validasi perlu diperbaiki`
    : message === DEFAULT_MESSAGE && dirtyCount && dirtyCount > 0
      ? `${DEFAULT_MESSAGE} (${dirtyCount} kolom diubah)`
      : message;

  return (
    <div
      role="region"
      aria-label="Perubahan belum disimpan"
      className={cn(
        "sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-4 z-40 mt-6 rounded-xl border bg-card shadow-sm px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-200",
        hasErrors ? "border-destructive/40" : "border-border",
        className
      )}
    >
      <div
        role="status"
        aria-live="polite"
        className="flex flex-wrap items-center gap-2.5 text-sm min-w-0"
      >
        <span
          className={cn(
            "h-2 w-2 rounded-full shrink-0",
            hasErrors ? "bg-destructive" : "bg-primary"
          )}
          aria-hidden="true"
        />
        <span
          className={cn(
            "font-medium truncate",
            hasErrors ? "text-destructive" : "text-foreground"
          )}
        >
          {displayMessage}
        </span>
        {!isOnline && (
          <span
            id={OFFLINE_HINT_ID}
            className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300 shrink-0"
          >
            <WifiOff className="h-3 w-3 shrink-0" />
            {offlineHint}
          </span>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onDiscard}
          disabled={isSaving}
        >
          {discardLabel}
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={onSave}
          disabled={isSaving || !isOnline}
          aria-describedby={!isOnline ? OFFLINE_HINT_ID : undefined}
        >
          {isSaving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
          {isSaving ? savingLabel : saveLabel}
        </Button>
      </div>
    </div>
  );
}
