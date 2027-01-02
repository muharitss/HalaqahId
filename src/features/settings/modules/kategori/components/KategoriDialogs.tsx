import { useState, useEffect } from "react";
import { Loader2, Lock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  JENIS_KATEGORI_OPTIONS,
  JENIS_KONTEN_OPTIONS,
  type JenisKategoriSetoran,
  type JenisKontenSetoran,
  type KategoriSetoran,
} from "../types/kategori.types";
import { isKategoriLocked, validateKategoriInput } from "../utils/kategoriUtils";

interface KategoriDialogsProps {
  isCreateOpen: boolean;
  setIsCreateOpen: (open: boolean) => void;
  isEditOpen: boolean;
  setIsEditOpen: (open: boolean) => void;
  isDeleteOpen: boolean;
  setIsDeleteOpen: (open: boolean) => void;
  selectedKategori: KategoriSetoran | null;
  namaKategori: string;
  setNamaKategori: (val: string) => void;
  jenisKonten: JenisKontenSetoran;
  setJenisKonten: (val: JenisKontenSetoran) => void;
  jenisKategori: JenisKategoriSetoran;
  setJenisKategori: (val: JenisKategoriSetoran) => void;
  deskripsi: string;
  setDeskripsi: (val: string) => void;
  perluValidasiUrutan: boolean;
  setPerluValidasiUrutan: (val: boolean) => void;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  handleCreate: (e: React.FormEvent) => void;
  handleUpdate: (e: React.FormEvent) => void;
  handleDelete: () => void;
}

function KategoriFormFields({
  prefix,
  namaKategori,
  setNamaKategori,
  jenisKonten,
  setJenisKonten,
  jenisKategori,
  setJenisKategori,
  deskripsi,
  setDeskripsi,
  perluValidasiUrutan,
  setPerluValidasiUrutan,
  lockJenisKonten = false,
  errors,
  onClearError,
}: {
  prefix: "create" | "edit";
  namaKategori: string;
  setNamaKategori: (val: string) => void;
  jenisKonten: JenisKontenSetoran;
  setJenisKonten: (val: JenisKontenSetoran) => void;
  jenisKategori: JenisKategoriSetoran;
  setJenisKategori: (val: JenisKategoriSetoran) => void;
  deskripsi: string;
  setDeskripsi: (val: string) => void;
  perluValidasiUrutan: boolean;
  setPerluValidasiUrutan: (val: boolean) => void;
  lockJenisKonten?: boolean;
  errors: { namaError?: string; deskripsiError?: string };
  onClearError: (field: "namaError" | "deskripsiError") => void;
}) {
  const isQuran = jenisKonten === "QURAN";

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${prefix}-nama`} className="text-xs font-semibold">
          Nama Kategori <span className="text-destructive">*</span>
        </Label>
        <Input
          id={`${prefix}-nama`}
          value={namaKategori}
          onChange={(e) => {
            setNamaKategori(e.target.value);
            if (errors.namaError) onClearError("namaError");
          }}
          placeholder="Contoh: Setoran Ziyadah Harian"
          className="h-9 text-sm"
          maxLength={100}
          aria-invalid={Boolean(errors.namaError)}
          aria-describedby={errors.namaError ? `${prefix}-nama-error` : undefined}
        />
        {errors.namaError && (
          <p id={`${prefix}-nama-error`} role="alert" className="text-xs text-destructive">
            {errors.namaError}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label
            htmlFor={`${prefix}-konten`}
            className="text-xs font-semibold flex items-center gap-1"
          >
            Jenis Konten
            {lockJenisKonten ? (
              <Lock className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
            ) : null}
          </Label>
          <Select
            value={jenisKonten}
            onValueChange={(v) => setJenisKonten(v as JenisKontenSetoran)}
            disabled={lockJenisKonten}
          >
            <SelectTrigger id={`${prefix}-konten`} className="h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {JENIS_KONTEN_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="text-xs">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {lockJenisKonten ? (
            <p className="text-[11px] text-muted-foreground">
              Terkunci karena kategori sudah memiliki data setoran aktif.
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${prefix}-jenis`} className="text-xs font-semibold">
            Tipe Kategori
          </Label>
          <Select
            value={jenisKategori}
            onValueChange={(v) => setJenisKategori(v as JenisKategoriSetoran)}
          >
            <SelectTrigger id={`${prefix}-jenis`} className="h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {JENIS_KATEGORI_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="text-xs">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`${prefix}-deskripsi`} className="text-xs font-semibold">
            Deskripsi (Opsional)
          </Label>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {deskripsi.length}/300
          </span>
        </div>
        <Textarea
          id={`${prefix}-deskripsi`}
          value={deskripsi}
          onChange={(e) => {
            setDeskripsi(e.target.value);
            if (errors.deskripsiError) onClearError("deskripsiError");
          }}
          placeholder="Setoran hafalan baru harian santri sesuai urutan mushaf standar."
          className="text-sm min-h-[72px] resize-none"
          maxLength={300}
          aria-invalid={Boolean(errors.deskripsiError)}
          aria-describedby={errors.deskripsiError ? `${prefix}-deskripsi-error` : undefined}
        />
        {errors.deskripsiError && (
          <p id={`${prefix}-deskripsi-error`} role="alert" className="text-xs text-destructive">
            {errors.deskripsiError}
          </p>
        )}
      </div>

      <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3">
        <Checkbox
          id={`${prefix}-validasi`}
          checked={isQuran && perluValidasiUrutan}
          disabled={!isQuran}
          onCheckedChange={(checked) => setPerluValidasiUrutan(checked === true)}
          className="mt-0.5"
        />
        <div className="space-y-0.5">
          <Label
            htmlFor={`${prefix}-validasi`}
            className={`text-xs font-semibold block ${isQuran ? "cursor-pointer" : "text-muted-foreground"}`}
          >
            Validasi Urutan Ayat
          </Label>
          <span className="text-[11px] text-muted-foreground block leading-snug">
            {isQuran
              ? "Pastikan ayat setoran berikutnya melanjutkan ayat terakhir santri (maksimal 1 kategori Al-Quran)."
              : "Hanya tersedia untuk kategori berjenis konten Al-Quran."}
          </span>
        </div>
      </div>
    </div>
  );
}

export function KategoriDialogs({
  isCreateOpen,
  setIsCreateOpen,
  isEditOpen,
  setIsEditOpen,
  isDeleteOpen,
  setIsDeleteOpen,
  selectedKategori,
  namaKategori,
  setNamaKategori,
  jenisKonten,
  setJenisKonten,
  jenisKategori,
  setJenisKategori,
  deskripsi,
  setDeskripsi,
  perluValidasiUrutan,
  setPerluValidasiUrutan,
  isCreating,
  isUpdating,
  isDeleting,
  handleCreate,
  handleUpdate,
  handleDelete,
}: KategoriDialogsProps) {
  const isEditLocked = isKategoriLocked(selectedKategori);
  const [errors, setErrors] = useState<{ namaError?: string; deskripsiError?: string }>({});

  useEffect(() => {
    if (!isCreateOpen && !isEditOpen) {
      setErrors({});
    }
  }, [isCreateOpen, isEditOpen]);

  const clearError = (field: "namaError" | "deskripsiError") => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const onCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateKategoriInput(namaKategori, deskripsi);
    setErrors({ namaError: validation.namaError, deskripsiError: validation.deskripsiError });
    if (!validation.valid) return;
    handleCreate(e);
  };

  const onEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateKategoriInput(namaKategori, deskripsi);
    setErrors({ namaError: validation.namaError, deskripsiError: validation.deskripsiError });
    if (!validation.valid) return;
    handleUpdate(e);
  };

  return (
    <>
      {/* ── DIALOG: TAMBAH (Artboard 25 Modal 4) ── */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <form onSubmit={onCreateSubmit} className="space-y-4" noValidate>
            <DialogHeader>
              <DialogTitle className="text-base font-bold">
                Tambah Kategori Setoran
              </DialogTitle>
              <DialogDescription className="text-xs">
                Definisikan jenis setoran hafalan baru untuk pencatatan harian halaqah.
              </DialogDescription>
            </DialogHeader>
            <KategoriFormFields
              prefix="create"
              namaKategori={namaKategori}
              setNamaKategori={setNamaKategori}
              jenisKonten={jenisKonten}
              setJenisKonten={setJenisKonten}
              jenisKategori={jenisKategori}
              setJenisKategori={setJenisKategori}
              deskripsi={deskripsi}
              setDeskripsi={setDeskripsi}
              perluValidasiUrutan={perluValidasiUrutan}
              setPerluValidasiUrutan={setPerluValidasiUrutan}
              errors={errors}
              onClearError={clearError}
            />
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreateOpen(false)}
                disabled={isCreating}
                className="text-xs h-9"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isCreating}
                className="text-xs h-9 font-semibold"
              >
                {isCreating && (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                {isCreating ? "Menyimpan..." : "Simpan Kategori"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── DIALOG: UBAH ── */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <form onSubmit={onEditSubmit} className="space-y-4" noValidate>
            <DialogHeader>
              <DialogTitle className="text-base font-bold">
                Ubah Kategori Setoran
              </DialogTitle>
              <DialogDescription className="text-xs">
                Perbarui detail kategori setoran sekolah Anda.
              </DialogDescription>
            </DialogHeader>
            <KategoriFormFields
              prefix="edit"
              namaKategori={namaKategori}
              setNamaKategori={setNamaKategori}
              jenisKonten={jenisKonten}
              setJenisKonten={setJenisKonten}
              jenisKategori={jenisKategori}
              setJenisKategori={setJenisKategori}
              deskripsi={deskripsi}
              setDeskripsi={setDeskripsi}
              perluValidasiUrutan={perluValidasiUrutan}
              setPerluValidasiUrutan={setPerluValidasiUrutan}
              lockJenisKonten={isEditLocked}
              errors={errors}
              onClearError={clearError}
            />
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsEditOpen(false)}
                disabled={isUpdating}
                className="text-xs h-9"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isUpdating}
                className="text-xs h-9 font-semibold"
              >
                {isUpdating && (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                {isUpdating ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── ALERT DIALOG: HAPUS ── */}
      <AlertDialog
        open={isDeleteOpen}
        onOpenChange={(open) => {
          if (!isDeleting) setIsDeleteOpen(open);
        }}
      >
        <AlertDialogContent className="sm:max-w-[420px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" aria-hidden="true" />
              Hapus Kategori?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="text-xs pt-1 leading-relaxed space-y-2 text-muted-foreground">
                <p>
                  Apakah Anda yakin ingin menghapus kategori{" "}
                  <strong className="text-foreground">
                    &quot;{selectedKategori?.nama_kategori}&quot;
                  </strong>
                  ?
                </p>
                <div className="text-[11px] bg-muted/40 p-2.5 rounded-lg border border-border">
                  <strong>Catatan:</strong> Penghapusan ini bersifat aman. Riwayat
                  setoran lama yang telah dicatat di bawah kategori ini tetap
                  tersimpan di database, tetapi kategori ini tidak lagi muncul
                  pada pilihan setoran baru.
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="pt-2">
            <AlertDialogCancel disabled={isDeleting} className="text-xs h-9">
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs h-9 font-semibold"
            >
              {isDeleting && (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              {isDeleting ? "Menghapus..." : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
