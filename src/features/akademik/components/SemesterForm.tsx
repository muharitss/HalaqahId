import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateOnlyId } from "../utils/date";
import type {
  Semester,
  CreateSemesterPayload,
  UpdateSemesterPayload,
} from "../types";

interface SemesterFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: Semester | null;
  onSubmit: (payload: CreateSemesterPayload | UpdateSemesterPayload) => Promise<void>;
  isSubmitting?: boolean;
  inline?: boolean;
  parentBounds?: { nama: string; tanggal_mulai: string; tanggal_selesai: string } | null;
}

export function SemesterForm({
  open,
  onOpenChange,
  initialData,
  onSubmit,
  isSubmitting = false,
  inline = false,
  parentBounds = null,
}: SemesterFormProps) {
  const [nama, setNama] = useState("");
  const [tanggalMulai, setTanggalMulai] = useState("");
  const [tanggalSelesai, setTanggalSelesai] = useState("");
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
    } else {
      setNama("");
      setTanggalMulai(parentBounds?.tanggal_mulai?.slice(0, 10) || "");
      setTanggalSelesai(parentBounds?.tanggal_selesai?.slice(0, 10) || "");
    }
    setError(null);
  }, [initialData, open, parentBounds]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      setError("Nama semester wajib diisi");
      return;
    }
    if (!tanggalMulai || !tanggalSelesai) {
      setError("Tanggal mulai dan tanggal selesai semester wajib diisi");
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
      });
      onOpenChange(false);
    } catch {
      // Keep open on error; toast handled by mutation onError
    }
  };

  const fields = (
    <div className="space-y-3">
      {parentBounds && (
        <p className="text-xs text-muted-foreground">
          Rentang <strong className="font-medium text-foreground">{parentBounds.nama}</strong>:{" "}
          {formatDateOnlyId(parentBounds.tanggal_mulai)} –{" "}
          {formatDateOnlyId(parentBounds.tanggal_selesai)}. Tanggal semester harus berada di dalam rentang ini.
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="p-3 text-xs font-medium text-destructive bg-destructive/10 border border-destructive/20 rounded-md"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="nama-semester" className="text-xs font-medium">
            Nama Semester
          </Label>
          <Input
            id="nama-semester"
            placeholder="Contoh: Semester Ganjil"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tgl-mulai-sem" className="text-xs font-medium">
            Tanggal Mulai
          </Label>
          <Input
            id="tgl-mulai-sem"
            type="date"
            min={parentBounds?.tanggal_mulai?.slice(0, 10)}
            max={parentBounds?.tanggal_selesai?.slice(0, 10)}
            value={tanggalMulai}
            onChange={(e) => setTanggalMulai(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tgl-selesai-sem" className="text-xs font-medium">
            Tanggal Selesai
          </Label>
          <Input
            id="tgl-selesai-sem"
            type="date"
            min={parentBounds?.tanggal_mulai?.slice(0, 10)}
            max={parentBounds?.tanggal_selesai?.slice(0, 10)}
            value={tanggalSelesai}
            onChange={(e) => setTanggalSelesai(e.target.value)}
            required
          />
        </div>
      </div>
    </div>
  );

  if (inline) {
    if (!open) return null;
    return (
      <form
        onSubmit={handleSubmit}
        className="rounded-lg border bg-muted/30 p-4 space-y-4 mb-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-foreground">
            {initialData ? "Edit Semester" : "Tambah Semester Baru"}
          </h4>
        </div>
        {fields}
        <div className="flex items-center justify-end gap-2 pt-2 border-t">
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
            {isSubmitting ? "Menyimpan..." : initialData ? "Simpan Perubahan" : "Simpan Semester"}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {initialData ? "Edit Semester" : "Tambah Semester"}
            </DialogTitle>
            <DialogDescription>
              {initialData
                ? "Perbarui periode semester akademik."
                : "Tentukan nama semester dan rentang tanggal pelaksanaan semester."}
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
