import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { absensiService } from "../services/absensiService";
import {
  type AbsensiSantri as AbsensiRecord,
  type CreateAbsensiSantriRequest as AbsensiPayload,
} from "@/types/domain/absensi";
import { getErrorMessage } from "@/utils/error";
import { absensiKeys } from "../queries/queryKeys";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { enqueueOfflineMutation } from "@/lib/offline/mutationQueue";
import { notifyOfflineQueueChanged } from "@/lib/offline/syncEngine";

export function isOfflineOrNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return msg.includes("network") || msg.includes("failed to fetch") || msg.includes("timeout");
}

export async function enqueueAbsensiOffline(payloads: AbsensiPayload[]): Promise<void> {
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
    mutationFn: async (payloads: AbsensiPayload[]): Promise<{ offlineQueued: boolean; queuedIds: number[] }> => {
      const queuedIds = payloads.map((p) => p.id_santri);
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        await enqueueAbsensiOffline(payloads);
        return { offlineQueued: true, queuedIds };
      }
      try {
        await absensiService.catatAbsensi(payloads);
        return { offlineQueued: false, queuedIds: [] };
      } catch (err) {
        if (isOfflineOrNetworkError(err)) {
          try {
            await enqueueAbsensiOffline(payloads);
            return { offlineQueued: true, queuedIds };
          } catch {
            // Fall through and surface original error
          }
        }
        throw err;
      }
    },
    onSuccess: (result, variables) => {
      if (variables.length === 0) return;
      const firstPayload = variables[0];
      const sesiQueryKey = absensiKeys.sesi(user?.id_user, firstPayload.id_sesi, firstPayload.tanggal);

      if (result.offlineQueued) {
        queryClient.setQueryData<AbsensiRecord[]>(sesiQueryKey, (old = []) => {
          const map = new Map<number, AbsensiRecord>(old.map((r) => [r.id_santri, r]));
          const nowIso = new Date().toISOString();
          for (const p of variables) {
            const existing = map.get(p.id_santri);
            map.set(p.id_santri, {
              ...(existing || {
                id_absensi: -p.id_santri,
                id_santri: p.id_santri,
                id_sesi: p.id_sesi,
                tanggal: p.tanggal,
                created_at: nowIso,
                updated_at: nowIso,
              }),
              status: p.status,
              keterangan: p.keterangan ?? existing?.keterangan ?? null,
              updated_at: nowIso,
            });
          }
          return Array.from(map.values());
        });
        toast.info("Mode offline: absensi tersimpan lokal & siap disinkronkan saat terhubung kembali.");
        return;
      }
      toast.success("Berhasil menyimpan absensi");
      queryClient.invalidateQueries({
        queryKey: sesiQueryKey,
      });
      queryClient.invalidateQueries({
        queryKey: absensiKeys.all(user?.id_user),
      });
      queryClient.invalidateQueries({
        queryKey: ["setoran-workspace-context"],
      });
      queryClient.invalidateQueries({
        queryKey: ["muhafiz-agenda"],
      });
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
