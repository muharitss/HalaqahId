import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { sesiService } from "@/features/halaqah/api/sesiService";
import type { 
  CreateSesiHalaqahRequest, 
  UpdateSesiHalaqahRequest 
} from "@/types/domain/sesi-halaqah";

export function useSesi() {
  const queryClient = useQueryClient();

  const invalidateRelated = () => {
    queryClient.invalidateQueries({ queryKey: ["sesi-halaqah"] });
    queryClient.invalidateQueries({ queryKey: ["sesi"] });
    queryClient.invalidateQueries({ queryKey: ["santri-sesi"] });
    queryClient.invalidateQueries({ queryKey: ["muhafiz-init"] });
    queryClient.invalidateQueries({ queryKey: ["halaqah-management"] });
  };

  const { data: sesiList = [], isLoading: isLoadingSesi, refetch: fetchSesi } = useQuery({
    queryKey: ["sesi-halaqah"],
    queryFn: async () => {
      try {
        const response = await sesiService.getSesiHalaqah();
        return response.data || [];
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Gagal mengambil sesi halaqah";
        toast.error(errorMessage);
        throw error;
      }
    }
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateSesiHalaqahRequest) => sesiService.createSesi(payload),
    onSuccess: () => {
      toast.success("Sesi halaqah berhasil ditambahkan");
      invalidateRelated();
    },
    onError: (error) => {
      toast.error(error.message || "Gagal membuat sesi halaqah");
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number, payload: UpdateSesiHalaqahRequest }) => sesiService.updateSesi(id, payload),
    onSuccess: () => {
      toast.success("Sesi halaqah berhasil diperbarui");
      invalidateRelated();
    },
    onError: (error) => {
      toast.error(error.message || "Gagal memperbarui sesi halaqah");
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sesiService.deleteSesi(id),
    onSuccess: () => {
      toast.success("Sesi halaqah berhasil dihapus");
      invalidateRelated();
    },
    onError: (error) => {
      toast.error(error.message || "Gagal menghapus sesi halaqah");
    }
  });

  const createSesi = async (payload: CreateSesiHalaqahRequest) => {
    try { await createMutation.mutateAsync(payload); return true; } catch { return false; }
  };

  const updateSesi = async (id: number, payload: UpdateSesiHalaqahRequest) => {
    try { await updateMutation.mutateAsync({ id, payload }); return true; } catch { return false; }
  };

  const deleteSesi = async (id: number) => {
    try { await deleteMutation.mutateAsync(id); return true; } catch { return false; }
  };

  return {
    sesiList,
    isLoading: isLoadingSesi,
    fetchSesi,
    createSesi,
    updateSesi,
    deleteSesi,
  };
}
