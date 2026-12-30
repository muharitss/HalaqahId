"use client";

import React, { useState, useEffect, useRef } from "react";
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
  type JenisKelamin,
  STATUS_SANTRI_LABELS,
  JENIS_KELAMIN_LABELS,
} from "@/features/santri/types";
import {
  santriFormSchema,
  type SantriFormPayload,
} from "@/features/santri/validation/santri.schema";
import { type Halaqah } from "@/features/halaqah/api/halaqahService";
import { useTargetList } from "@/features/settings";
import { useProgramList, useProgramLevels } from "@/features/program/api/queries/useProgramQueries";
import { TIPE_TARGET_LABELS, SATUAN_TARGET_LABELS, type TargetSekolah } from "@/types/domain/target";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";

export type { SantriFormPayload };

interface ProgramOption {
  id_program: number;
  nama_program: string;
}

interface LevelOption {
  id_level: number;
  nama_level: string;
}

const EMPTY_TARGETS: TargetSekolah[] = [];
const EMPTY_PROGRAMS: ProgramOption[] = [];
const EMPTY_LEVELS: LevelOption[] = [];

const BIODATA_FIELDS = new Set([
  "jenis_kelamin",
  "tempat_lahir",
  "tanggal_lahir",
  "negara_asal",
  "alamat",
  "catatan_khusus",
]);

interface SantriModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: SantriFormPayload) => void;
  selectedSantri: Partial<Santri> | null;
  isAdmin: boolean;
  mustSelectHalaqah?: boolean;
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
  mustSelectHalaqah,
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const { data: targetListData, isLoading: isLoadingTargets } = useTargetList();
  const targetList = targetListData ?? EMPTY_TARGETS;
  const { data: programListData } = useProgramList();
  const programList: ProgramOption[] = programListData ?? EMPTY_PROGRAMS;
  const activeProgramId = programId ? Number(programId) : programList[0]?.id_program;
  const { data: levelListData } = useProgramLevels(isOpen ? activeProgramId : undefined);
  const levelList: LevelOption[] = levelListData ?? EMPTY_LEVELS;
  const labelSantri = useTerminology("SANTRI");

  const prevOpenRef = useRef(false);
  const prevSantriIdRef = useRef<number | undefined>(undefined);
  const prevAutoHalaqahRef = useRef<number | undefined>(undefined);

  const currentSantriId = selectedSantri?.id_santri;
  const currentAutoHalaqahId = !currentSantriId ? selectedSantri?.id_halaqah : undefined;

  useEffect(() => {
    const justOpened = isOpen && !prevOpenRef.current;
    const santriChanged = isOpen && currentSantriId !== prevSantriIdRef.current;
    const autoHalaqahChanged = isOpen && currentAutoHalaqahId !== prevAutoHalaqahRef.current;

    if (justOpened || santriChanged || autoHalaqahChanged) {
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
      setFieldErrors({});
    }

    prevOpenRef.current = isOpen;
    prevSantriIdRef.current = currentSantriId;
    prevAutoHalaqahRef.current = currentAutoHalaqahId;
  }, [isOpen, currentSantriId, currentAutoHalaqahId, selectedSantri, programList]);

  useEffect(() => {
    if (isOpen && !programId && programList.length > 0) {
      setProgramId(String(programList[0].id_program));
    }
  }, [isOpen, programId, programList]);

  const isAutoHalaqah = !selectedSantri?.id_santri && Boolean(selectedSantri?.id_halaqah);
  const isEditing = Boolean(selectedSantri?.id_santri);
  const requiresHalaqahSelect =
    !isAutoHalaqah && (mustSelectHalaqah ?? (isAdmin || halaqahList.length > 1));
  const todayIso = new Date().toISOString().slice(0, 10);

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const parsedTargetId = targetId === "__none__" ? null : parseInt(targetId, 10);
    const parsedLevelId = levelId === "__none__" ? null : parseInt(levelId, 10);
    const explicitHalaqahId = halaqahId ? parseInt(halaqahId, 10) : undefined;
    const resolvedHalaqahId =
      explicitHalaqahId && explicitHalaqahId > 0
        ? explicitHalaqahId
        : !requiresHalaqahSelect && !isAutoHalaqah && halaqahList.length === 1
          ? halaqahList[0].id_halaqah
          : undefined;

    const rawCandidate = {
      nama_santri: namaSantri,
      nomor_induk_santri: nomorIndukSantri.trim() || null,
      status,
      nomor_telepon: nomorTelepon.trim() || null,
      jenis_kelamin:
        jenisKelamin === "__none__" ? null : (jenisKelamin as JenisKelamin),
      tempat_lahir: tempatLahir.trim() || null,
      tanggal_lahir: tanggalLahir || null,
      negara_asal: negaraAsal.trim() || null,
      alamat: alamat.trim() || null,
      catatan_khusus: catatanKhusus.trim() || null,
      id_target: parsedTargetId,
      id_level: parsedLevelId,
      id_halaqah: resolvedHalaqahId,
    };

    const parsed = santriFormSchema.safeParse(rawCandidate);
    const nextErrors: Record<string, string> = {};

    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
    }

    if (requiresHalaqahSelect && (!resolvedHalaqahId || resolvedHalaqahId <= 0)) {
      nextErrors.id_halaqah = "Pilih halaqah terlebih dahulu";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      if (Object.keys(nextErrors).some((key) => BIODATA_FIELDS.has(key))) {
        setShowBiodata(true);
      }
      const firstMessage = Object.values(nextErrors)[0];
      toast.error(firstMessage || `Periksa kembali data ${labelSantri.toLowerCase()}`);
      return;
    }

    setFieldErrors({});
    const valid = parsed.data!;
    onSave({
      nama_santri: valid.nama_santri,
      nomor_induk_santri: valid.nomor_induk_santri || null,
      status: valid.status,
      nomor_telepon: valid.nomor_telepon || null,
      jenis_kelamin: valid.jenis_kelamin ?? null,
      tempat_lahir: valid.tempat_lahir || null,
      tanggal_lahir: valid.tanggal_lahir || null,
      negara_asal: valid.negara_asal || null,
      alamat: valid.alamat || null,
      catatan_khusus: valid.catatan_khusus || null,
      id_target: valid.id_target ?? null,
      id_level: valid.id_level ?? null,
      id_halaqah: valid.id_halaqah,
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

        <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-2">
          <div className="grid gap-2">
            <Label htmlFor="nama_santri">Nama Lengkap *</Label>
            <Input
              id="nama_santri"
              value={namaSantri}
              onChange={(e) => {
                setNamaSantri(e.target.value);
                clearFieldError("nama_santri");
              }}
              maxLength={150}
              required
              placeholder={`Masukkan nama lengkap ${labelSantri.toLowerCase()}`}
            />
            {fieldErrors.nama_santri && (
              <p className="text-xs text-destructive">{fieldErrors.nama_santri}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="nomor_induk_santri">
                NIS <span className="text-xs text-muted-foreground font-normal">(opsional)</span>
              </Label>
              <Input
                id="nomor_induk_santri"
                value={nomorIndukSantri}
                onChange={(e) => {
                  setNomorIndukSantri(e.target.value);
                  clearFieldError("nomor_induk_santri");
                }}
                maxLength={50}
                placeholder="Auto jika kosong"
                className="font-mono"
              />
              {fieldErrors.nomor_induk_santri && (
                <p className="text-xs text-destructive">{fieldErrors.nomor_induk_santri}</p>
              )}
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
              onChange={(e) => {
                setNomorTelepon(e.target.value);
                clearFieldError("nomor_telepon");
              }}
              maxLength={30}
              type="tel"
              placeholder="Contoh: 08123456789"
            />
            {fieldErrors.nomor_telepon && (
              <p className="text-xs text-destructive">{fieldErrors.nomor_telepon}</p>
            )}
          </div>

          {/* Halaqah */}
          {requiresHalaqahSelect && (
            <div className="grid gap-2">
              <Label htmlFor="id_halaqah">
                Pilih <Term code="HALAQAH" /> *
              </Label>
              <Select
                value={halaqahId}
                onValueChange={(val) => {
                  setHalaqahId(val);
                  clearFieldError("id_halaqah");
                }}
              >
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
              {fieldErrors.id_halaqah && (
                <p className="text-xs text-destructive">{fieldErrors.id_halaqah}</p>
              )}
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
                    {programList.map((p) => (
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
                    {levelList.map((lvl) => (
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
                  <Select
                    value={jenisKelamin}
                    onValueChange={(val) => {
                      setJenisKelamin(val);
                      clearFieldError("jenis_kelamin");
                    }}
                  >
                    <SelectTrigger id="create-jk" className="h-9">
                      <SelectValue placeholder="Pilih" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Belum diisi</SelectItem>
                      <SelectItem value="LAKI_LAKI">{JENIS_KELAMIN_LABELS.LAKI_LAKI}</SelectItem>
                      <SelectItem value="PEREMPUAN">{JENIS_KELAMIN_LABELS.PEREMPUAN}</SelectItem>
                    </SelectContent>
                  </Select>
                  {fieldErrors.jenis_kelamin && (
                    <p className="text-xs text-destructive">{fieldErrors.jenis_kelamin}</p>
                  )}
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
                    max={todayIso}
                    value={tanggalLahir}
                    onChange={(e) => {
                      setTanggalLahir(e.target.value);
                      clearFieldError("tanggal_lahir");
                    }}
                    className="h-9"
                  />
                  {fieldErrors.tanggal_lahir && (
                    <p className="text-xs text-destructive">{fieldErrors.tanggal_lahir}</p>
                  )}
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
