import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSantriList, useCreateSantri, useUpdateSantri, useDeleteSantri, usePindahHalaqah } from "../../../api";
import { type Santri, type CreateSantriData, type UpdateSantriData, type PindahHalaqahRequest } from "@/features/santri/types";
import { getErrorMessage } from "@/utils/error";
import { useParams } from "react-router-dom";
import { useAuth } from "@/features/auth/components/auth-provider";

export const useSantri = () => {
  const { halaqahId } = useParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data, isLoading: isLoadingSantri, error, refetch: loadSantri } = useSantriList(
    halaqahId,
    user?.id_user
  );

  const santriList = (data || []) as Santri[];

  const invalidateSantri = () => {
    queryClient.invalidateQueries({ queryKey: ["santri"] });
    queryClient.invalidateQueries({ queryKey: ["halaqah"] });
    queryClient.invalidateQueries({ queryKey: ["halaqah-management"] });
  };

  const createMutation = useCreateSantri(invalidateSantri);
  const updateMutation = useUpdateSantri(invalidateSantri);
  const deleteMutation = useDeleteSantri(invalidateSantri);
  const pindahMutation = usePindahHalaqah(invalidateSantri);

  const createSantri = async (data: CreateSantriData) => {
    try {
      return await createMutation.mutateAsync(data);
    } catch (err: unknown) {
      throw new Error(getErrorMessage(err, "Gagal menambah santri"));
    }
  };

  const updateSantri = async (id: number, data: UpdateSantriData) => {
    try {
      return await updateMutation.mutateAsync({ id, data });
    } catch (err: unknown) {
      throw new Error(getErrorMessage(err, "Gagal memperbarui data santri"));
    }
  };

  const deleteSantri = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
    } catch (err: unknown) {
      throw new Error(getErrorMessage(err, "Gagal menghapus santri"));
    }
  };

  const pindahHalaqah = async (id: number, data: PindahHalaqahRequest) => {
    try {
      return await pindahMutation.mutateAsync({ id, data });
    } catch (err: unknown) {
      throw new Error(getErrorMessage(err, "Gagal memindahkan santri"));
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending || pindahMutation.isPending;
  const isDeleting = deleteMutation.isPending;

  return {
    santriList,
    isLoading: isLoadingSantri,
    isSubmitting,
    isDeleting,
    error: error ? error.message : null,
    
    loadSantri,
    createSantri,
    updateSantri,
    deleteSantri,
    pindahHalaqah,
    resetError: () => {},
    
    getSantriById: useCallback((id: number) => 
      santriList.find(s => s.id_santri === id), 
      [santriList]
    ),
  };
};
