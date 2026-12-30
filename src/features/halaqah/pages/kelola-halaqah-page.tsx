import { useMemo } from "react";
import { useHalaqahManagement, BuatHalaqah, DaftarHalaqah, EditHalaqah, DeleteHalaqah } from "../modules";
import { SantriModal, SantriDetailDrawer, PindahHalaqahDialog } from "@/features/santri";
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
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";
import { PermissionGate } from "@/components/ui/PermissionGate";

export function KelolaHalaqahPage() {
  const {
    halaqahs,
    santriMap,
    isLoadingHalaqah,
    selectedHalaqah,
    selectedSantri,
    isEditHalaqahOpen,
    isDeleteHalaqahOpen,
    isSantriModalOpen,
    isDetailDrawerOpen,
    isDeleteSantriOpen,
    isMoveSantriOpen,
    isSubmitting,
    setSelectedHalaqah,
    setSelectedSantri,
    setIsEditHalaqahOpen,
    setIsDeleteHalaqahOpen,
    setIsSantriModalOpen,
    setIsDetailDrawerOpen,
    setIsDeleteSantriOpen,
    setIsMoveSantriOpen,
    fetchData,
    invalidateAll,
    handleOpenEditSantri,
    handleSaveSantri,
    handleDeleteSantriConfirm,
    handleHalaqahSuccess,
  } = useHalaqahManagement();

  const labelSantri = useTerminology("SANTRI");
  const labelHalaqah = useTerminology("HALAQAH");

  // Memoize preselected halaqah object so SantriModal does not reset on parent re-renders
  const preselectedSantri = useMemo(
    () => (selectedHalaqah?.id_halaqah ? { id_halaqah: selectedHalaqah.id_halaqah } : null),
    [selectedHalaqah?.id_halaqah]
  );

  // Keep drawer santri fresh when halaqah-management refetches
  const liveDrawerSantri = useMemo(() => {
    if (!selectedSantri) return null;
    for (const list of Object.values(santriMap)) {
      const found = list.find((s) => s.id_santri === selectedSantri.id_santri);
      if (found) return found;
    }
    return selectedSantri;
  }, [selectedSantri, santriMap]);

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
            Kelola <Term code="HALAQAH" />
          </h3>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Atur pembagian kelompok {labelHalaqah.toLowerCase()}, tim pengampu, jadwal sesi, dan anggota {labelSantri.toLowerCase()}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PermissionGate permission="halaqah.create">
            <BuatHalaqah onSuccess={fetchData} />
          </PermissionGate>
        </div>
      </div>

      <DaftarHalaqah
        halaqahs={halaqahs}
        santriMap={santriMap}
        isLoading={isLoadingHalaqah}
        selectedHalaqah={selectedHalaqah}
        onSelectHalaqah={setSelectedHalaqah}
        onAddSantri={(h) => {
          setSelectedHalaqah(h);
          setSelectedSantri(null);
          setIsSantriModalOpen(true);
        }}
        onEdit={(h) => {
          setSelectedHalaqah(h);
          setIsEditHalaqahOpen(true);
        }}
        onDelete={(h) => {
          setSelectedHalaqah(h);
          setIsDeleteHalaqahOpen(true);
        }}
        onMoveSantri={(s) => {
          setSelectedSantri(s);
          setIsMoveSantriOpen(true);
        }}
        onEditSantri={handleOpenEditSantri}
        onDeleteSantri={(s) => {
          setSelectedSantri(s);
          setIsDeleteSantriOpen(true);
        }}
        onRefresh={invalidateAll}
      />

      <EditHalaqah
        isOpen={isEditHalaqahOpen}
        onClose={() => setIsEditHalaqahOpen(false)}
        halaqah={selectedHalaqah}
        onSuccess={handleHalaqahSuccess}
      />

      <DeleteHalaqah
        isOpen={isDeleteHalaqahOpen}
        onClose={() => setIsDeleteHalaqahOpen(false)}
        halaqah={selectedHalaqah}
        onSuccess={handleHalaqahSuccess}
      />

      {/* Create Santri Modal */}
      <SantriModal
        isOpen={isSantriModalOpen}
        onClose={() => setIsSantriModalOpen(false)}
        selectedSantri={preselectedSantri}
        onSave={handleSaveSantri}
        isAdmin={true}
        halaqahList={halaqahs}
        isSubmitting={isSubmitting}
      />

      {/* Unified Santri Detail Drawer */}
      <SantriDetailDrawer
        isOpen={isDetailDrawerOpen}
        onClose={() => setIsDetailDrawerOpen(false)}
        santri={liveDrawerSantri}
        halaqahList={halaqahs}
        onPindahHalaqahClick={(s) => {
          setSelectedSantri(s);
          setIsMoveSantriOpen(true);
        }}
        onUpdated={() => {
          invalidateAll();
        }}
      />

      {/* Official Pindah Halaqah Dialog (records mutasi history & reason) */}
      <PindahHalaqahDialog
        isOpen={isMoveSantriOpen}
        onClose={() => {
          setIsMoveSantriOpen(false);
        }}
        santri={selectedSantri}
        halaqahList={halaqahs}
        onSuccess={() => {
          invalidateAll();
        }}
      />

      <AlertDialog
        open={isDeleteSantriOpen}
        onOpenChange={(open) => !open && setIsDeleteSantriOpen(false)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus <Term code="SANTRI" />?</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus {labelSantri.toLowerCase()}{" "}
              <strong className="text-foreground">{selectedSantri?.nama_santri}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteSantriConfirm}
              disabled={isSubmitting}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              {isSubmitting ? "Menghapus..." : `Hapus ${labelSantri}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
