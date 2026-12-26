import { useState } from "react";
import { useHalaqahManagement, BuatHalaqah, DaftarHalaqah, EditHalaqah, DeleteHalaqah } from "../modules";
import { HalaqahMuhafizManager } from "../components";
import { SantriModal } from "@/features/santri";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, ArrowRightLeft, Shield } from "lucide-react";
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
    isDeleteSantriOpen,
    isMoveSantriOpen,
    isMuhafizModalOpen,
    isSubmitting,
    setSelectedHalaqah,
    setSelectedSantri,
    setIsEditHalaqahOpen,
    setIsDeleteHalaqahOpen,
    setIsSantriModalOpen,
    setIsDeleteSantriOpen,
    setIsMoveSantriOpen,
    setIsMuhafizModalOpen,
    fetchData,
    handleOpenEditSantri,
    handleOpenManageMuhafiz,
    handleSaveSantri,
    handleDeleteSantriConfirm,
    handleMoveSantriConfirm,
    handleHalaqahSuccess,
  } = useHalaqahManagement();

  const labelSantri = useTerminology("SANTRI");
  const labelHalaqah = useTerminology("HALAQAH");

  const [targetHalaqahId, setTargetHalaqahId] = useState<string>("");

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
            Kelola <Term code="HALAQAH" />
          </h3>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Atur pembagian kelompok {labelHalaqah.toLowerCase()}, penugasan pengampu, dan anggota {labelSantri.toLowerCase()}.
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
        onEdit={(h) => { setSelectedHalaqah(h); setIsEditHalaqahOpen(true); }}
        onDelete={(h) => { setSelectedHalaqah(h); setIsDeleteHalaqahOpen(true); }}
        onMoveSantri={(s) => { setSelectedSantri(s); setTargetHalaqahId(""); setIsMoveSantriOpen(true); }}
        onEditSantri={handleOpenEditSantri}
        onDeleteSantri={(s) => { setSelectedSantri(s); setIsDeleteSantriOpen(true); }}
        onManageMuhafiz={handleOpenManageMuhafiz}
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

      <SantriModal
        isOpen={isSantriModalOpen}
        onClose={() => setIsSantriModalOpen(false)}
        selectedSantri={selectedSantri || { id_halaqah: selectedHalaqah?.id_halaqah }}
        onSave={handleSaveSantri}
        isAdmin={true}
        halaqahList={halaqahs}
        isSubmitting={isSubmitting}
      />

      <Dialog open={isDeleteSantriOpen} onOpenChange={(open) => !open && setIsDeleteSantriOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Hapus <Term code="SANTRI" />
            </DialogTitle>
            <DialogDescription className="pt-2">
              Apakah Anda yakin ingin menghapus {labelSantri.toLowerCase()} <strong>{selectedSantri?.nama_santri}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsDeleteSantriOpen(false)} disabled={isSubmitting}>Batal</Button>
            <Button variant="destructive" onClick={handleDeleteSantriConfirm} disabled={isSubmitting}>
              {isSubmitting ? "Menghapus..." : `Hapus ${labelSantri}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isMoveSantriOpen} onOpenChange={(open) => !open && setIsMoveSantriOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-primary" />
              Pindah <Term code="HALAQAH" /> <Term code="SANTRI" />
            </DialogTitle>
            <DialogDescription className="pt-2">
              Pilih {labelHalaqah.toLowerCase()} baru untuk <strong>{selectedSantri?.nama_santri}</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Select value={targetHalaqahId} onValueChange={setTargetHalaqahId}>
              <SelectTrigger>
                <SelectValue placeholder={`Pilih ${labelHalaqah.toLowerCase()} tujuan...`} />
              </SelectTrigger>
              <SelectContent>
                {halaqahs.map((h) => (
                  <SelectItem key={h.id_halaqah} value={h.id_halaqah.toString()} disabled={h.id_halaqah === selectedSantri?.id_halaqah}>
                    {h.name_halaqah}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsMoveSantriOpen(false)} disabled={isSubmitting}>Batal</Button>
            <Button onClick={() => handleMoveSantriConfirm(selectedSantri!.id_santri, parseInt(targetHalaqahId, 10))} disabled={!targetHalaqahId || isSubmitting}>
              {isSubmitting ? "Menyimpan..." : "Pindah"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isMuhafizModalOpen}
        onOpenChange={(open) => {
          setIsMuhafizModalOpen(open);
          if (!open) fetchData();
        }}
      >
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              Kelola <Term code="MUHAFIZ" />: {selectedHalaqah?.name_halaqah}
            </DialogTitle>
            <DialogDescription>
              Atur tim muhafiz penanggung jawab (Utama, Pendamping, atau Pengganti).
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            {selectedHalaqah && (
              <HalaqahMuhafizManager
                idHalaqah={selectedHalaqah.id_halaqah}
                initialMuhafiz={selectedHalaqah.muhafiz_list}
                fallbackMuhafiz={selectedHalaqah.muhafiz}
              />
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsMuhafizModalOpen(false);
                fetchData();
              }}
            >
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
