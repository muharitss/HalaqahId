import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { HalaqahManagement } from "@/components/custom/typed-text";
import { useHalaqahManagement, BuatHalaqah, DaftarHalaqah, EditHalaqah, DeleteHalaqah } from "../modules";
import { halaqahManagementService } from "../api/halaqahManagementService";
import { SantriModal } from "@/features/santri/modules/data-management/components/SantriModal";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, ArrowRightLeft } from "lucide-react";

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
    isSubmitting,
    setSelectedHalaqah,
    setSelectedSantri,
    setIsEditHalaqahOpen,
    setIsDeleteHalaqahOpen,
    setIsSantriModalOpen,
    setIsDeleteSantriOpen,
    setIsMoveSantriOpen,
    fetchData,
    handleOpenEditSantri,
    handleSaveSantri,
    handleDeleteSantriConfirm,
    handleMoveSantriConfirm,
    handleHalaqahSuccess,
  } = useHalaqahManagement();

  const [targetHalaqahId, setTargetHalaqahId] = useState<string>("");
  const [moveAlasan, setMoveAlasan] = useState<string>("");

  const { data: moveHistory = [] } = useQuery({
    queryKey: ["santri-riwayat-halaqah", selectedSantri?.id_santri],
    queryFn: () => halaqahManagementService.getRiwayatHalaqahSantri(selectedSantri!.id_santri),
    enabled: Boolean(isMoveSantriOpen && selectedSantri?.id_santri),
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b pb-8">
        <div className="space-y-1">
          <HalaqahManagement />
        </div>
        <BuatHalaqah onSuccess={fetchData} />
      </div>

      <DaftarHalaqah 
        halaqahs={halaqahs}
        santriMap={santriMap}
        isLoading={isLoadingHalaqah}
        onAddSantri={(h) => {
          setSelectedHalaqah(h);
          setSelectedSantri(null);
          setIsSantriModalOpen(true);
        }}
        onEdit={(h) => { setSelectedHalaqah(h); setIsEditHalaqahOpen(true); }}
        onDelete={(h) => { setSelectedHalaqah(h); setIsDeleteHalaqahOpen(true); }}
        onMoveSantri={(s) => { setSelectedSantri(s); setTargetHalaqahId(""); setMoveAlasan(""); setIsMoveSantriOpen(true); }}
        onEditSantri={handleOpenEditSantri}
        onDeleteSantri={(s) => { setSelectedSantri(s); setIsDeleteSantriOpen(true); }}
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
              Hapus Santri
            </DialogTitle>
            <DialogDescription className="pt-2">
              Apakah Anda yakin ingin menghapus santri <strong>{selectedSantri?.nama_santri}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsDeleteSantriOpen(false)} disabled={isSubmitting}>Batal</Button>
            <Button variant="destructive" onClick={handleDeleteSantriConfirm} disabled={isSubmitting}>
              {isSubmitting ? "Menghapus..." : "Hapus Santri"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isMoveSantriOpen} onOpenChange={(open) => !open && setIsMoveSantriOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-primary" />
              Pindah Halaqah Santri
            </DialogTitle>
            <DialogDescription className="pt-2">
              Pilih halaqah baru untuk <strong>{selectedSantri?.nama_santri}</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Halaqah Tujuan</Label>
              <Select value={targetHalaqahId} onValueChange={setTargetHalaqahId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih halaqah tujuan..." />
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
            <div className="space-y-1.5">
              <Label className="text-xs">Alasan Perpindahan (opsional)</Label>
              <Input
                value={moveAlasan}
                onChange={(e) => setMoveAlasan(e.target.value)}
                placeholder="Contoh: Penyesuaian kemampuan hafalan"
                className="text-xs"
              />
            </div>
            {moveHistory.length > 0 && (
              <div className="space-y-1.5 border-t pt-3">
                <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Riwayat Perpindahan Sebelumnya
                </Label>
                <div className="space-y-1.5 max-h-28 overflow-y-auto">
                  {moveHistory.map((item: any) => (
                    <div key={item.id_riwayat} className="rounded border p-2 text-[11px] bg-muted/20">
                      <div className="font-medium">
                        {item.halaqah_lama?.name_halaqah || item.halaqah_lama?.nama_halaqah || `#${item.id_halaqah_lama}`} →{" "}
                        {item.halaqah_baru?.name_halaqah || item.halaqah_baru?.nama_halaqah || `#${item.id_halaqah_baru}`}
                      </div>
                      <div className="text-muted-foreground">
                        {item.tanggal_pindah ? format(new Date(item.tanggal_pindah), "dd/MM/yyyy") : "-"}
                        {item.alasan ? ` • ${item.alasan}` : ""}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsMoveSantriOpen(false)} disabled={isSubmitting}>Batal</Button>
            <Button onClick={() => handleMoveSantriConfirm(selectedSantri!.id_santri, parseInt(targetHalaqahId, 10), moveAlasan)} disabled={!targetHalaqahId || isSubmitting}>
              {isSubmitting ? "Menyimpan..." : "Pindah"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
