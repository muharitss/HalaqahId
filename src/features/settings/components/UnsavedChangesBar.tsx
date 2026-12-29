import { Loader2, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface UnsavedChangesBarProps {
  visible: boolean;
  isSaving?: boolean;
  isOnline?: boolean;
  errorCount?: number;
  message?: string;
  onDiscard: () => void;
  onSave: () => void;
  className?: string;
}

export function UnsavedChangesBar({
  visible,
  isSaving = false,
  isOnline = true,
  errorCount = 0,
  message = "Perubahan belum disimpan",
  onDiscard,
  onSave,
  className,
}: UnsavedChangesBarProps) {
  if (!visible) return null;

  const hasErrors = errorCount > 0;

  return (
    <div
      role="region"
      aria-label="Perubahan belum disimpan"
      className={cn(
        "sticky bottom-18 md:bottom-4 z-30 mt-6 rounded-xl border bg-card/95 backdrop-blur-sm shadow-sm px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-200",
        hasErrors ? "border-destructive/40" : "border-border",
        className
      )}
    >
      <div className="flex items-center gap-2.5 text-sm min-w-0">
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
          {hasErrors
            ? `${errorCount} kesalahan validasi perlu diperbaiki`
            : message}
        </span>
        {!isOnline && (
          <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300 shrink-0">
            <WifiOff className="h-3.5 w-3.5" />
            Offline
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
          Batalkan
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={onSave}
          disabled={isSaving || !isOnline}
        >
          {isSaving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
          {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
        </Button>
      </div>
    </div>
  );
}
