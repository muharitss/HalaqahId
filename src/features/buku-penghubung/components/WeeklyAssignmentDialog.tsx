import { useEffect, useState } from "react";
import { BookOpen, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface WeeklyAssignmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  halaqahName: string;
  idHalaqah: number;
  initialMateri?: string;
  initialInstruksi?: string;
  initialTarget?: number;
  isSaving: boolean;
  onSave: (payload: {
    id_halaqah: number;
    judul_materi: string;
    instruksi_singkat?: string | null;
    target_simak_pekan: number;
  }) => Promise<unknown>;
}

export function WeeklyAssignmentDialog({
  open,
  onOpenChange,
  halaqahName,
  idHalaqah,
  initialMateri = "",
  initialInstruksi = "",
  initialTarget = 5,
  isSaving,
  onSave,
}: WeeklyAssignmentDialogProps) {
  const [materi, setMateri] = useState(initialMateri);
  const [instruksi, setInstruksi] = useState(initialInstruksi);
  const [target, setTarget] = useState(String(initialTarget));

  useEffect(() => {
    if (open) {
      setMateri(initialMateri);
      setInstruksi(initialInstruksi);
      setTarget(String(initialTarget || 5));
    }
  }, [open, initialMateri, initialInstruksi, initialTarget]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (materi.trim().length < 3) return;
    await onSave({
      id_halaqah: idHalaqah,
      judul_materi: materi.trim(),
      instruksi_singkat: instruksi.trim() || null,
      target_simak_pekan: Math.min(7, Math.max(1, Number(target) || 5)),
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4 text-primary" />
            Atur PR Murajaah Pekan Ini
          </DialogTitle>
          <DialogDescription className="text-xs">
            Berlaku untuk seluruh santri aktif di {halaqahName}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pr-materi">Materi Surah / Ayat</Label>
            <Input
              id="pr-materi"
              placeholder="Contoh: QS. An-Naba ayat 1–40"
              value={materi}
              onChange={(e) => setMateri(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pr-target">Target Simak per Pekan (hari)</Label>
            <Input
              id="pr-target"
              type="number"
              min={1}
              max={7}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pr-instruksi">Anjuran Singkat untuk Wali (opsional)</Label>
            <Textarea
              id="pr-instruksi"
              rows={3}
              placeholder="Contoh: Ulangi bakda Maghrib bersama keluarga dengan suara tenang"
              value={instruksi}
              onChange={(e) => setInstruksi(e.target.value.slice(0, 400))}
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isSaving || materi.trim().length < 3}>
              {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Simpan Target Pekan Ini
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
