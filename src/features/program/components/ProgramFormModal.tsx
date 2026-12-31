import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ProgramTahfidz, CreateProgramPayload, UpdateProgramPayload } from "../types";

interface ProgramFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateProgramPayload | UpdateProgramPayload) => Promise<void>;
  initialData?: ProgramTahfidz | null;
  isLoading?: boolean;
  inline?: boolean;
}

interface ProgramFormContentProps {
  initialData?: ProgramTahfidz | null;
  onClose: () => void;
  onSubmit: (payload: CreateProgramPayload | UpdateProgramPayload) => Promise<void>;
  isLoading: boolean;
  inline?: boolean;
}

const ProgramFormContent: React.FC<ProgramFormContentProps> = ({
  initialData,
  onClose,
  onSubmit,
  isLoading,
  inline = false,
}) => {
  const [namaProgram, setNamaProgram] = useState(initialData?.nama_program || "");
  const [deskripsi, setDeskripsi] = useState(initialData?.deskripsi || "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaProgram.trim()) return;

    try {
      await onSubmit({
        nama_program: namaProgram.trim(),
        deskripsi: deskripsi.trim() ? deskripsi.trim() : null,
      });
      onClose();
    } catch {
      // Keep open on error; toast handled by mutation onError
    }
  };

  const isEdit = !!initialData;

  const fields = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="nama_program" className="text-xs font-medium">
          Nama Program <span className="text-destructive">*</span>
        </Label>
        <Input
          id="nama_program"
          placeholder="Contoh: Program Tahfidz Reguler"
          value={namaProgram}
          onChange={(e) => setNamaProgram(e.target.value)}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="deskripsi" className="text-xs font-medium">
          Deskripsi
        </Label>
        <Textarea
          id="deskripsi"
          placeholder="Penjelasan singkat mengenai program tahfidz ini..."
          value={deskripsi}
          onChange={(e) => setDeskripsi(e.target.value)}
          rows={3}
        />
      </div>
    </div>
  );

  if (inline) {
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        {fields}
        <div className="flex items-center justify-end gap-2 pt-3 border-t">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isLoading}
          >
            Batal
          </Button>
          <Button type="submit" size="sm" disabled={isLoading || !namaProgram.trim()}>
            {isLoading ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Tambah Program"}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>
          {isEdit ? "Edit Program Tahfidz" : "Tambah Program Tahfidz"}
        </DialogTitle>
      </DialogHeader>

      <div className="py-4">{fields}</div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isLoading}
        >
          Batal
        </Button>
        <Button type="submit" disabled={isLoading || !namaProgram.trim()}>
          {isLoading ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Tambah Program"}
        </Button>
      </DialogFooter>
    </form>
  );
};

export const ProgramFormModal: React.FC<ProgramFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isLoading = false,
  inline = false,
}) => {
  if (inline) {
    if (!isOpen) return null;
    const isEdit = !!initialData;
    return (
      <Card className="shadow-sm border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {isEdit ? "Edit Program Tahfidz" : "Tambah Program Tahfidz"}
          </CardTitle>
          <CardDescription className="text-xs">
            {isEdit
              ? "Perbarui nama dan deskripsi program hafalan."
              : "Buat program hafalan baru sebelum menyusun jenjang levelnya."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProgramFormContent
            key={initialData?.id_program ? `edit-${initialData.id_program}` : "create"}
            initialData={initialData}
            onClose={onClose}
            onSubmit={onSubmit}
            isLoading={isLoading}
            inline
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        {isOpen && (
          <ProgramFormContent
            key={initialData?.id_program ? `edit-${initialData.id_program}` : "create"}
            initialData={initialData}
            onClose={onClose}
            onSubmit={onSubmit}
            isLoading={isLoading}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
