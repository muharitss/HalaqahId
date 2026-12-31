import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { LevelHafalan, CreateLevelPayload, UpdateLevelPayload } from "../types";

interface LevelFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateLevelPayload | UpdateLevelPayload) => Promise<void>;
  initialData?: LevelHafalan | null;
  defaultUrutan?: number;
  isLoading?: boolean;
  inline?: boolean;
}

interface LevelFormContentProps {
  initialData?: LevelHafalan | null;
  defaultUrutan: number;
  onClose: () => void;
  onSubmit: (payload: CreateLevelPayload | UpdateLevelPayload) => Promise<void>;
  isLoading: boolean;
  inline?: boolean;
}

const LevelFormContent: React.FC<LevelFormContentProps> = ({
  initialData,
  defaultUrutan,
  onClose,
  onSubmit,
  isLoading,
  inline = false,
}) => {
  const [namaLevel, setNamaLevel] = useState(initialData?.nama_level || "");
  const [urutan] = useState<number>(initialData?.urutan || defaultUrutan);
  const [targetJuzMin, setTargetJuzMin] = useState<string>(
    initialData?.target_juz_min != null ? String(initialData.target_juz_min) : ""
  );
  const [targetJuzMax, setTargetJuzMax] = useState<string>(
    initialData?.target_juz_max != null ? String(initialData.target_juz_max) : ""
  );
  const [keterangan, setKeterangan] = useState(initialData?.keterangan || "");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!namaLevel.trim()) {
      setErrorMsg("Nama level wajib diisi.");
      return;
    }

    const minJuz = targetJuzMin.trim() !== "" ? parseInt(targetJuzMin, 10) : null;
    const maxJuz = targetJuzMax.trim() !== "" ? parseInt(targetJuzMax, 10) : null;

    if (minJuz !== null && (isNaN(minJuz) || minJuz < 1 || minJuz > 30)) {
      setErrorMsg("Target juz minimal harus antara 1 sampai 30.");
      return;
    }

    if (maxJuz !== null && (isNaN(maxJuz) || maxJuz < 1 || maxJuz > 30)) {
      setErrorMsg("Target juz maksimal harus antara 1 sampai 30.");
      return;
    }

    if (minJuz !== null && maxJuz !== null && minJuz > maxJuz) {
      setErrorMsg("Target juz minimal tidak boleh lebih besar dari target juz maksimal.");
      return;
    }

    try {
      await onSubmit({
        nama_level: namaLevel.trim(),
        urutan: Number(urutan) || 1,
        target_juz_min: minJuz,
        target_juz_max: maxJuz,
        keterangan: keterangan.trim() ? keterangan.trim() : null,
      });
      onClose();
    } catch {
      // Keep open on error; toast handled by mutation onError
    }
  };

  const isEdit = !!initialData;

  const fields = (
    <div className="space-y-4">
      {errorMsg && (
        <div
          role="alert"
          className="p-3 text-xs font-medium rounded-md bg-destructive/10 text-destructive border border-destructive/20"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="space-y-1.5 sm:col-span-6">
          <Label htmlFor="nama_level" className="text-xs font-medium">
            Nama Level <span className="text-destructive">*</span>
          </Label>
          <Input
            id="nama_level"
            placeholder="Contoh: Level 1 - Juz 30"
            value={namaLevel}
            onChange={(e) => setNamaLevel(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5 sm:col-span-3">
          <Label htmlFor="target_juz_min" className="text-xs font-medium">
            Juz Min
          </Label>
          <Input
            id="target_juz_min"
            type="number"
            min={1}
            max={30}
            placeholder="1–30"
            value={targetJuzMin}
            onChange={(e) => setTargetJuzMin(e.target.value)}
          />
        </div>

        <div className="space-y-1.5 sm:col-span-3">
          <Label htmlFor="target_juz_max" className="text-xs font-medium">
            Juz Max
          </Label>
          <Input
            id="target_juz_max"
            type="number"
            min={1}
            max={30}
            placeholder="1–30"
            value={targetJuzMax}
            onChange={(e) => setTargetJuzMax(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="keterangan" className="text-xs font-medium">
          Keterangan (Opsional)
        </Label>
        <Textarea
          id="keterangan"
          placeholder="Catatan atau capaian hafalan untuk level ini..."
          value={keterangan}
          onChange={(e) => setKeterangan(e.target.value)}
          rows={2}
        />
      </div>
    </div>
  );

  if (inline) {
    return (
      <form
        onSubmit={handleSubmit}
        className="rounded-lg border bg-muted/30 p-4 space-y-4 mb-4"
      >
        <h4 className="text-sm font-semibold text-foreground">
          {isEdit ? `Edit Level: ${initialData.nama_level}` : "Tambah Level Baru"}
        </h4>
        {fields}
        <div className="flex items-center justify-end gap-2 pt-2 border-t">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isLoading}
          >
            Batal
          </Button>
          <Button type="submit" size="sm" disabled={isLoading || !namaLevel.trim()}>
            {isLoading ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Simpan Level"}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>
          {isEdit ? "Edit Level Hafalan" : "Tambah Level Hafalan"}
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
        <Button type="submit" disabled={isLoading || !namaLevel.trim()}>
          {isLoading ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Tambah Level"}
        </Button>
      </DialogFooter>
    </form>
  );
};

export const LevelFormModal: React.FC<LevelFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  defaultUrutan = 1,
  isLoading = false,
  inline = false,
}) => {
  if (inline) {
    if (!isOpen) return null;
    return (
      <LevelFormContent
        key={initialData?.id_level ? `edit-${initialData.id_level}` : `create-${defaultUrutan}`}
        initialData={initialData}
        defaultUrutan={defaultUrutan}
        onClose={onClose}
        onSubmit={onSubmit}
        isLoading={isLoading}
        inline
      />
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {isOpen && (
          <LevelFormContent
            key={initialData?.id_level ? `edit-${initialData.id_level}` : `create-${defaultUrutan}`}
            initialData={initialData}
            defaultUrutan={defaultUrutan}
            onClose={onClose}
            onSubmit={onSubmit}
            isLoading={isLoading}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
