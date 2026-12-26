import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { absensiService } from "../services/absensiService";
import { type CreateAbsensiSantriRequest as AbsensiPayload } from "@/types/domain/absensi";
import { getErrorMessage } from "@/utils/error";
import { absensiKeys } from "../queries/queryKeys";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { enqueueOfflineMutation } from "@/lib/offline/mutationQueue";
import { notifyOfflineQueueChanged } from "@/lib/offline/syncEngine";

function isOfflineOrNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return msg.includes("network") || msg.includes("failed to fetch") || msg.includes("timeout");
}

async function enqueueAbsensiOffline(payloads: AbsensiPayload[]): Promise<void> {
  for (const item of payloads) {
    await enqueueOfflineMutation({
      client_mutation_id: crypto.randomUUID(),
      type: "ABSENSI_UPSERT",
      client_recorded_at: new Date().toISOString(),
      payload: item as unknown as Record<string, unknown>,
    });
  }
  notifyOfflineQueueChanged();
}

export const useAbsensiMutation = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const mutation = useMutation({
    mutationFn: async (payloads: AbsensiPayload[]): Promise<{ offlineQueued: boolean }> => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        await enqueueAbsensiOffline(payloads);
        return { offlineQueued: true };
      }
      try {
        await absensiService.catatAbsensi(payloads);
        return { offlineQueued: false };
      } catch (err) {
        if (isOfflineOrNetworkError(err)) {
          try {
            await enqueueAbsensiOffline(payloads);
            return { offlineQueued: true };
          } catch {
            // Fall through and surface original error
          }
        }
        throw err;
      }
    },
    onSuccess: (result, variables) => {
      if (result.offlineQueued) {
        toast.info("Mode offline: absensi tersimpan lokal & siap disinkronkan saat terhubung kembali.");
        return;
      }
      toast.success("Berhasil menyimpan absensi");
      if (variables.length > 0) {
        const firstPayload = variables[0];
        queryClient.invalidateQueries({
          queryKey: absensiKeys.sesi(user?.id_user, firstPayload.id_sesi, firstPayload.tanggal),
        });
        queryClient.invalidateQueries({
          queryKey: absensiKeys.all(user?.id_user),
        });
      }
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Gagal menyimpan absensi"));
    },
  });

  return {
    submitAbsensiBulk: mutation.mutateAsync,
    isSubmitting: mutation.isPending,
  };
};
