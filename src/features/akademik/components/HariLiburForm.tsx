import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getLocalDateStr } from "../utils/date";
import type {
  HariLibur,
  CreateHariLiburPayload,
  UpdateHariLiburPayload,
} from "../types";

interface HariLiburFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: HariLibur | null;
  onSubmit: (payload: CreateHariLiburPayload | UpdateHariLiburPayload) => Promise<void>;
  isSubmitting?: boolean;
  inline?: boolean;
}

export function HariLiburForm({
  open,
  onOpenChange,
  initialData,
  onSubmit,
  isSubmitting = false,
  inline = false,
}: HariLiburFormProps) {
  const [tanggal, setTanggal] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setTanggal(initialData.tanggal ? initialData.tanggal.slice(0, 10) : "");
      setKeterangan(initialData.keterangan);
    } else {
      setTanggal(getLocalDateStr());
      setKeterangan("");
    }
    setError(null);
  }, [initialData, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tanggal) {
      setError("Tanggal libur wajib diisi");
      return;
    }
    if (!keterangan.trim()) {
      setError("Keterangan libur wajib diisi");
      return;
    }

    setError(null);
    try {
      await onSubmit({
        tanggal,
        keterangan: keterangan.trim(),
      });
      onOpenChange(false);
    } catch {
      // Keep open on error; toast handled by mutation onError
    }
  };

  const fields = (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="p-3 text-xs font-medium text-destructive bg-destructive/10 border border-destructive/20 rounded-md"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="tgl-libur" className="text-xs font-medium">
            Tanggal
          </Label>
          <Input
            id="tgl-libur"
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="ket-libur" className="text-xs font-medium">
            Keterangan / Nama Hari Libur
          </Label>
          <Input
            id="ket-libur"
            placeholder="Contoh: Hari Raya Idul Fitri"
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            required
          />
        </div>
      </div>
    </div>
  );

  if (inline) {
    if (!open) return null;
    return (
      <Card className="shadow-sm border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {initialData ? "Edit Hari Libur" : "Tambah Hari Libur Manual"}
          </CardTitle>
          <CardDescription className="text-xs">
            {initialData
              ? "Perbarui tanggal atau keterangan hari libur sekolah."
              : "Catat hari libur atau cuti bersama di kalender akademik."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {fields}
            <div className="flex items-center justify-end gap-2 pt-3 border-t">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Batal
              </Button>
              <Button type="submit" size="sm" disabled={isSubmitting}>
                {isSubmitting ? "Menyimpan..." : initialData ? "Simpan Perubahan" : "Simpan Hari Libur"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {initialData ? "Edit Hari Libur" : "Tambah Hari Libur"}
            </DialogTitle>
            <DialogDescription>
              {initialData
                ? "Perbarui tanggal atau keterangan hari libur sekolah."
                : "Catat hari libur atau cuti bersama di kalender akademik."}
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">{fields}</div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
