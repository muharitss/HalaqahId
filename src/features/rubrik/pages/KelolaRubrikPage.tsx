import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  ClipboardCheck,
  Plus,
  MoreVertical,
  Edit,
  Trash2,
  Layers,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import { useRubrikList } from "../api/queries/useRubrikQueries";
import { useRubrikMutations } from "../api/mutations/useRubrikMutations";
import {
  RubrikFormDialog,
  LinkKategoriDialog,
  STANDARD_RUBRIK_TEMPLATE,
  type RubrikPresetSeed,
} from "../modules/rubrik-form";
import type { RubrikTemplate, TipeRubrik } from "../types";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";

export function KelolaRubrikPage() {
  const navigate = useNavigate();
  const [filterTipe, setFilterTipe] = useState<TipeRubrik | "ALL">("ALL");

  const { data: rubrikList = [], isLoading } = useRubrikList(
    filterTipe === "ALL" ? undefined : filterTipe
  );
  const { removeMutation } = useRubrikMutations();

  const [formOpen, setFormOpen] = useState(false);
  const [editingRubrik, setEditingRubrik] = useState<RubrikTemplate | null>(null);
  const [presetTemplate, setPresetTemplate] = useState<RubrikPresetSeed | null>(null);

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkingRubrikId, setLinkingRubrikId] = useState<number | null>(null);
  const linkingRubrik = rubrikList.find((r) => r.id_rubrik === linkingRubrikId) ?? null;

  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleOpenCreate = (preset: RubrikPresetSeed | null = null) => {
    setLinkOpen(false);
    setEditingRubrik(null);
    setPresetTemplate(preset);
    setFormOpen(true);
  };

  const handleEdit = (rubrik: RubrikTemplate) => {
    setLinkOpen(false);
    setPresetTemplate(null);
    setEditingRubrik(rubrik);
    setFormOpen(true);
  };

  const handleLinkKategori = (rubrik: RubrikTemplate) => {
    setFormOpen(false);
    setLinkingRubrikId(rubrik.id_rubrik);
    setLinkOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    try {
      await removeMutation.mutateAsync(deletingId);
      toast.success("Template rubrik berhasil dihapus");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal menghapus rubrik"));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/kepala-muhafidz/settings")}
            className="h-9 w-9 shrink-0 mt-0.5"
            aria-label="Kembali ke pengaturan"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Rubrik Penilaian
            </h1>
            <p className="text-sm text-muted-foreground mt-1 max-w-[65ch]">
              Kelola template kriteria &amp; bobot penilaian terstandar untuk setoran harian dan ujian tahfidz.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <Button
            onClick={() => handleOpenCreate(null)}
            size="sm"
            className="gap-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Rubrik
          </Button>
        </div>
      </div>

      {/* Inline Rubrik Editor Panel */}
      <RubrikFormDialog
        inline
        open={formOpen}
        onOpenChange={setFormOpen}
        initialData={editingRubrik}
        presetTemplate={presetTemplate}
      />

      {/* Inline Link Kategori Panel */}
      <LinkKategoriDialog
        inline
        open={linkOpen}
        onOpenChange={setLinkOpen}
        rubrik={linkingRubrik}
      />

      {/* Main Card */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Daftar Template Rubrik</CardTitle>
              <CardDescription className="text-xs max-w-[65ch]">
                Rubrik aktif dapat ditautkan ke kategori setoran agar penilaian otomatis memakai bobot kriteria.
              </CardDescription>
            </div>

            {/* Filter buttons */}
            <div
              role="group"
              aria-label="Filter tipe rubrik"
              className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg self-start sm:self-auto"
            >
              {(["ALL", "SETORAN", "UJIAN"] as const).map((tipe) => (
                <button
                  key={tipe}
                  type="button"
                  aria-pressed={filterTipe === tipe}
                  onClick={() => setFilterTipe(tipe)}
                  className={`h-7 text-xs px-2.5 rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    filterTipe === tipe
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tipe === "ALL" ? "Semua" : tipe === "SETORAN" ? "Setoran" : "Ujian"}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="space-y-3 py-2">
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-14 w-full rounded-md" />
              <Skeleton className="h-14 w-full rounded-md" />
            </div>
          ) : rubrikList.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3 border border-dashed rounded-lg bg-muted/20">
              <div className="h-12 w-12 rounded-full bg-muted text-muted-foreground mx-auto flex items-center justify-center">
                <ClipboardCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-sm text-foreground">
                  Belum Ada Rubrik Penilaian
                </p>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Mulai dari template standar (Tajwid 40%, Kelancaran 40%, Adab 20%), lalu tautkan ke kategori setoran agar muhafiz dapat menilai dengan konsisten.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <Button
                  size="sm"
                  onClick={() => handleOpenCreate(STANDARD_RUBRIK_TEMPLATE)}
                  className="gap-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Gunakan Template Standar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenCreate(null)}
                  className="gap-1.5 text-xs"
                >
                  Buat Rubrik Kosong
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[260px] text-xs font-medium">Nama Rubrik</TableHead>
                    <TableHead className="text-xs font-medium">Tipe</TableHead>
                    <TableHead className="text-xs font-medium">Kriteria Penilaian</TableHead>
                    <TableHead className="text-xs font-medium">Kategori Terkait</TableHead>
                    <TableHead className="text-right text-xs font-medium">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rubrikList.map((rubrik) => {
                    const kriteriaSummary = (rubrik.kriteria || [])
                      .map((k) => `${k.nama} (${k.bobot}%)`)
                      .join(", ");

                    return (
                      <TableRow key={rubrik.id_rubrik}>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-sm text-foreground">
                                {rubrik.nama}
                              </span>
                              {rubrik.is_default && (
                                <Badge variant="secondary" className="text-[10px] gap-1 py-0 h-5">
                                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                  Default
                                </Badge>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {rubrik.kriteria?.length || 0} kriteria penilaian
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          <Badge
                            variant={rubrik.tipe === "SETORAN" ? "outline" : "secondary"}
                            className="text-[10px]"
                          >
                            {rubrik.tipe}
                          </Badge>
                        </TableCell>

                        <TableCell>
                          <div
                            className="text-xs text-muted-foreground max-w-[280px] truncate"
                            title={kriteriaSummary}
                          >
                            {kriteriaSummary || "—"}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-wrap gap-1 max-w-[220px]">
                            {rubrik.kategori && rubrik.kategori.length > 0 ? (
                              rubrik.kategori.map((kat) => (
                                <Badge
                                  key={kat.id_kategori}
                                  variant="outline"
                                  className="text-[10px] px-1.5 py-0 h-5"
                                >
                                  {kat.nama_kategori}
                                </Badge>
                              ))
                            ) : (
                              <span className="text-xs text-muted-foreground italic">
                                Belum ditautkan
                              </span>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {rubrik.tipe === "SETORAN" && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 gap-1 text-xs hidden md:flex"
                                onClick={() => handleLinkKategori(rubrik)}
                              >
                                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                                Kategori
                              </Button>
                            )}

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  aria-label={`Opsi lainnya untuk ${rubrik.nama}`}
                                >
                                  <MoreVertical className="h-4 w-4" aria-hidden="true" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {rubrik.tipe === "SETORAN" && (
                                  <DropdownMenuItem
                                    onClick={() => handleLinkKategori(rubrik)}
                                    className="gap-2 cursor-pointer md:hidden"
                                  >
                                    <Layers className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                                    <span>Tautkan Kategori</span>
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onClick={() => handleEdit(rubrik)}
                                  className="gap-2 cursor-pointer"
                                >
                                  <Edit className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                                  <span>Edit Rubrik</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setDeletingId(rubrik.id_rubrik)}
                                  className="gap-2 cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                                  <span>Hapus</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Alert */}
      <AlertDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Rubrik Penilaian?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan menghapus template rubrik penilaian. Jika rubrik sudah pernah digunakan dalam setoran, riwayat nilai setoran yang sudah tersimpan tidak akan hilang.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default KelolaRubrikPage;
