import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { suggestCurrentAcademicYear } from "../utils/academic-helpers";
import type {
  TahunAjaran,
  CreateTahunAjaranPayload,
  UpdateTahunAjaranPayload,
} from "../types";

interface TahunAjaranFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: TahunAjaran | null;
  onSubmit: (payload: CreateTahunAjaranPayload | UpdateTahunAjaranPayload) => Promise<void>;
  isSubmitting?: boolean;
  inline?: boolean;
}

export function TahunAjaranForm({
  open,
  onOpenChange,
  initialData,
  onSubmit,
  isSubmitting = false,
  inline = false,
}: TahunAjaranFormProps) {
  const [nama, setNama] = useState("");
  const [tanggalMulai, setTanggalMulai] = useState("");
  const [tanggalSelesai, setTanggalSelesai] = useState("");
  const [isAktif, setIsAktif] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setNama(initialData.nama);
      setTanggalMulai(
        initialData.tanggal_mulai ? initialData.tanggal_mulai.slice(0, 10) : ""
      );
      setTanggalSelesai(
        initialData.tanggal_selesai ? initialData.tanggal_selesai.slice(0, 10) : ""
      );
      setIsAktif(!!initialData.is_aktif);
    } else {
      setNama("");
      setTanggalMulai("");
      setTanggalSelesai("");
      setIsAktif(false);
    }
    setError(null);
  }, [initialData, open]);

  const handleApplySuggestion = () => {
    const suggested = suggestCurrentAcademicYear();
    setNama(suggested.nama);
    setTanggalMulai(suggested.tanggal_mulai);
    setTanggalSelesai(suggested.tanggal_selesai);
    setIsAktif(suggested.is_aktif);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      setError("Nama tahun ajaran wajib diisi");
      return;
    }
    if (!tanggalMulai || !tanggalSelesai) {
      setError("Tanggal mulai dan tanggal selesai wajib diisi");
      return;
    }
    if (new Date(tanggalMulai) > new Date(tanggalSelesai)) {
      setError("Tanggal mulai tidak boleh lebih besar dari tanggal selesai");
      return;
    }

    setError(null);
    try {
      await onSubmit({
        nama: nama.trim(),
        tanggal_mulai: tanggalMulai,
        tanggal_selesai: tanggalSelesai,
        is_aktif: isAktif,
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
          <Label htmlFor="nama-ta" className="text-xs font-medium">
            Nama Tahun Ajaran
          </Label>
          <Input
            id="nama-ta"
            placeholder="Contoh: 2026/2027"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tgl-mulai-ta" className="text-xs font-medium">
            Tanggal Mulai
          </Label>
          <Input
            id="tgl-mulai-ta"
            type="date"
            value={tanggalMulai}
            onChange={(e) => setTanggalMulai(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tgl-selesai-ta" className="text-xs font-medium">
            Tanggal Selesai
          </Label>
          <Input
            id="tgl-selesai-ta"
            type="date"
            value={tanggalSelesai}
            onChange={(e) => setTanggalSelesai(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="flex items-center space-x-2">
          <Checkbox
            id="is-aktif-ta"
            checked={isAktif}
            onCheckedChange={(checked) => setIsAktif(checked === true)}
          />
          <Label
            htmlFor="is-aktif-ta"
            className="text-sm font-normal cursor-pointer"
          >
            Jadikan sebagai Tahun Ajaran Aktif
          </Label>
        </div>

        {!initialData && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-xs h-8 self-start sm:self-auto"
            onClick={handleApplySuggestion}
          >
            Isi Otomatis Tahun Ajaran Berjalan
          </Button>
        )}
      </div>
    </div>
  );

  if (inline) {
    if (!open) return null;
    return (
      <Card className="shadow-sm border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {initialData ? "Edit Tahun Ajaran" : "Tambah Tahun Ajaran"}
          </CardTitle>
          <CardDescription className="text-xs">
            {initialData
              ? "Perbarui periode tahun ajaran akademik sekolah."
              : "Tentukan nama periode dan rentang tanggal tahun ajaran baru."}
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
                {isSubmitting ? "Menyimpan..." : initialData ? "Simpan Perubahan" : "Simpan Tahun Ajaran"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {initialData ? "Edit Tahun Ajaran" : "Tambah Tahun Ajaran"}
            </DialogTitle>
            <DialogDescription>
              {initialData
                ? "Perbarui periode tahun ajaran akademik sekolah."
                : "Tentukan nama periode dan rentang tanggal tahun ajaran baru."}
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
