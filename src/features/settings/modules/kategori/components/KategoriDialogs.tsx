import { Lock, XCircle } from "lucide-react";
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
  JENIS_KATEGORI_OPTIONS,
  JENIS_KONTEN_OPTIONS,
  type JenisKategoriSetoran,
  type JenisKontenSetoran,
  type KategoriSetoran,
} from "../types/kategori.types";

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
}) {
  const isQuran = jenisKonten === "QURAN";

  return (
    <div className="space-y-3.5">
      <div className="space-y-1.5">
        <Label htmlFor={`${prefix}-nama`} className="text-xs font-semibold">
          Nama Kategori
        </Label>
        <Input
          id={`${prefix}-nama`}
          value={namaKategori}
          onChange={(e) => setNamaKategori(e.target.value)}
          placeholder="Contoh: Ziyadah Harian, Setoran Hadits Arbain"
          className="h-9 text-sm"
          required
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor={`${prefix}-konten`} className="text-xs font-semibold flex items-center gap-1">
            Jenis Konten
            {lockJenisKonten ? <Lock className="h-3 w-3 text-muted-foreground" /> : null}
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
            <p className="text-[10px] text-muted-foreground">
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
        <Label htmlFor={`${prefix}-deskripsi`} className="text-xs font-semibold">
          Deskripsi (Opsional)
        </Label>
        <Textarea
          id={`${prefix}-deskripsi`}
          value={deskripsi}
          onChange={(e) => setDeskripsi(e.target.value)}
          placeholder="Keterangan singkat mengenai kategori ini..."
          className="text-sm min-h-[72px]"
        />
      </div>

      <div className="flex items-start gap-2.5 pt-1 rounded-lg border border-border bg-muted/20 p-3">
        <Checkbox
          id={`${prefix}-validasi`}
          checked={isQuran && perluValidasiUrutan}
          disabled={!isQuran}
          onCheckedChange={(checked) => setPerluValidasiUrutan(!!checked)}
          className="mt-0.5"
        />
        <div className="space-y-0.5">
          <Label
            htmlFor={`${prefix}-validasi`}
            className={`text-xs font-semibold block ${isQuran ? "cursor-pointer" : "text-muted-foreground"}`}
          >
            Validasi Urutan Ayat (Sequence Validation)
          </Label>
          <span className="text-[11px] text-muted-foreground block leading-tight">
            {isQuran
              ? "Maksimal 1 kategori Al-Quran aktif dapat menggunakan validasi berurutan (misalnya Ziyadah)."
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
  const isEditLocked = (selectedKategori?._count?.setoran ?? 0) > 0;

  return (
    <>
      {/* ── DIALOG: TAMBAH ── */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <form onSubmit={handleCreate} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-base font-bold">Tambah Kategori Setoran</DialogTitle>
              <DialogDescription className="text-xs">
                Buat kategori setoran Al-Quran maupun materi non-Al-Quran (Hadits, Doa/Dzikir, Matan, atau Kustom).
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
            />
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreateOpen(false)}
                className="text-xs h-9"
              >
                Batal
              </Button>
              <Button type="submit" size="sm" disabled={isCreating} className="text-xs h-9 font-semibold">
                {isCreating ? "Menyimpan..." : "Simpan Kategori"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── DIALOG: UBAH ── */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <form onSubmit={handleUpdate} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-base font-bold">Ubah Kategori</DialogTitle>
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
            />
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsEditOpen(false)}
                className="text-xs h-9"
              >
                Batal
              </Button>
              <Button type="submit" size="sm" disabled={isUpdating} className="text-xs h-9 font-semibold">
                {isUpdating ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── DIALOG: HAPUS ── */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2 text-destructive">
              <XCircle className="h-5 w-5" />
              Hapus Kategori?
            </DialogTitle>
            <DialogDescription className="text-xs pt-1.5 leading-relaxed">
              Apakah Anda yakin ingin menghapus kategori <strong>&quot;{selectedKategori?.nama_kategori}&quot;</strong>?
              <br />
              <span className="text-muted-foreground block mt-1.5 text-[11px] bg-muted/40 p-2 rounded border border-border">
                <strong>Catatan:</strong> Penghapusan ini bersifat aman. Riwayat setoran lama yang telah dicatat di bawah kategori ini tidak akan hilang dari database. Namun, kategori ini tidak dapat dipilih lagi untuk setoran baru.
              </span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-3">
            <Button variant="outline" size="sm" onClick={() => setIsDeleteOpen(false)} className="text-xs h-9">
              Batal
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting}
              className="text-xs h-9 font-semibold"
            >
              {isDeleting ? "Menghapus..." : "Ya, Hapus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
