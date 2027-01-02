import { ArrowLeft, BookOpen, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { useTargetSettings, TargetList, TargetDialog } from "../modules";

export default function TargetSettingsPage() {
  const {
    navigate,
    targets,
    isLoading,
    error,
    isFormOpen,
    setIsFormOpen,
    editingTarget,
    deletingTarget,
    setDeletingTarget,
    kategoriList,
    isLoadingKategori,
    form,
    isHarian,
    openCreate,
    openEdit,
    handleSubmit,
    handleDelete,
    isPending,
    isDeleting,
  } = useTargetSettings();

  return (
    <div className="w-full space-y-6 text-left pb-20 md:pb-12">
      {/* Unified Settings Shell Header (Artboard 16) */}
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
                Target Setoran
              </h1>
              <Badge
                variant="outline"
                className="rounded-full text-[11px] font-medium bg-sidebar-accent text-sidebar-accent-foreground border-transparent"
              >
                Fitur Aktif
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1 mb-0 max-w-[65ch]">
              Kelola target capaian setoran harian atau mingguan, hari aktif halaqah, dan arah hafalan per kategori.
            </p>
          </div>
        </div>

        <Button
          type="button"
          onClick={openCreate}
          size="sm"
          className="h-9 gap-1.5 self-start sm:self-center shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Target
        </Button>
      </div>

      {/* Target List Component */}
      <TargetList
        targets={targets}
        isLoading={isLoading}
        error={error}
        openCreate={openCreate}
        openEdit={openEdit}
        setDeletingTarget={setDeletingTarget}
      />

      {/* Info Box Standar Mushaf (tanpa emoji — ikon Lucide BookOpen) */}
      <div className="rounded-xl border border-border bg-muted/40 p-4 flex items-start gap-3">
        <div className="h-7 w-7 rounded-full bg-sidebar-accent text-sidebar-accent-foreground flex items-center justify-center shrink-0 mt-0.5">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="space-y-0.5 text-xs min-w-0">
          <p className="font-semibold text-foreground">
            Standar Mushaf: 15 Baris / Halaman
          </p>
          <p className="text-muted-foreground leading-relaxed max-w-[65ch]">
            Kalkulasi capaian memakai standar mushaf Madinah (15 baris/halaman, 20 halaman/juz) secara konsisten.
          </p>
        </div>
      </div>

      {/* Target Form Dialog Component */}
      <TargetDialog
        isFormOpen={isFormOpen}
        setIsFormOpen={setIsFormOpen}
        editingTarget={editingTarget}
        form={form}
        kategoriList={kategoriList}
        isLoadingKategori={isLoadingKategori}
        isHarian={isHarian}
        isPending={isPending}
        handleSubmit={handleSubmit}
      />

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deletingTarget}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeletingTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Target?</AlertDialogTitle>
            <AlertDialogDescription>
              Target{" "}
              <strong>&quot;{deletingTarget?.nama_target}&quot;</strong> akan
              dihapus. Santri yang menggunakan target ini akan menjadi tidak
              memiliki target (status Bebas).
              <br />
              <br />
              Tindakan ini tidak dapat dibatalkan, tetapi riwayat setoran santri
              tetap aman.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault();
                void handleDelete();
              }}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              {isDeleting && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" aria-hidden="true" />
              )}
              Hapus Target
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
