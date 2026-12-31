import { useEffect, useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Textarea } from "@/components/ui/textarea";
import { useSaveWaveMutation } from "../hooks/usePpdbQueries";
import type {
  BerkasKey,
  BerkasRequirement,
  PpdbWave,
  PpdbWavesListData,
  StatusGelombangPpdb,
} from "../types/ppdb.types";

const BERKAS_LABELS: Array<{ key: BerkasKey; label: string }> = [
  { key: "kk", label: "Kartu Keluarga (KK)" },
  { key: "akta", label: "Akta Kelahiran" },
  { key: "foto", label: "Pas Foto 3x4" },
  { key: "bukti_transfer", label: "Bukti Transfer (Opsional)" },
];

export function WaveSettingsDialog({
  open,
  onOpenChange,
  wavesData,
  editingWave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wavesData: PpdbWavesListData | undefined;
  editingWave: PpdbWave | null;
}) {
  const saveMut = useSaveWaveMutation();
  const [nama, setNama] = useState("Gelombang 1 TA 2026/2027");
  const [kode, setKode] = useState("G1-2026");
  const [tahunAjaranId, setTahunAjaranId] = useState("");
  const [tanggalBuka, setTanggalBuka] = useState("2026-01-12");
  const [tanggalTutup, setTanggalTutup] = useState("2026-03-31");
  const [status, setStatus] = useState<StatusGelombangPpdb>("DIBUKA");
  const [catatanPublik, setCatatanPublik] = useState("");
  const [aturanBerkas, setAturanBerkas] = useState<Record<BerkasKey, BerkasRequirement>>({
    kk: "WAJIB",
    akta: "OPSIONAL",
    foto: "OPSIONAL",
    bukti_transfer: "NONAKTIF",
  });
  const [quotas, setQuotas] = useState<
    Array<{ id_program: number; kuota_maks: number; aktif_daftar_tunggu: boolean; deskripsi_singkat: string }>
  >([]);

  useEffect(() => {
    if (!open || !wavesData) return;
    if (editingWave) {
      setNama(editingWave.nama_gelombang);
      setKode(editingWave.kode_gelombang);
      setTahunAjaranId(String(editingWave.id_tahun_ajaran));
      setTanggalBuka(editingWave.tanggal_buka.slice(0, 10));
      setTanggalTutup(editingWave.tanggal_tutup.slice(0, 10));
      setStatus(editingWave.status);
      setCatatanPublik(editingWave.catatan_publik || "");
      setAturanBerkas(editingWave.aturan_berkas);
      setQuotas(
        (editingWave.kuota_program || []).map((k) => ({
          id_program: k.id_program,
          kuota_maks: k.kuota_maks,
          aktif_daftar_tunggu: k.aktif_daftar_tunggu,
          deskripsi_singkat: k.deskripsi_singkat || "",
        }))
      );
    } else {
      const defaultTa = wavesData.tahun_ajaran_options[0]?.id_tahun_ajaran;
      setTahunAjaranId(defaultTa ? String(defaultTa) : "");
      setNama(`Gelombang ${wavesData.waves.length + 1}`);
      setKode(`G${wavesData.waves.length + 1}-${new Date().getFullYear()}`);
      setStatus("DIBUKA");
      setCatatanPublik("");
      setAturanBerkas({
        kk: "WAJIB",
        akta: "OPSIONAL",
        foto: "OPSIONAL",
        bukti_transfer: "NONAKTIF",
      });
      setQuotas(
        wavesData.program_options.slice(0, 3).map((p) => ({
          id_program: p.id_program,
          kuota_maks: 25,
          aktif_daftar_tunggu: true,
          deskripsi_singkat: p.deskripsi || "",
        }))
      );
    }
  }, [open, editingWave, wavesData]);

  const handleSave = async () => {
    if (!tahunAjaranId) {
      toast.error("Pilih Tahun Ajaran terlebih dahulu");
      return;
    }
    if (quotas.length === 0) {
      toast.error("Tambahkan minimal satu program dan kuota");
      return;
    }
    await saveMut.mutateAsync({
      id: editingWave?.id_gelombang,
      payload: {
        id_tahun_ajaran: Number(tahunAjaranId),
        nama_gelombang: nama.trim(),
        kode_gelombang: kode.trim(),
        tanggal_buka: tanggalBuka,
        tanggal_tutup: tanggalTutup,
        status,
        aturan_berkas: aturanBerkas,
        catatan_publik: catatanPublik.trim() || null,
        kuota_program: quotas.map((q, idx) => ({
          id_program: q.id_program,
          kuota_maks: Math.max(1, Number(q.kuota_maks) || 1),
          aktif_daftar_tunggu: q.aktif_daftar_tunggu,
          deskripsi_singkat: q.deskripsi_singkat.trim() || null,
          urutan: idx + 1,
        })),
      },
    });
    onOpenChange(false);
  };

  const micrositeUrl = wavesData?.sekolah?.slug
    ? `${window.location.origin}/ppdb/${wavesData.sekolah.slug}`
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[680px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingWave ? "Atur Gelombang PPDB" : "Buat Gelombang PPDB Baru"}
          </DialogTitle>
          <DialogDescription>
            Tentukan periode pendaftaran, kuota per program, syarat berkas, dan status gelombang.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {micrositeUrl && (
            <div className="rounded-lg border border-border bg-muted/40 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Link Microsite Publik</p>
                <p className="text-xs font-medium text-foreground truncate">{micrositeUrl}</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 shrink-0 gap-1.5"
                onClick={() => {
                  navigator.clipboard.writeText(micrositeUrl);
                  toast.success("Link microsite disalin");
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Salin
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Nama Gelombang</Label>
              <Input value={nama} onChange={(e) => setNama(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Kode Gelombang</Label>
              <Input value={kode} onChange={(e) => setKode(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Tahun Ajaran</Label>
              <Select value={tahunAjaranId} onValueChange={setTahunAjaranId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih tahun ajaran" />
                </SelectTrigger>
                <SelectContent>
                  {(wavesData?.tahun_ajaran_options || []).map((ta) => (
                    <SelectItem key={ta.id_tahun_ajaran} value={String(ta.id_tahun_ajaran)}>
                      {ta.nama} {ta.is_aktif ? "(Aktif)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as StatusGelombangPpdb)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft (Belum Dibuka)</SelectItem>
                  <SelectItem value="DIBUKA">Dibuka</SelectItem>
                  <SelectItem value="DITUTUP">Ditutup</SelectItem>
                  <SelectItem value="ARSIP">Arsip</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Tanggal Buka</Label>
              <Input type="date" value={tanggalBuka} onChange={(e) => setTanggalBuka(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Tanggal Tutup</Label>
              <Input type="date" value={tanggalTutup} onChange={(e) => setTanggalTutup(e.target.value)} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Kuota per Program</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs gap-1"
                disabled={(wavesData?.program_options || []).length <= quotas.length}
                onClick={() => {
                  const used = new Set(quotas.map((q) => q.id_program));
                  const next = (wavesData?.program_options || []).find((p) => !used.has(p.id_program));
                  if (next) {
                    setQuotas((prev) => [
                      ...prev,
                      { id_program: next.id_program, kuota_maks: 20, aktif_daftar_tunggu: true, deskripsi_singkat: "" },
                    ]);
                  }
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Program
              </Button>
            </div>
            <div className="space-y-2">
              {quotas.map((q, idx) => (
                <div key={q.id_program} className="rounded-lg border border-border p-3 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-6">
                      <Select
                        value={String(q.id_program)}
                        onValueChange={(val) =>
                          setQuotas((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, id_program: Number(val) } : row))
                          )
                        }
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(wavesData?.program_options || []).map((p) => (
                            <SelectItem key={p.id_program} value={String(p.id_program)}>
                              {p.nama_program}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        type="number"
                        min={1}
                        className="h-9"
                        value={q.kuota_maks}
                        onChange={(e) =>
                          setQuotas((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, kuota_maks: Number(e.target.value) } : row
                            )
                          )
                        }
                        placeholder="Kuota"
                      />
                    </div>
                    <div className="sm:col-span-3 flex items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                        <Checkbox
                          checked={q.aktif_daftar_tunggu}
                          onCheckedChange={(chk) =>
                            setQuotas((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, aktif_daftar_tunggu: Boolean(chk) } : row
                              )
                            )
                          }
                        />
                        Waitlist
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => setQuotas((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-semibold">Pengaturan Berkas Pendaftaran</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BERKAS_LABELS.map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                  <span className="text-xs font-medium text-foreground">{label}</span>
                  <Select
                    value={aturanBerkas[key]}
                    onValueChange={(v) =>
                      setAturanBerkas((prev) => ({ ...prev, [key]: v as BerkasRequirement }))
                    }
                  >
                    <SelectTrigger className="h-7 w-28 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="WAJIB">Wajib</SelectItem>
                      <SelectItem value="OPSIONAL">Opsional</SelectItem>
                      <SelectItem value="NONAKTIF">Nonaktif</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Catatan Publik (Opsional)</Label>
            <Textarea
              rows={2}
              placeholder="Contoh: Pendaftaran bebas biaya formulir. Tes penempatan dilaksanakan setiap hari Sabtu."
              value={catatanPublik}
              onChange={(e) => setCatatanPublik(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="button" onClick={handleSave} disabled={saveMut.isPending}>
            {saveMut.isPending ? "Menyimpan..." : "Simpan Gelombang"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
