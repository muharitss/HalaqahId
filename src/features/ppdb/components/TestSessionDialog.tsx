import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateTestSessionMutation } from "../hooks/usePpdbQueries";
import type { ModeTesPpdb } from "../types/ppdb.types";

export function TestSessionDialog({
  open,
  onOpenChange,
  waveId,
  examiners,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  waveId: number | null;
  examiners: Array<{ id_user: number; name: string; role: string }>;
}) {
  const createMut = useCreateTestSessionMutation();
  const [idPenguji, setIdPenguji] = useState("");
  const [tanggal, setTanggal] = useState("");
  const [jamMulai, setJamMulai] = useState("09:00");
  const [jamSelesai, setJamSelesai] = useState("11:00");
  const [mode, setMode] = useState<ModeTesPpdb>("OFFLINE");
  const [lokasi, setLokasi] = useState("Ruang Tahfidz Ma'had");
  const [kapasitas, setKapasitas] = useState("15");

  useEffect(() => {
    if (!open) return;
    if (!idPenguji && examiners.length > 0) {
      setIdPenguji(String(examiners[0].id_user));
    }
    if (!tanggal) {
      const next = new Date();
      next.setDate(next.getDate() + 3);
      setTanggal(next.toISOString().slice(0, 10));
    }
  }, [open, examiners, idPenguji, tanggal]);

  const handleSubmit = async () => {
    if (!waveId || !idPenguji || !tanggal) return;
    await createMut.mutateAsync({
      id_gelombang: waveId,
      id_penguji: Number(idPenguji),
      tanggal,
      jam_mulai: jamMulai,
      jam_selesai: jamSelesai,
      mode,
      lokasi_atau_link: lokasi.trim() || undefined,
      kapasitas_peserta: Math.max(1, Number(kapasitas) || 15),
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Buat Sesi Tes Penempatan</DialogTitle>
          <DialogDescription>
            Tentukan jadwal penguji, mode pelaksanaan, lokasi atau tautan video call.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label>Penguji / Muhafiz</Label>
            <Select value={idPenguji} onValueChange={setIdPenguji}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih penguji" />
              </SelectTrigger>
              <SelectContent>
                {examiners.map((u) => (
                  <SelectItem key={u.id_user} value={String(u.id_user)}>
                    {u.name} ({u.role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Tanggal</Label>
              <Input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Kapasitas Peserta</Label>
              <Input type="number" min={1} value={kapasitas} onChange={(e) => setKapasitas(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Jam Mulai</Label>
              <Input value={jamMulai} onChange={(e) => setJamMulai(e.target.value)} placeholder="09:00" />
            </div>
            <div className="space-y-1.5">
              <Label>Jam Selesai</Label>
              <Input value={jamSelesai} onChange={(e) => setJamSelesai(e.target.value)} placeholder="11:00" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Mode Pelaksanaan</Label>
            <Select value={mode} onValueChange={(v) => setMode(v as ModeTesPpdb)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="OFFLINE">Offline di Ma&apos;had</SelectItem>
                <SelectItem value="ONLINE_WA">Online (WhatsApp Video)</SelectItem>
                <SelectItem value="ONLINE_ZOOM">Online (Zoom)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{mode === "OFFLINE" ? "Lokasi Ruang Tes" : "Link Meeting / Nomor WA Penguji"}</Label>
            <Input value={lokasi} onChange={(e) => setLokasi(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={!waveId || !idPenguji || createMut.isPending}>
            {createMut.isPending ? "Menyimpan..." : "Simpan Sesi"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
