import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faBuilding, faPen, faTrash, faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import { sekolahService } from "../api/services/sekolahService";
import { useSekolahList } from "../hooks/useSekolahList";
import {
  type SekolahWithCount,
  type JenisLembaga,
  JENIS_LEMBAGA_OPTIONS,
  JENIS_LEMBAGA_LABEL,
} from "@/types/domain/sekolah";
import { toast } from "sonner";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical, Search, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { JENIS_LEMBAGA_NONE_VALUE, validateCreateSekolahForm } from "../utils/sekolah.utils";

const INITIAL_ADD_FORM = {
  nama_sekolah: "",
  jenis_lembaga: "",
  alamat: "",
  admin_name: "",
  admin_email: "",
  admin_password: "",
};

export default function KelolaSekolahPage() {
  const queryClient = useQueryClient();
  const {
    sekolahList,
    isLoading,
    isError,
    refetch,
    search,
    setSearch,
    page,
    setPage,
    totalPages,
    total,
    filterJenis,
    setFilterJenis,
  } = useSekolahList();

  const [searchInput, setSearchInput] = useState(search);
  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  // Modal Add State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState(INITIAL_ADD_FORM);

  // Modal Edit State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedSekolah, setSelectedSekolah] = useState<SekolahWithCount | null>(null);
  const [editFormData, setEditFormData] = useState({
    nama_sekolah: "",
    jenis_lembaga: "",
    alamat: "",
  });

  // Modal Delete State
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [sekolahToDelete, setSekolahToDelete] = useState<SekolahWithCount | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  const invalidateSchoolQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["sekolah-list"] }),
      queryClient.invalidateQueries({ queryKey: ["profil-sekolah"] }),
      queryClient.invalidateQueries({ queryKey: ["tenants"] }),
    ]);
  };

  const commitSearch = () => {
    if (searchInput.trim() !== search.trim()) {
      setSearch(searchInput);
    }
  };

  const handleAddOpenChange = (open: boolean) => {
    setIsAddOpen(open);
    if (!open) {
      setShowPassword(false);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCreateSekolahForm(formData);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await sekolahService.createSekolah(validation.payload);
      if (res.success) {
        toast.success("Sekolah, Tenant & Admin berhasil dibuat!");
        setIsAddOpen(false);
        setShowPassword(false);
        setFormData(INITIAL_ADD_FORM);
        await invalidateSchoolQueries();
      } else {
        toast.error(res.message || "Gagal membuat sekolah");
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditClick = (sekolah: SekolahWithCount) => {
    setSelectedSekolah(sekolah);
    setEditFormData({
      nama_sekolah: sekolah.nama_sekolah,
      jenis_lembaga: sekolah.jenis_lembaga || "",
      alamat: sekolah.alamat || "",
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSekolah) return;

    const trimmedName = editFormData.nama_sekolah.trim();
    if (trimmedName.length < 3) {
      toast.error("Nama sekolah minimal 3 karakter");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await sekolahService.updateSekolah(selectedSekolah.id_sekolah, {
        nama_sekolah: trimmedName,
        jenis_lembaga: editFormData.jenis_lembaga
          ? (editFormData.jenis_lembaga as JenisLembaga)
          : "",
        alamat: editFormData.alamat.trim(),
      });
      if (res.success) {
        toast.success("Data sekolah berhasil diperbarui!");
        setIsEditOpen(false);
        await invalidateSchoolQueries();
      } else {
        toast.error(res.message || "Gagal memperbarui data sekolah");
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = (sekolah: SekolahWithCount) => {
    setSekolahToDelete(sekolah);
    setDeleteConfirmText("");
    setIsDeleteOpen(true);
  };

  const isDeleteConfirmed =
    Boolean(sekolahToDelete) &&
    deleteConfirmText.trim() === sekolahToDelete?.nama_sekolah.trim();

  const handleDeleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sekolahToDelete) return;
    if (!isDeleteConfirmed) {
      toast.error("Nama sekolah yang Anda masukkan tidak cocok!");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await sekolahService.deleteSekolah(sekolahToDelete.id_sekolah);
      if (res.success) {
        toast.success("Sekolah berhasil dinonaktifkan!");
        setIsDeleteOpen(false);
        setSekolahToDelete(null);
        await invalidateSchoolQueries();
      } else {
        toast.error(res.message || "Gagal menonaktifkan sekolah");
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
            Kelola Sekolah
          </h3>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Daftar sekolah yang menggunakan platform Halaqah.id.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => setIsAddOpen(true)} size="sm" className="shadow-sm">
            <FontAwesomeIcon icon={faPlus} className="mr-2 h-4 w-4" />
            Tambah Sekolah & Admin
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Daftar Sekolah</CardTitle>
            <CardDescription>
              {isLoading
                ? "Memuat data..."
                : isError
                ? "Gagal memuat data sekolah"
                : `${total} sekolah terdaftar`}
            </CardDescription>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Select
              value={filterJenis}
              onValueChange={(val) => setFilterJenis(val as JenisLembaga | "ALL")}
            >
              <SelectTrigger className="h-9 w-full sm:w-[170px] text-xs">
                <SelectValue placeholder="Semua Jenis" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Jenis</SelectItem>
                {JENIS_LEMBAGA_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Cari nama sekolah..."
                className="h-9 pl-8 w-full sm:w-[220px] text-xs"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitSearch();
                }}
                onBlur={commitSearch}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Sekolah</TableHead>
                <TableHead className="hidden md:table-cell">Jenis</TableHead>
                <TableHead className="hidden lg:table-cell">Alamat</TableHead>
                <TableHead className="hidden sm:table-cell">Email</TableHead>
                <TableHead className="hidden md:table-cell text-center">Santri / Halaqah</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    Memuat data sekolah...
                  </TableCell>
                </TableRow>
              ) : isError ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 space-y-3">
                    <p className="text-sm text-destructive">Gagal memuat daftar sekolah.</p>
                    <Button variant="outline" size="sm" onClick={() => void refetch()} className="gap-1.5">
                      <RefreshCw className="h-3.5 w-3.5" />
                      Muat Ulang
                    </Button>
                  </TableCell>
                </TableRow>
              ) : sekolahList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    {search || filterJenis !== "ALL"
                      ? "Tidak ada sekolah yang cocok dengan filter"
                      : "Belum ada data sekolah"}
                  </TableCell>
                </TableRow>
              ) : (
                sekolahList.map((sekolah) => (
                  <TableRow key={sekolah.id_sekolah}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border border-border shrink-0">
                          {sekolah.logo_url ? (
                            <img
                              src={sekolah.logo_url}
                              alt={sekolah.nama_sekolah}
                              className="h-full w-full object-contain bg-white p-0.5"
                            />
                          ) : (
                            <FontAwesomeIcon icon={faBuilding} className="text-primary" />
                          )}
                        </div>
                        <span className="truncate">{sekolah.nama_sekolah}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {sekolah.jenis_lembaga ? (
                        <Badge variant="secondary" className="font-normal">
                          {JENIS_LEMBAGA_LABEL[sekolah.jenis_lembaga] ?? sekolah.jenis_lembaga}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell max-w-[240px] truncate">
                      {sekolah.alamat || "-"}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{sekolah.email || "-"}</TableCell>
                    <TableCell className="hidden md:table-cell text-center text-sm text-muted-foreground">
                      {sekolah._count?.santri ?? 0} / {sekolah._count?.halaqah ?? 0}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-32">
                          <DropdownMenuLabel>Aksi</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleEditClick(sekolah)}
                            className="cursor-pointer"
                          >
                            <FontAwesomeIcon icon={faPen} className="h-3 w-3 mr-2" />
                            Ubah
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleDeleteClick(sekolah)}
                            className="cursor-pointer text-destructive focus:text-destructive"
                          >
                            <FontAwesomeIcon icon={faTrash} className="h-3 w-3 mr-2" />
                            Nonaktifkan
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t pt-4">
              <p className="text-xs text-muted-foreground">
                Halaman {page} dari {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || isLoading}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Sebelumnya
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages || isLoading}
                  onClick={() => setPage(page + 1)}
                >
                  Selanjutnya
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* MODAL ADD SEKOLAH */}
      <Dialog open={isAddOpen} onOpenChange={handleAddOpenChange}>
        <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tambah Sekolah & Admin</DialogTitle>
            <DialogDescription>
              Buat sekolah beserta tenant baru dan akun Administrator utamanya.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddSubmit} className="space-y-5 py-4">
            {/* DATA SEKOLAH */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold border-b pb-1 text-primary">Informasi Sekolah</h3>
              <div className="grid gap-2">
                <Label htmlFor="nama_sekolah">Nama Sekolah <span className="text-destructive">*</span></Label>
                <Input
                  id="nama_sekolah"
                  required
                  placeholder="Contoh: Pesantren Daarul Qur'an"
                  value={formData.nama_sekolah}
                  onChange={(e) => setFormData({ ...formData, nama_sekolah: e.target.value })}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="jenis_lembaga">Jenis Lembaga</Label>
                <Select
                  value={formData.jenis_lembaga || undefined}
                  onValueChange={(val) =>
                    setFormData({
                      ...formData,
                      jenis_lembaga: val === JENIS_LEMBAGA_NONE_VALUE ? "" : val,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih jenis lembaga" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={JENIS_LEMBAGA_NONE_VALUE}>Tidak dipilih</SelectItem>
                    {JENIS_LEMBAGA_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="alamat">Alamat</Label>
                <Input
                  id="alamat"
                  placeholder="Contoh: Jl. Sukamaju No. 12, Bandung"
                  value={formData.alamat}
                  onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                />
              </div>
            </div>

            {/* DATA ADMIN */}
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-semibold border-b pb-1 text-primary">Akun Administrator Utama</h3>
              <div className="grid gap-2">
                <Label htmlFor="admin_name">Nama Lengkap Admin <span className="text-destructive">*</span></Label>
                <Input
                  id="admin_name"
                  required
                  placeholder="Contoh: Muhammad Akhyar"
                  value={formData.admin_name}
                  onChange={(e) => setFormData({ ...formData, admin_name: e.target.value })}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="admin_email">Email Admin <span className="text-destructive">*</span></Label>
                <Input
                  id="admin_email"
                  type="email"
                  required
                  placeholder="Contoh: admin.daurulquran@halaqah.id"
                  value={formData.admin_email}
                  onChange={(e) => setFormData({ ...formData, admin_email: e.target.value })}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="admin_password">Password Admin <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <Input
                    id="admin_password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={72}
                    placeholder="Minimal 8 karakter"
                    value={formData.admin_password}
                    onChange={(e) => setFormData({ ...formData, admin_password: e.target.value })}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full w-10 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <FontAwesomeIcon
                      icon={showPassword ? faEyeSlash : faEye}
                      className="h-4 w-4 text-muted-foreground"
                    />
                  </Button>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => handleAddOpenChange(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Menyimpan..." : "Simpan & Buat Admin"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL EDIT SEKOLAH */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Ubah Profil Sekolah</DialogTitle>
            <DialogDescription>
              Ubah data sekolah yang menggunakan platform ini.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-4 py-3">
            <div className="grid gap-2">
              <Label htmlFor="edit_nama_sekolah">Nama Sekolah <span className="text-destructive">*</span></Label>
              <Input
                id="edit_nama_sekolah"
                required
                value={editFormData.nama_sekolah}
                onChange={(e) => setEditFormData({ ...editFormData, nama_sekolah: e.target.value })}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit_jenis_lembaga">Jenis Lembaga</Label>
              <Select
                value={editFormData.jenis_lembaga || undefined}
                onValueChange={(val) =>
                  setEditFormData({
                    ...editFormData,
                    jenis_lembaga: val === JENIS_LEMBAGA_NONE_VALUE ? "" : val,
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih jenis lembaga" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={JENIS_LEMBAGA_NONE_VALUE}>Tidak dipilih</SelectItem>
                  {JENIS_LEMBAGA_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit_alamat">Alamat</Label>
              <Input
                id="edit_alamat"
                value={editFormData.alamat}
                onChange={(e) => setEditFormData({ ...editFormData, alamat: e.target.value })}
              />
            </div>

            <DialogFooter className="pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL DELETE SEKOLAH */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <FontAwesomeIcon icon={faTrash} />
              Konfirmasi Nonaktifkan Sekolah
            </DialogTitle>
            <DialogDescription>
              Tindakan ini akan menonaktifkan sekolah sementara beserta seluruh akun satu-sekolah, Halaqah, dan data Santri di bawah sekolah ini. Data dapat dipulihkan melalui Tempat Sampah.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleDeleteSubmit} className="space-y-4 py-2">
            <div className="bg-destructive/10 p-3 rounded-lg text-sm text-destructive border border-destructive/20">
              <strong>Peringatan!</strong> Seluruh akses pengguna yang hanya terhubung ke <strong>{sekolahToDelete?.nama_sekolah}</strong> akan ditutup sementara setelah penonaktifan ini.
            </div>

            <div className="grid gap-2">
              <Label htmlFor="delete_confirm_text">
                Ketik kembali nama sekolah untuk konfirmasi: <br />
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {sekolahToDelete?.nama_sekolah}
                </span>
              </Label>
              <Input
                id="delete_confirm_text"
                required
                placeholder="Masukkan nama sekolah dengan tepat"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsDeleteOpen(false)}>
                Batal
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={isSubmitting || !isDeleteConfirmed}
              >
                {isSubmitting ? "Menonaktifkan..." : "Ya, Nonaktifkan Sekolah"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
