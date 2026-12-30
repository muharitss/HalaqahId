import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { halaqahManagementService } from "@/features/halaqah/api/halaqahManagementService";
import { type Halaqah, type Santri } from "@/features/halaqah/types";
import type { SantriFormPayload } from "@/features/santri/modules/data-management/components/SantriModal";
import { toast } from "sonner";

export function useHalaqahManagement() {
  const queryClient = useQueryClient();

  const [selectedHalaqah, setSelectedHalaqah] = useState<Halaqah | null>(null);
  const [selectedSantri, setSelectedSantri] = useState<Santri | null>(null);

  const [isEditHalaqahOpen, setIsEditHalaqahOpen] = useState(false);
  const [isDeleteHalaqahOpen, setIsDeleteHalaqahOpen] = useState(false);
  const [isSantriModalOpen, setIsSantriModalOpen] = useState(false);
  const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);
  const [isDeleteSantriOpen, setIsDeleteSantriOpen] = useState(false);
  const [isMoveSantriOpen, setIsMoveSantriOpen] = useState(false);
  const [isMuhafizModalOpen, setIsMuhafizModalOpen] = useState(false);

  const {
    data = { halaqahs: [] as Halaqah[], santriMap: {} as Record<number, Santri[]> },
    isLoading: isLoadingHalaqah,
    refetch: fetchData,
  } = useQuery({
    queryKey: ["halaqah-management"],
    queryFn: async () => {
      try {
        const list = await halaqahManagementService.getAllHalaqah();
        const map: Record<number, Santri[]> = {};
        list.forEach((h) => {
          map[h.id_halaqah] = (h.santri || []).map((s) => ({
            ...s,
            id_halaqah: h.id_halaqah,
          })) as unknown as Santri[];
        });
        return { halaqahs: list as Halaqah[], santriMap: map };
      } catch (error) {
        console.error("Gagal mengambil data halaqah:", error);
        toast.error("Gagal mengambil data halaqah");
        throw error;
      }
    },
  });

  const { halaqahs, santriMap } = data;

  const invalidateAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["halaqah-management"] });
    queryClient.invalidateQueries({ queryKey: ["santri"] });
  }, [queryClient]);

  const handleHalaqahSuccess = useCallback(() => {
    invalidateAll();
    setIsEditHalaqahOpen(false);
    setIsDeleteHalaqahOpen(false);
    setIsMuhafizModalOpen(false);
  }, [invalidateAll]);

  const handleOpenManageMuhafiz = useCallback((halaqah: Halaqah) => {
    setSelectedHalaqah(halaqah);
    setIsMuhafizModalOpen(true);
  }, []);

  const handleOpenAddSantri = useCallback((halaqah: Halaqah) => {
    setSelectedHalaqah(halaqah);
    setSelectedSantri(null);
    setIsSantriModalOpen(true);
  }, []);

  const handleOpenEditSantri = useCallback((santri: Santri) => {
    setSelectedSantri(santri);
    setIsDetailDrawerOpen(true);
  }, []);

  const saveSantriMutation = useMutation({
    mutationFn: async (formData: SantriFormPayload) => {
      const payload = {
        nama_santri: String(formData.nama_santri),
        nomor_induk_santri:
          formData.nomor_induk_santri !== undefined
            ? formData.nomor_induk_santri
            : (selectedSantri?.nomor_induk_santri ?? null),
        status: formData.status !== undefined ? formData.status : (selectedSantri?.status ?? "AKTIF"),
        nomor_telepon: formData.nomor_telepon ? String(formData.nomor_telepon) : "",
        jenis_kelamin: formData.jenis_kelamin ?? null,
        tempat_lahir: formData.tempat_lahir ?? null,
        tanggal_lahir: formData.tanggal_lahir ?? null,
        negara_asal: formData.negara_asal ?? null,
        alamat: formData.alamat ?? null,
        catatan_khusus: formData.catatan_khusus ?? null,
        id_target: formData.id_target,
        id_level: formData.id_level ?? null,
        id_halaqah: formData.id_halaqah || selectedHalaqah?.id_halaqah || 0,
      };

      if (selectedSantri?.id_santri) {
        await halaqahManagementService.updateSantri(selectedSantri.id_santri, payload);
        return "update";
      }
      await halaqahManagementService.createSantri(payload);
      return "create";
    },
    onSuccess: (type) => {
      toast.success(type === "update" ? "Santri berhasil diperbarui" : "Santri berhasil ditambahkan");
      setIsSantriModalOpen(false);
      invalidateAll();
    },
    onError: (error) => {
      console.error("Error saving santri:", error);
      toast.error("Gagal menyimpan data santri");
    },
  });

  const deleteSantriMutation = useMutation({
    mutationFn: (id: number) => halaqahManagementService.deleteSantri(id),
    onSuccess: () => {
      toast.success("Santri berhasil dihapus");
      setIsDeleteSantriOpen(false);
      invalidateAll();
    },
    onError: (error) => {
      console.error("Error deleting santri:", error);
      toast.error("Gagal menghapus santri");
    },
  });

  const handleSaveSantri = useCallback(
    async (payload: SantriFormPayload) => {
      await saveSantriMutation.mutateAsync(payload);
    },
    [saveSantriMutation]
  );

  const handleDeleteSantriConfirm = useCallback(async () => {
    if (!selectedSantri?.id_santri) return;
    await deleteSantriMutation.mutateAsync(selectedSantri.id_santri);
  }, [selectedSantri, deleteSantriMutation]);

  const isSubmitting = saveSantriMutation.isPending || deleteSantriMutation.isPending;

  return {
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
    isMuhafizModalOpen,
    isSubmitting,

    setSelectedHalaqah,
    setSelectedSantri,
    setIsEditHalaqahOpen,
    setIsDeleteHalaqahOpen,
    setIsSantriModalOpen,
    setIsDetailDrawerOpen,
    setIsDeleteSantriOpen,
    setIsMoveSantriOpen,
    setIsMuhafizModalOpen,

    fetchData,
    invalidateAll,
    handleOpenAddSantri,
    handleOpenEditSantri,
    handleOpenManageMuhafiz,
    handleSaveSantri,
    handleDeleteSantriConfirm,
    handleHalaqahSuccess,
  };
}
