import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setoranService } from "../services/setoranService";
import { type SetoranPayload } from "../../types";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";
import { enqueueOfflineMutation } from "@/lib/offline/mutationQueue";
import { notifyOfflineQueueChanged } from "@/lib/offline/syncEngine";

export function isOfflineOrNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  const msg =
    error instanceof Error
      ? error.message.toLowerCase()
      : String(error).toLowerCase();
  return (
    msg.includes("network") ||
    msg.includes("failed to fetch") ||
    msg.includes("timeout") ||
    msg.includes("offline_mode") ||
    msg.includes("err_network")
  );
}

export function useUpdateSetoran() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      id,
      values,
    }: {
      id: number;
      values: Partial<SetoranPayload>;
    }) => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        throw new Error("OFFLINE_MODE");
      }
      return setoranService.updateSetoran(id, values);
    },
    onSuccess: (data) => {
      toast.success(data.message || "Setoran berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["setoran-history"] });
      queryClient.invalidateQueries({ queryKey: ["setoran-history-local"] });
      queryClient.invalidateQueries({ queryKey: ["all-setoran"] });
      queryClient.invalidateQueries({ queryKey: ["laporan-data"] });
      queryClient.invalidateQueries({ queryKey: ["setoran-leaderboard"] });
      queryClient.invalidateQueries({ queryKey: ["setoran-workspace-context"] });
      queryClient.invalidateQueries({ queryKey: ["progres"] });
    },
  });

  const updateSetoran = async (
    id: number,
    values: Partial<SetoranPayload>
  ): Promise<{ success: boolean; offlineQueued?: boolean }> => {
    try {
      await mutation.mutateAsync({ id, values });
      return { success: true, offlineQueued: false };
    } catch (error) {
      if (isOfflineOrNetworkError(error)) {
        try {
          await enqueueOfflineMutation({
            client_mutation_id: crypto.randomUUID(),
            type: "SETORAN_UPSERT",
            client_recorded_at: new Date().toISOString(),
            payload: {
              ...(values as unknown as Record<string, unknown>),
              id_setoran: id,
            },
          });
          notifyOfflineQueueChanged();
          toast.info(
            "Koneksi offline: pembaruan setoran disimpan di antrean lokal & akan disinkronkan otomatis."
          );
          return { success: true, offlineQueued: true };
        } catch {
          // Fall through to error toast
        }
      }
      toast.error(getErrorMessage(error, "Gagal memperbarui setoran"));
      return { success: false };
    }
  };

  return {
    updateSetoran,
    isPending: mutation.isPending,
  };
}