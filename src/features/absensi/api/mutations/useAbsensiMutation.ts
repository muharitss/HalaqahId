import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { absensiService } from "../services/absensiService";
import { type CreateAbsensiSantriRequest as AbsensiPayload } from "@/types/domain/absensi";
import { getErrorMessage } from "@/utils/error";
import { absensiKeys } from "../queries/queryKeys";
import { useAuth } from "@/features/auth";
import { enqueueOfflineMutation } from "@/lib/offline/mutationQueue";
import { notifyOfflineQueueChanged } from "@/lib/offline/syncEngine";

function isOfflineOrNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return msg.includes("network") || msg.includes("failed to fetch") || msg.includes("timeout");
}

export const useAbsensiMutation = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const mutation = useMutation({
    mutationFn: async (payloads: AbsensiPayload[]) => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        throw new Error("OFFLINE_MODE");
      }
      await Promise.all(payloads.map((p) => absensiService.catatAbsensi(p)));
    },
    onSuccess: (_, variables) => {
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
    onError: async (err, variables) => {
      if (isOfflineOrNetworkError(err)) {
        try {
          for (const item of variables) {
            await enqueueOfflineMutation({
              client_mutation_id: crypto.randomUUID(),
              type: "ABSENSI_UPSERT",
              client_recorded_at: new Date().toISOString(),
              payload: item as unknown as Record<string, unknown>,
            });
          }
          notifyOfflineQueueChanged();
          toast.info("Mode offline: absensi tersimpan lokal & siap disinkronkan saat terhubung kembali.");
          return;
        } catch {
          // Fall through
        }
      }
      toast.error(getErrorMessage(err, "Gagal menyimpan absensi"));
    },
  });

  return {
    submitAbsensiBulk: mutation.mutateAsync,
    isSubmitting: mutation.isPending,
  };
};
