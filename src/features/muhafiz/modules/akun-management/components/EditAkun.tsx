import { useState, useEffect } from "react";
import { muhafizService } from "../../../api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faXmark, faEdit } from "@fortawesome/free-solid-svg-icons";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { getErrorMessage } from "@/utils/error";
import type { EditAkunProps } from "@/features/muhafiz/types";

export function EditAkun({ muhafiz, isOpen, onClose, onSuccess }: EditAkunProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    nomor_telepon: ""
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (muhafiz) {
      setFormData({
        name: muhafiz.name || "",
        email: muhafiz.email,
        nomor_telepon: muhafiz.nomor_telepon || ""
      });
    }
  }, [muhafiz]);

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
      setError("Format nomor telepon tidak valid (8-20 digit)");
      return;
    }

    setIsLoading(true);
    setError("");
    setSuccess("");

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
      const message = getErrorMessage(err, "Gagal memperbarui data");
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({ name: "", email: "", nomor_telepon: "" });
    setError("");
    setSuccess("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FontAwesomeIcon icon={faEdit} />
            Edit Data Muhafidz
          </DialogTitle>
          <DialogDescription>
            Edit informasi muhafidz #{muhafiz?.id_user}
          </DialogDescription>
        </DialogHeader>

        {success && (
          <Alert variant="default" className="bg-green-50 border-green-200 text-green-800">
            <FontAwesomeIcon icon={faCheck} className="mr-2" />
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive">
            <FontAwesomeIcon icon={faXmark} className="mr-2" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nama</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              placeholder="Masukkan nama"
              required
              disabled={isLoading}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              placeholder="Masukkan email"
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="nomor_telepon">Nomor Telepon</Label>
            <Input
              id="nomor_telepon"
              value={formData.nomor_telepon}
              onChange={(e) => setFormData({...formData, nomor_telepon: e.target.value})}
              placeholder="Masukkan nomor telepon (contoh: 081234567890)"
              disabled={isLoading}
            />
          </div>
          
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-sm text-yellow-800">
              <strong>Perhatian:</strong> Pastikan email belum digunakan oleh akun lain.
            </p>
          </div>
          
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !formData.name.trim() || !formData.email.trim()}
            >
              {isLoading ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
