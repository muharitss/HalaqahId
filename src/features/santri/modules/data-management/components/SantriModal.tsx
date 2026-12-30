"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  type Santri,
  type StatusSantri,
  STATUS_SANTRI_LABELS,
} from "@/features/santri/types";
import { type Halaqah } from "@/features/halaqah/api/halaqahService";
import { useTargetList } from "@/features/settings";
import { useProgramList, useProgramLevels } from "@/features/program/api/queries/useProgramQueries";
import { TIPE_TARGET_LABELS, SATUAN_TARGET_LABELS, type TargetSekolah } from "@/types/domain/target";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";

export interface SantriFormPayload {
  nama_santri: string;
  nomor_induk_santri?: string | null;
  status?: StatusSantri;
  nomor_telepon?: string | null;
  jenis_kelamin?: "L" | "P" | null;
  tempat_lahir?: string | null;
  tanggal_lahir?: string | null;
  negara_asal?: string | null;
  alamat?: string | null;
  catatan_khusus?: string | null;
  id_target: number | null;
  id_level?: number | null;
  id_halaqah: number | undefined;
}

interface SantriModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: SantriFormPayload) => void;
  selectedSantri: Partial<Santri> | null;
  isAdmin: boolean;
  halaqahList: Halaqah[];
  isSubmitting: boolean;
  onPindahHalaqahClick?: (santri: Santri) => void;
}

export function SantriModal({
  isOpen,
  onClose,
  onSave,
  selectedSantri,
  isSubmitting,
  isAdmin,
  halaqahList,
}: SantriModalProps) {
  const [halaqahId, setHalaqahId] = useState<string>("");
  const [targetId, setTargetId] = useState<string>("__none__");
  const [programId, setProgramId] = useState<string>("");
  const [levelId, setLevelId] = useState<string>("__none__");
  const [namaSantri, setNamaSantri] = useState("");
  const [nomorIndukSantri, setNomorIndukSantri] = useState("");
  const [status, setStatus] = useState<StatusSantri>("AKTIF");
  const [nomorTelepon, setNomorTelepon] = useState("");
  const [showBiodata, setShowBiodata] = useState(false);
  const [jenisKelamin, setJenisKelamin] = useState<string>("__none__");
  const [tempatLahir, setTempatLahir] = useState("");
  const [tanggalLahir, setTanggalLahir] = useState("");
  const [negaraAsal, setNegaraAsal] = useState("");
  const [alamat, setAlamat] = useState("");
  const [catatanKhusus, setCatatanKhusus] = useState("");

  const { data: targetList = [] as TargetSekolah[], isLoading: isLoadingTargets } = useTargetList();
  const { data: programList = [] } = useProgramList();
  const activeProgramId = programId ? Number(programId) : programList[0]?.id_program;
  const { data: levelList = [] } = useProgramLevels(isOpen ? activeProgramId : undefined);
  const labelSantri = useTerminology("SANTRI");

  useEffect(() => {
    if (isOpen) {
      setNamaSantri(selectedSantri?.nama_santri ?? "");
      setNomorIndukSantri(selectedSantri?.nomor_induk_santri ?? "");
      setStatus(selectedSantri?.status ?? "AKTIF");
      setNomorTelepon(selectedSantri?.nomor_telepon ?? "");
      setHalaqahId(selectedSantri?.id_halaqah?.toString() ?? "");
      setTargetId(selectedSantri?.id_target ? selectedSantri.id_target.toString() : "__none__");
      setProgramId(
        selectedSantri?.level?.id_program
          ? String(selectedSantri.level.id_program)
          : programList[0]
          ? String(programList[0].id_program)
          : ""
      );
      setLevelId(selectedSantri?.id_level ? String(selectedSantri.id_level) : "__none__");
      setJenisKelamin(selectedSantri?.jenis_kelamin ?? "__none__");
      setTempatLahir(selectedSantri?.tempat_lahir ?? "");
      setTanggalLahir(
        selectedSantri?.tanggal_lahir ? String(selectedSantri.tanggal_lahir).slice(0, 10) : ""
      );
      setNegaraAsal(selectedSantri?.negara_asal ?? "");
      setAlamat(selectedSantri?.alamat ?? "");
      setCatatanKhusus(selectedSantri?.catatan_khusus ?? "");
      setShowBiodata(
        Boolean(
          selectedSantri?.jenis_kelamin ||
            selectedSantri?.tempat_lahir ||
            selectedSantri?.tanggal_lahir ||
            selectedSantri?.alamat ||
            selectedSantri?.negara_asal ||
            selectedSantri?.catatan_khusus
        )
      );
    }
  }, [isOpen, selectedSantri, programList]);

  const isAutoHalaqah = !selectedSantri?.id_santri && Boolean(selectedSantri?.id_halaqah);
  const isEditing = Boolean(selectedSantri?.id_santri);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const parsedTargetId = targetId === "__none__" ? null : parseInt(targetId, 10);
    const parsedLevelId = levelId === "__none__" ? null : parseInt(levelId, 10);
    const parsedHalaqahId = halaqahId ? parseInt(halaqahId, 10) : undefined;

    if (!namaSantri.trim()) {
      toast.error(`Nama ${labelSantri.toLowerCase()} wajib diisi`);
      return;
    }

    if (isAdmin && !isAutoHalaqah && (!parsedHalaqahId || parsedHalaqahId <= 0)) {
      toast.error("Pilih halaqah terlebih dahulu");
      return;
    }

    onSave({
      nama_santri: namaSantri.trim(),
      nomor_induk_santri: nomorIndukSantri.trim() || null,
      status,
      nomor_telepon: nomorTelepon.trim(),
      jenis_kelamin: jenisKelamin === "__none__" ? null : (jenisKelamin as "L" | "P"),
      tempat_lahir: tempatLahir.trim() || null,
      tanggal_lahir: tanggalLahir || null,
      negara_asal: negaraAsal.trim() || null,
      alamat: alamat.trim() || null,
      catatan_khusus: catatanKhusus.trim() || null,
      id_target: parsedTargetId,
      id_level: parsedLevelId,
      id_halaqah: parsedHalaqahId,
    });
  };

  const selectedTarget = targetList.find((t) => t.id_target.toString() === targetId);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? (
              <>
                Edit <Term code="SANTRI" />
              </>
            ) : (
              <>
                Tambah <Term code="SANTRI" /> Baru
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            Isi data <Term code="SANTRI" /> di bawah ini. Biodata tambahan, data wali, dan riwayat dapat dikelola langsung dari panel detail.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid gap-2">
            <Label htmlFor="nama_santri">Nama Lengkap *</Label>
            <Input
              id="nama_santri"
              value={namaSantri}
              onChange={(e) => setNamaSantri(e.target.value)}
              required
              placeholder={`Masukkan nama lengkap ${labelSantri.toLowerCase()}`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="nomor_induk_santri">
                NIS <span className="text-xs text-muted-foreground font-normal">(opsional)</span>
              </Label>
              <Input
                id="nomor_induk_santri"
                value={nomorIndukSantri}
                onChange={(e) => setNomorIndukSantri(e.target.value)}
                placeholder="Auto jika kosong"
                className="font-mono"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={(val: StatusSantri) => setStatus(val)}>
                <SelectTrigger id="status">
                  <SelectValue placeholder="Pilih status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AKTIF">{STATUS_SANTRI_LABELS.AKTIF}</SelectItem>
                  <SelectItem value="CUTI">{STATUS_SANTRI_LABELS.CUTI}</SelectItem>
                  <SelectItem value="LULUS">{STATUS_SANTRI_LABELS.LULUS}</SelectItem>
                  <SelectItem value="KELUAR">{STATUS_SANTRI_LABELS.KELUAR}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="nomor_telepon">
              Nomor Telepon <span className="text-xs text-muted-foreground font-normal">(opsional)</span>
            </Label>
            <Input
              id="nomor_telepon"
              value={nomorTelepon}
              onChange={(e) => setNomorTelepon(e.target.value)}
              type="tel"
              placeholder="Contoh: 08123456789"
            />
          </div>

          {/* Halaqah */}
          {isAdmin && !isAutoHalaqah && (
            <div className="grid gap-2">
              <Label htmlFor="id_halaqah">
                Pilih <Term code="HALAQAH" /> *
              </Label>
              <Select value={halaqahId} onValueChange={setHalaqahId}>
                <SelectTrigger id="id_halaqah">
                  <SelectValue placeholder="Pilih halaqah" />
                </SelectTrigger>
                <SelectContent>
                  {halaqahList.map((h) => (
                    <SelectItem key={h.id_halaqah} value={h.id_halaqah.toString()}>
                      {h.name_halaqah}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {isAutoHalaqah && (
            <div className="bg-muted/40 p-3 rounded-md border border-dashed">
              <p className="text-[11px] uppercase text-muted-foreground font-semibold">
                <Term code="HALAQAH" /> Tujuan
              </p>
              <p className="text-sm font-medium mt-0.5">
                {halaqahList.find((h) => h.id_halaqah.toString() === halaqahId)?.name_halaqah ?? (
                  <>
                    <Term code="HALAQAH" /> saat ini
                  </>
                )}
              </p>
            </div>
          )}

          {/* Level & Target */}
          {programList.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="create-program">Program</Label>
                <Select
                  value={activeProgramId ? String(activeProgramId) : ""}
                  onValueChange={(v) => {
                    setProgramId(v);
                    setLevelId("__none__");
                  }}
                >
                  <SelectTrigger id="create-program">
                    <SelectValue placeholder="Pilih program" />
                  </SelectTrigger>
                  <SelectContent>
                    {programList.map((p: { id_program: number; nama_program: string }) => (
                      <SelectItem key={p.id_program} value={String(p.id_program)}>
                        {p.nama_program}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="create-level">Level Hafalan</Label>
                <Select value={levelId} onValueChange={setLevelId}>
                  <SelectTrigger id="create-level">
                    <SelectValue placeholder="Pilih level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Belum ditentukan</SelectItem>
                    {levelList.map((lvl: { id_level: number; nama_level: string }) => (
                      <SelectItem key={lvl.id_level} value={String(lvl.id_level)}>
                        {lvl.nama_level}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="id_target">
              Target Setoran <span className="text-xs text-muted-foreground font-normal">(opsional)</span>
            </Label>
            {isLoadingTargets ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground h-9 px-3 border rounded-md">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Memuat target...
              </div>
            ) : (
              <Select value={targetId} onValueChange={setTargetId}>
                <SelectTrigger id="id_target">
                  <SelectValue placeholder="Pilih target atau biarkan kosong" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">
                    <span className="text-muted-foreground italic">Tanpa Target (Bebas)</span>
                  </SelectItem>
                  {targetList.map((target) => (
                    <SelectItem key={target.id_target} value={target.id_target.toString()}>
                      {target.nama_target} ({target.nilai_target} {SATUAN_TARGET_LABELS[target.satuan]}/
                      {TIPE_TARGET_LABELS[target.tipe].toLowerCase()})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {selectedTarget?.deskripsi && (
              <p className="text-xs text-muted-foreground">{selectedTarget.deskripsi}</p>
            )}
          </div>

          {/* Collapsible Biodata */}
          <div className="rounded-lg border">
            <button
              type="button"
              onClick={() => setShowBiodata((prev) => !prev)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-foreground hover:bg-muted/40 transition-colors rounded-lg"
            >
              <span>Biodata Lengkap (opsional)</span>
              {showBiodata ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            {showBiodata && (
              <div className="px-3.5 pb-3.5 pt-2 border-t grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="create-jk" className="text-xs">Jenis Kelamin</Label>
                  <Select value={jenisKelamin} onValueChange={setJenisKelamin}>
                    <SelectTrigger id="create-jk" className="h-9">
                      <SelectValue placeholder="Pilih" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Belum diisi</SelectItem>
                      <SelectItem value="L">Laki-laki</SelectItem>
                      <SelectItem value="P">Perempuan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="create-negara" className="text-xs">Negara Asal</Label>
                  <Input
                    id="create-negara"
                    value={negaraAsal}
                    onChange={(e) => setNegaraAsal(e.target.value)}
                    placeholder="Indonesia"
                    className="h-9"
                  />
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="create-tempat-lahir" className="text-xs">Tempat Lahir</Label>
                  <Input
                    id="create-tempat-lahir"
                    value={tempatLahir}
                    onChange={(e) => setTempatLahir(e.target.value)}
                    className="h-9"
                  />
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="create-tanggal-lahir" className="text-xs">Tanggal Lahir</Label>
                  <Input
                    id="create-tanggal-lahir"
                    type="date"
                    value={tanggalLahir}
                    onChange={(e) => setTanggalLahir(e.target.value)}
                    className="h-9"
                  />
                </div>

                <div className="grid gap-1.5 sm:col-span-2">
                  <Label htmlFor="create-alamat" className="text-xs">Alamat</Label>
                  <Textarea
                    id="create-alamat"
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                    rows={2}
                    className="text-sm"
                  />
                </div>

                <div className="grid gap-1.5 sm:col-span-2">
                  <Label htmlFor="create-catatan" className="text-xs">Catatan Khusus</Label>
                  <Textarea
                    id="create-catatan"
                    value={catatanKhusus}
                    onChange={(e) => setCatatanKhusus(e.target.value)}
                    rows={2}
                    className="text-sm"
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {isSubmitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
