import { useState, useEffect } from "react";
import { muhafizService } from "../../../api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Loader2, Pencil } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";
import { getErrorMessage } from "@/utils/error";
import type { EditAkunProps } from "@/features/muhafiz/types";

export function EditAkun({ muhafiz, isOpen, onClose, onSuccess }: EditAkunProps) {
  const labelMuhafiz = useTerminology("MUHAFIZ");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    nomor_telepon: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (muhafiz && isOpen) {
      setFormData({
        name: muhafiz.name || "",
        email: muhafiz.email,
        nomor_telepon: muhafiz.nomor_telepon || "",
      });
      setError("");
    }
  }, [muhafiz, isOpen]);

  const handleClose = () => {
    setFormData({ name: "", email: "", nomor_telepon: "" });
    setError("");
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!muhafiz) return;

    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedPhone = formData.nomor_telepon.trim();

    if (trimmedName.length < 3) {
      setError("Nama minimal harus 3 karakter");
      return;
    }
    if (trimmedPhone && !/^[0-9+\-\s()]{8,20}$/.test(trimmedPhone)) {
      setError("Format nomor telepon tidak valid (8-20 karakter)");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await muhafizService.updateMuhafiz(muhafiz.id_user, {
        name: trimmedName,
        email: trimmedEmail,
        nomor_telepon: trimmedPhone || null,
      });

      if (response.success) {
        onSuccess();
        handleClose();
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Gagal memperbarui data"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-primary" />
            Edit Data <Term code="MUHAFIZ" />
          </DialogTitle>
          <DialogDescription>
            Perbarui informasi akun {labelMuhafiz.toLowerCase()} #{muhafiz?.id_user}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-muhafiz-name">Nama *</Label>
            <Input
              id="edit-muhafiz-name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Masukkan nama"
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-muhafiz-email">Email *</Label>
            <Input
              id="edit-muhafiz-email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="Masukkan email"
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-muhafiz-phone">Nomor Telepon</Label>
            <Input
              id="edit-muhafiz-phone"
              value={formData.nomor_telepon}
              onChange={(e) => setFormData({ ...formData, nomor_telepon: e.target.value })}
              placeholder="Contoh: 081234567890"
              disabled={isLoading}
            />
          </div>

          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-lg p-3">
            <p className="text-xs text-amber-800 dark:text-amber-300">
              <strong>Perhatian:</strong> Pastikan email belum digunakan oleh akun lain.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose} disabled={isLoading}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !formData.name.trim() || !formData.email.trim()}
              className="gap-1.5"
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {isLoading ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
