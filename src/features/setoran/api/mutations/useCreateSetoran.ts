import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setoranService } from "../services/setoranService";
import { type SetoranPayload } from "../../types";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";
import { enqueueOfflineMutation } from "@/lib/offline/mutationQueue";
import { notifyOfflineQueueChanged } from "@/lib/offline/syncEngine";

function isOfflineOrNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return msg.includes("network") || msg.includes("failed to fetch") || msg.includes("timeout");
}

export function useCreateSetoran() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (values: SetoranPayload) => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        throw new Error("OFFLINE_MODE");
      }
      return setoranService.createSetoran(values);
    },
    onSuccess: (data) => {
      toast.success(data.message || "Setoran berhasil dicatat");
      queryClient.invalidateQueries({ queryKey: ["setoran-history"] });
      queryClient.invalidateQueries({ queryKey: ["setoran-history-local"] });
      queryClient.invalidateQueries({ queryKey: ["all-setoran"] });
      queryClient.invalidateQueries({ queryKey: ["laporan-data"] });
      queryClient.invalidateQueries({ queryKey: ["setoran-leaderboard"] });
      queryClient.invalidateQueries({ queryKey: ["setoran-workspace-context"] });
      queryClient.invalidateQueries({ queryKey: ["progres"] });
    },
  });

  const createSetoran = async (
    values: SetoranPayload
  ): Promise<{ success: boolean; offlineQueued?: boolean }> => {
    try {
      await mutation.mutateAsync(values);
      return { success: true, offlineQueued: false };
    } catch (error) {
      if (isOfflineOrNetworkError(error)) {
        try {
          await enqueueOfflineMutation({
            client_mutation_id: crypto.randomUUID(),
            type: "SETORAN_UPSERT",
            client_recorded_at: new Date().toISOString(),
            payload: values as unknown as Record<string, unknown>,
          });
          notifyOfflineQueueChanged();
          toast.info("Koneksi offline: setoran disimpan di antrean lokal & akan disinkronkan otomatis.");
          return { success: true, offlineQueued: true };
        } catch {
          // Fall through to error toast
        }
      }
      toast.error(getErrorMessage(error, "Gagal mencatat setoran"));
      return { success: false };
    }
  };

  return {
    createSetoran,
    isPending: mutation.isPending,
  };
}
