import React, { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import type { SesiHalaqah, CreateSesiHalaqahRequest, UpdateSesiHalaqahRequest } from "@/types/domain/sesi-halaqah";
import type { Halaqah } from "@/features/halaqah/types";

interface SesiModalProps {
  isOpen: boolean;
  onClose: () => void;
  sesi: SesiHalaqah | null;
  halaqahList: Halaqah[];
  onSave: (payload: CreateSesiHalaqahRequest | UpdateSesiHalaqahRequest) => Promise<boolean>;
  isSubmitting: boolean;
}

export function SesiModal({ isOpen, onClose, sesi, halaqahList, onSave, isSubmitting }: SesiModalProps) {
  const activeHalaqahIds = new Set(halaqahList.map((h) => h.id_halaqah.toString()));
  const [namaSesi, setNamaSesi] = useState(sesi?.nama_sesi || "");
  const [jamMulai, setJamMulai] = useState(sesi?.jam_mulai || "");
  const [jamSelesai, setJamSelesai] = useState(sesi?.jam_selesai || "");
  const [idHalaqahs, setIdHalaqahs] = useState<string[]>(
    sesi?.halaqahs
      ? sesi.halaqahs
          .map((h) => h.id_halaqah.toString())
          .filter((id) => activeHalaqahIds.size === 0 || activeHalaqahIds.has(id))
      : []
  );
  const [hari, setHari] = useState<number[]>(sesi?.hari || []);

  const isEdit = !!sesi;

  const HARI_OPTIONS = [
    { value: 1, label: "Senin" },
    { value: 2, label: "Selasa" },
    { value: 3, label: "Rabu" },
    { value: 4, label: "Kamis" },
    { value: 5, label: "Jumat" },
    { value: 6, label: "Sabtu" },
    { value: 7, label: "Ahad" },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = namaSesi.trim();
    if (!trimmedName) {
      toast.error("Nama sesi wajib diisi");
      return;
    }

    if (!jamMulai || !jamSelesai || jamMulai >= jamSelesai) {
      toast.error("Jam mulai harus lebih kecil dari jam selesai");
      return;
    }

    if (idHalaqahs.length === 0) {
      toast.error("Pilih minimal satu halaqah");
      return;
    }

    const payload = {
      nama_sesi: trimmedName,
      jam_mulai: jamMulai,
      jam_selesai: jamSelesai,
      hari,
      id_halaqahs: idHalaqahs.map(Number),
    } as CreateSesiHalaqahRequest | UpdateSesiHalaqahRequest;

    const success = await onSave(payload);
    if (success) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Sesi Halaqah" : "Tambah Sesi Halaqah"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nama_sesi">Nama Sesi <span className="text-red-500">*</span></Label>
            <Input
              id="nama_sesi"
              value={namaSesi}
              onChange={(e) => setNamaSesi(e.target.value)}
              placeholder="Contoh: Bada Subuh"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="jam_mulai">Jam Mulai <span className="text-red-500">*</span></Label>
              <Input
                id="jam_mulai"
                type="time"
                value={jamMulai}
                onChange={(e) => setJamMulai(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="jam_selesai">Jam Selesai <span className="text-red-500">*</span></Label>
              <Input
                id="jam_selesai"
                type="time"
                value={jamSelesai}
                onChange={(e) => setJamSelesai(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Hari (Opsional)</Label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 border rounded-md p-3">
              {HARI_OPTIONS.map((h) => (
                <div key={h.value} className="flex items-center space-x-2">
                  <Checkbox
                    id={`hari-${h.value}`}
                    checked={hari.includes(h.value)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setHari([...hari, h.value]);
                      } else {
                        setHari(hari.filter(id => id !== h.value));
                      }
                    }}
                  />
                  <Label htmlFor={`hari-${h.value}`} className="font-normal cursor-pointer text-sm">
                    {h.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Halaqah <span className="text-red-500">*</span></Label>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="all-halaqah"
                  checked={idHalaqahs.length === halaqahList.length && halaqahList.length > 0}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setIdHalaqahs(halaqahList.map(h => h.id_halaqah.toString()));
                    } else {
                      setIdHalaqahs([]);
                    }
                  }}
                />
                <Label htmlFor="all-halaqah" className="text-sm font-normal cursor-pointer text-muted-foreground">
                  Pilih Semua
                </Label>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 border rounded-md p-3 max-h-40 overflow-y-auto">
              {halaqahList.map((h) => (
                <div key={h.id_halaqah} className="flex items-center space-x-2">
                  <Checkbox
                    id={`halaqah-${h.id_halaqah}`}
                    checked={idHalaqahs.includes(h.id_halaqah.toString())}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setIdHalaqahs([...idHalaqahs, h.id_halaqah.toString()]);
                      } else {
                        setIdHalaqahs(idHalaqahs.filter(id => id !== h.id_halaqah.toString()));
                      }
                    }}
                  />
                  <Label htmlFor={`halaqah-${h.id_halaqah}`} className="font-normal cursor-pointer text-sm truncate">
                    {h.name_halaqah}
                  </Label>
                </div>
              ))}
              {halaqahList.length === 0 && (
                <div className="col-span-full text-sm text-muted-foreground italic">
                  Tidak ada data halaqah tersedia.
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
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
