import { WifiOff } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface UnsavedChangesDialogProps {
  open: boolean;
  onStay: () => void;
  onDiscard: () => void;
  onSaveAndProceed?: () => void;
  isSaving?: boolean;
  isOnline?: boolean;
  title?: string;
  description?: string;
  draftSummary?: string;
}

const OFFLINE_HINT_ID = "unsaved-guard-offline-hint";

export function UnsavedChangesDialog({
  open,
  onStay,
  onDiscard,
  onSaveAndProceed,
  isSaving = false,
  isOnline = true,
  title = "Perubahan Belum Disimpan",
  description = "Anda memiliki perubahan yang belum disimpan. Jika berpindah halaman sekarang, perubahan pada formulir pengaturan akan hilang.",
  draftSummary,
}: UnsavedChangesDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSaving) {
          onStay();
        }
      }}
    >
      <AlertDialogContent className="max-w-[calc(100%-2rem)] sm:max-w-md">
        <AlertDialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <Badge
              variant="outline"
              className="text-[11px] font-medium px-2 py-0 bg-muted text-foreground/80 border-border"
            >
              3-Layer Guard
            </Badge>
          </div>
          <AlertDialogDescription className="max-w-[65ch] leading-relaxed">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {draftSummary && (
          <div className="rounded-lg border border-border bg-muted/60 px-3 py-2 text-xs text-foreground/85 leading-relaxed">
            {draftSummary}
          </div>
        )}

        {!isOnline && onSaveAndProceed && (
          <p
            id={OFFLINE_HINT_ID}
            className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>Koneksi offline. Simpan &amp; Lanjutkan tidak tersedia.</span>
          </p>
        )}

        <AlertDialogFooter className="flex-col-reverse sm:flex-row gap-2 sm:gap-2">
          <AlertDialogCancel onClick={onStay} disabled={isSaving}>
            Tetap di Sini
          </AlertDialogCancel>
          <Button
            type="button"
            variant="outline"
            onClick={onDiscard}
            disabled={isSaving}
          >
            Abaikan
          </Button>
          {onSaveAndProceed && (
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                onSaveAndProceed();
              }}
              disabled={isSaving || !isOnline}
              aria-describedby={!isOnline ? OFFLINE_HINT_ID : undefined}
            >
              {isSaving ? "Menyimpan..." : "Simpan & Lanjutkan"}
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
