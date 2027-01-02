import { useState, useRef, useEffect } from "react";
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
  Edit2,
  Trash2,
  Layers,
  ArrowLeft,
  CheckCircle2,
  Loader2,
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
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";

export function KelolaRubrikPage() {
  const navigate = useNavigate();
  const [filterTipe, setFilterTipe] = useState<TipeRubrik | "ALL">("ALL");

  const {
    data: rubrikList = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useRubrikList(filterTipe === "ALL" ? undefined : filterTipe);
  const { removeMutation } = useRubrikMutations();

  const [formOpen, setFormOpen] = useState(false);
  const [editingRubrik, setEditingRubrik] = useState<RubrikTemplate | null>(null);
  const [presetTemplate, setPresetTemplate] = useState<RubrikPresetSeed | null>(null);

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkingRubrikId, setLinkingRubrikId] = useState<number | null>(null);
  const linkingRubrik = rubrikList.find((r) => r.id_rubrik === linkingRubrikId) ?? null;

  const [deletingId, setDeletingId] = useState<number | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if ((formOpen || linkOpen) && editorRef.current) {
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      editorRef.current.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "nearest",
      });
    }
  }, [formOpen, linkOpen, editingRubrik?.id_rubrik, linkingRubrikId]);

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
      if (editingRubrik?.id_rubrik === deletingId) {
        setFormOpen(false);
        setEditingRubrik(null);
      }
      if (linkingRubrikId === deletingId) {
        setLinkOpen(false);
        setLinkingRubrikId(null);
      }
      toast.success("Template rubrik berhasil dihapus");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Gagal menghapus rubrik"));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="w-full space-y-6 text-left pb-20 md:pb-12">
      {/* Unified Settings Shell Header (Artboard 15) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => navigate("/kepala-muhafidz/settings")}
            className="rounded-xl h-9 w-9 shrink-0 bg-card hover:bg-muted shadow-xs"
            title="Kembali ke Pengaturan"
            aria-label="Kembali ke Pengaturan"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
                Rubrik Penilaian
              </h1>
              <Badge
                variant="outline"
                className="rounded-full text-[11px] font-medium bg-sidebar-accent text-sidebar-accent-foreground border-transparent"
              >
                Fitur Aktif
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1 mb-0 max-w-[65ch]">
              Kelola template kriteria dan bobot penilaian terstruktur untuk setoran harian dan ujian tahfidz.
            </p>
          </div>
        </div>

        <Button
          type="button"
          onClick={() => handleOpenCreate(null)}
          size="sm"
          className="h-9 gap-1.5 self-start sm:self-center shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Rubrik
        </Button>
      </div>

      {/* Main Card: Daftar Template Rubrik */}
      <Card className="shadow-sm border-border overflow-hidden">
        <CardHeader className="py-4 px-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 space-y-0">
          <div className="space-y-0.5 min-w-0">
            <CardTitle className="text-base font-semibold">
              Daftar Template Rubrik
            </CardTitle>
            <CardDescription className="text-xs max-w-[65ch]">
              Pilih rubrik untuk mengubah kriteria penilaian atau menautkannya ke kategori setoran.
            </CardDescription>
          </div>

          {/* Segmented Filter */}
          <div
            role="group"
            aria-label="Filter tipe rubrik"
            className="flex items-center gap-1 bg-muted/60 border border-border p-1 rounded-lg self-start sm:self-auto shrink-0"
          >
            {(["ALL", "SETORAN", "UJIAN"] as const).map((tipe) => {
              const isActive = filterTipe === tipe;
              return (
                <button
                  key={tipe}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setFilterTipe(tipe)}
                  className={cn(
                    "h-7 text-xs px-3 rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground font-medium"
                  )}
                >
                  {tipe === "ALL" ? "Semua" : tipe === "SETORAN" ? "Setoran" : "Ujian"}
                </button>
              );
            })}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div
              className="divide-y divide-border"
              aria-busy="true"
              aria-label="Memuat daftar rubrik penilaian"
            >
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="px-6 py-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-center"
                >
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-40 rounded" />
                    <Skeleton className="h-3 w-24 rounded" />
                  </div>
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-4 w-48 rounded" />
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <div className="flex justify-end gap-2">
                    <Skeleton className="h-8 w-20 rounded-md" />
                    <Skeleton className="h-8 w-16 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-destructive font-medium">
                Gagal memuat rubrik penilaian:{" "}
                {getErrorMessage(error, "Terjadi kesalahan")}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refetch()}
              >
                Muat Ulang
              </Button>
            </div>
          ) : rubrikList.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-3">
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
                  type="button"
                  size="sm"
                  onClick={() => handleOpenCreate(STANDARD_RUBRIK_TEMPLATE)}
                  className="gap-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Gunakan Template Standar
                </Button>
                <Button
                  type="button"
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
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/35">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-6 min-w-[230px] text-xs font-semibold">
                      Nama Rubrik
                    </TableHead>
                    <TableHead className="text-xs font-semibold whitespace-nowrap">
                      Cakupan
                    </TableHead>
                    <TableHead className="text-xs font-semibold min-w-[220px]">
                      Kriteria &amp; Bobot
                    </TableHead>
                    <TableHead className="text-xs font-semibold min-w-[160px]">
                      Kategori Tertaut
                    </TableHead>
                    <TableHead className="text-right pr-6 text-xs font-semibold whitespace-nowrap">
                      Aksi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rubrikList.map((rubrik) => {
                    const kriteriaSummary = (rubrik.kriteria || [])
                      .map((k) => `${k.nama} (${k.bobot}%)`)
                      .join(", ");
                    const isEditingThis =
                      formOpen && editingRubrik?.id_rubrik === rubrik.id_rubrik;

                    return (
                      <TableRow
                        key={rubrik.id_rubrik}
                        className={cn(
                          "transition-colors",
                          isEditingThis
                            ? "bg-sidebar-accent/35 hover:bg-sidebar-accent/45"
                            : "hover:bg-muted/20"
                        )}
                      >
                        <TableCell className="pl-6 py-3.5">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-sm text-foreground">
                                {rubrik.nama}
                              </span>
                              {rubrik.is_default && (
                                <Badge
                                  variant="outline"
                                  className="rounded-full text-[11px] font-medium bg-sidebar-accent text-sidebar-accent-foreground border-transparent gap-1 py-0 h-5"
                                >
                                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                  Default
                                </Badge>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground tabular-nums">
                              {rubrik.kriteria?.length || 0} kriteria penilaian
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="py-3.5 whitespace-nowrap">
                          <Badge
                            variant={rubrik.tipe === "SETORAN" ? "outline" : "secondary"}
                            className="rounded-full text-[11px] font-medium px-2.5"
                          >
                            {rubrik.tipe}
                          </Badge>
                        </TableCell>

                        <TableCell className="py-3.5">
                          <div
                            className="text-xs text-muted-foreground max-w-[300px] truncate"
                            title={kriteriaSummary}
                          >
                            {kriteriaSummary || "—"}
                          </div>
                        </TableCell>

                        <TableCell className="py-3.5">
                          {rubrik.tipe === "UJIAN" ? (
                            <span className="text-xs text-muted-foreground">
                              Dipakai di Ujian
                            </span>
                          ) : (
                            <div className="flex flex-wrap gap-1 max-w-[220px]">
                              {rubrik.kategori && rubrik.kategori.length > 0 ? (
                                rubrik.kategori.map((kat) => (
                                  <Badge
                                    key={kat.id_kategori}
                                    variant="outline"
                                    className="rounded-full text-[11px] font-medium px-2 py-0 h-5"
                                  >
                                    {kat.nama_kategori}
                                  </Badge>
                                ))
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  Belum ditautkan
                                </span>
                              )}
                            </div>
                          )}
                        </TableCell>

                        <TableCell className="text-right pr-6 py-3.5 whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {rubrik.tipe === "SETORAN" && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 gap-1 text-xs"
                                aria-label={`Tautkan kategori ke ${rubrik.nama}`}
                                onClick={() => handleLinkKategori(rubrik)}
                              >
                                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                                Kategori
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-8 gap-1 text-xs"
                              aria-label={`Ubah rubrik ${rubrik.nama}`}
                              onClick={() => handleEdit(rubrik)}
                            >
                              <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Ubah
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              aria-label={`Hapus rubrik ${rubrik.nama}`}
                              onClick={() => setDeletingId(rubrik.id_rubrik)}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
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

      {/* Inline Editor / Link Kategori Panels below table (Artboard 15) */}
      <div ref={editorRef} className="space-y-6">
        <RubrikFormDialog
          inline
          open={formOpen}
          onOpenChange={setFormOpen}
          initialData={editingRubrik}
          presetTemplate={presetTemplate}
          onLinkKategori={
            editingRubrik && editingRubrik.tipe === "SETORAN"
              ? () => handleLinkKategori(editingRubrik)
              : undefined
          }
        />

        <LinkKategoriDialog
          inline
          open={linkOpen}
          onOpenChange={setLinkOpen}
          rubrik={linkingRubrik}
        />
      </div>

      {/* Delete Confirmation Alert */}
      <AlertDialog
        open={!!deletingId}
        onOpenChange={(open) => {
          if (!open && !removeMutation.isPending) setDeletingId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Rubrik Penilaian?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan menghapus template rubrik penilaian. Jika rubrik
              sudah pernah digunakan dalam setoran, riwayat nilai setoran yang
              sudah tersimpan tidak akan hilang.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removeMutation.isPending}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={removeMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                void handleDeleteConfirm();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {removeMutation.isPending && (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default KelolaRubrikPage;
