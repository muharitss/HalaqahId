import { useState } from "react";
import { muhafizService } from "../../../api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { Term } from "@/components/ui/Term";
import { getErrorMessage } from "@/utils/error";
import type { DeleteAkunProps } from "@/features/muhafiz/types";

export function DeleteAkun({ muhafiz, isOpen, onClose, onSuccess }: DeleteAkunProps) {
  const [confirmText, setConfirmText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleClose = () => {
    setConfirmText("");
    setError("");
    onClose();
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!muhafiz || confirmText !== "hapus") return;

    setIsLoading(true);
    setError("");

    try {
      const response = await muhafizService.deleteMuhafiz(muhafiz.id_user);
      if (response.success) {
        onSuccess();
        handleClose();
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Gagal menghapus data dari server"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Konfirmasi Hapus Akun <Term code="MUHAFIZ" />
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="text-sm space-y-3 pt-2">
              <p>
                Akun ini akan dinonaktifkan dan dipindahkan ke Tempat Sampah. Anda dapat memulihkannya kembali nanti jika diperlukan.
              </p>

              <div className="rounded-md border border-destructive/20 bg-destructive/5 p-3">
                <p className="font-semibold text-destructive">{muhafiz?.name}</p>
                <p className="text-xs text-muted-foreground mt-1">Email: {muhafiz?.email}</p>
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>

        {error && (
          <Alert variant="destructive" className="py-2">
            <AlertDescription className="text-xs">{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2 py-1">
          <Label htmlFor="confirm-delete-muhafiz" className="text-xs">
            Ketik <span className="font-bold text-destructive">hapus</span> untuk melanjutkan
          </Label>
          <Input
            id="confirm-delete-muhafiz"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="hapus"
            autoComplete="off"
            className="h-9 focus-visible:ring-destructive"
            disabled={isLoading}
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleClose} disabled={isLoading}>
            Batal
          </AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={confirmText !== "hapus" || isLoading}
            className="gap-1.5"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Hapus Akun
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
