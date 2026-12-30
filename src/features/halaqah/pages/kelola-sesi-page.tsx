import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Plus, AlertTriangle } from "lucide-react";
import { Term } from "@/components/ui/Term";
import { PermissionGate } from "@/components/ui/PermissionGate";
import { useSesi, SesiTable, SesiModal } from "../modules";
import { halaqahManagementService } from "@/features/halaqah/api/halaqahManagementService";
import type { SesiHalaqah, CreateSesiHalaqahRequest, UpdateSesiHalaqahRequest } from "@/types/domain/sesi-halaqah";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";

export function KelolaSesiPage() {
  const { sesiList, isLoading: loadingSesi, createSesi, updateSesi, deleteSesi } = useSesi();

  // Lightweight halaqah query (avoids pulling full useHalaqahManagement state & mutations)
  const { data: halaqahs = [] } = useQuery({
    queryKey: ["halaqah", "all-list"],
    queryFn: async () => {
      try {
        return await halaqahManagementService.getAllHalaqah();
      } catch {
        return [];
      }
    },
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSesi, setSelectedSesi] = useState<SesiHalaqah | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [sesiToDelete, setSesiToDelete] = useState<SesiHalaqah | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleOpenAdd = () => {
    setSelectedSesi(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (sesi: SesiHalaqah) => {
    setSelectedSesi(sesi);
    setIsModalOpen(true);
  };

  const handleSave = async (payload: CreateSesiHalaqahRequest | UpdateSesiHalaqahRequest) => {
    setIsSaving(true);
    let success = false;
    try {
      if (selectedSesi) {
        success = await updateSesi(selectedSesi.id_sesi, payload as UpdateSesiHalaqahRequest);
      } else {
        success = await createSesi(payload as CreateSesiHalaqahRequest);
      }
    } finally {
      setIsSaving(false);
    }
    return success;
  };

  const handleOpenDelete = (sesi: SesiHalaqah) => {
    setSesiToDelete(sesi);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!sesiToDelete) return;
    setIsDeleting(true);
    try {
      const success = await deleteSesi(sesiToDelete.id_sesi);
      if (success) {
        setIsDeleteModalOpen(false);
        setSesiToDelete(null);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
            Kelola Sesi <Term code="HALAQAH" />
          </h3>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Atur jadwal sesi waktu pertemuan dan hari aktif untuk santri serta asatidz.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PermissionGate permission="halaqah.create">
            <Button onClick={handleOpenAdd}>
              <Plus className="mr-2 h-4 w-4" /> Tambah Sesi
            </Button>
          </PermissionGate>
        </div>
      </div>

      <SesiTable
        sesiList={sesiList}
        isLoading={loadingSesi}
        onEdit={handleOpenEdit}
        onDelete={handleOpenDelete}
      />

      <SesiModal
        key={isModalOpen ? (selectedSesi ? `edit-${selectedSesi.id_sesi}` : "add") : "closed"}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        sesi={selectedSesi}
        halaqahList={halaqahs}
        onSave={handleSave}
        isSubmitting={isSaving}
      />

      <Dialog open={isDeleteModalOpen} onOpenChange={(open) => !open && setIsDeleteModalOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Hapus Sesi <Term code="HALAQAH" />
            </DialogTitle>
            <DialogDescription className="pt-2">
              Apakah Anda yakin ingin menghapus sesi{" "}
              <strong className="text-foreground">{sesiToDelete?.nama_sesi}</strong>?
              Sesi yang masih memiliki data absensi atau setoran aktif tidak dapat dihapus.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2">
            <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)} disabled={isDeleting}>
              Batal
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete} disabled={isDeleting}>
              {isDeleting ? "Menghapus..." : "Hapus Sesi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
