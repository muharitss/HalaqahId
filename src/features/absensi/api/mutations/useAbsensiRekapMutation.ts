import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { absensiService } from "../services/absensiService";
import { getErrorMessage } from "@/utils/error";
import { absensiKeys } from "../queries/queryKeys";
import { type AbsensiStatusType, createAbsensiSantriSchema } from "../../validation/absensi.schema";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { enqueueAbsensiOffline, isOfflineOrNetworkError } from "./useAbsensiMutation";

export interface RekapCellPayload {
  id_santri: number;
  id_sesi: number;
  status: AbsensiStatusType;
  tanggal: string; // "yyyy-MM-dd"
}

export const useAbsensiRekapMutation = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const mutation = useMutation({
    mutationFn: async (payload: RekapCellPayload): Promise<{ offlineQueued: boolean }> => {
      const validated = createAbsensiSantriSchema.parse({
        id_santri: payload.id_santri,
        id_sesi: payload.id_sesi,
        status: payload.status,
        tanggal: payload.tanggal,
      });
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        await enqueueAbsensiOffline([validated]);
        return { offlineQueued: true };
      }
      try {
        await absensiService.catatAbsensi(validated);
        return { offlineQueued: false };
      } catch (err) {
        if (isOfflineOrNetworkError(err)) {
          try {
            await enqueueAbsensiOffline([validated]);
            return { offlineQueued: true };
          } catch {
            // Fall through and surface original error
          }
        }
        throw err;
      }
    },
    onSuccess: (result) => {
      if (result.offlineQueued) {
        toast.info("Mode offline: perubahan absensi tersimpan lokal & siap disinkronkan.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: absensiKeys.all(user?.id_user) });
      toast.success("Absensi berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Gagal memperbarui absensi"));
    },
  });

  return {
    updateCell: mutation.mutateAsync,
    isUpdating: mutation.isPending,
    pendingVariables: mutation.variables,
  };
};
