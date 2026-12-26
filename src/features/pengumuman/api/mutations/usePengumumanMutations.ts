import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";
import { pengumumanService } from "../services/pengumumanService";
import { pengumumanKeys } from "../queries/usePengumumanQueries";
import type { CreatePengumumanPayload, UpdatePengumumanPayload } from "../../types";

export function usePengumumanMutations() {
  const queryClient = useQueryClient();

  const invalidatePengumuman = () => {
    queryClient.invalidateQueries({ queryKey: pengumumanKeys.all });
  };

  const createPengumumanMutation = useMutation({
    mutationFn: (payload: CreatePengumumanPayload) =>
      pengumumanService.createPengumuman(payload),
    onSuccess: () => {
      invalidatePengumuman();
      toast.success("Pengumuman berhasil dibuat");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal membuat pengumuman"));
    },
  });

  const updatePengumumanMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: UpdatePengumumanPayload;
    }) => pengumumanService.updatePengumuman(id, payload),
    onSuccess: (_, variables) => {
      invalidatePengumuman();
      queryClient.invalidateQueries({
        queryKey: pengumumanKeys.detail(variables.id),
      });
      toast.success("Pengumuman berhasil diperbarui");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal memperbarui pengumuman"));
    },
  });

  const deletePengumumanMutation = useMutation({
    mutationFn: (id: number) => pengumumanService.deletePengumuman(id),
    onSuccess: () => {
      invalidatePengumuman();
      toast.success("Pengumuman berhasil dihapus");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menghapus pengumuman"));
    },
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id: number) => pengumumanService.markAsRead(id),
    onSuccess: (_, id) => {
      invalidatePengumuman();
      queryClient.invalidateQueries({ queryKey: pengumumanKeys.detail(id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menandai pengumuman sudah dibaca"));
    },
  });

  const togglePinMutation = useMutation({
    mutationFn: ({ id, is_pinned }: { id: number; is_pinned: boolean }) =>
      pengumumanService.updatePengumuman(id, { is_pinned }),
    onSuccess: (_, variables) => {
      invalidatePengumuman();
      toast.success(
        variables.is_pinned
          ? "Pengumuman disematkan di atas"
          : "Sematkan pengumuman dibatalkan"
      );
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal mengubah status sematan pengumuman"));
    },
  });

  return {
    createPengumumanMutation,
    updatePengumumanMutation,
    deletePengumumanMutation,
    markAsReadMutation,
    togglePinMutation,
  };
}
