import { useState, useEffect, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";
import {
  OFFLINE_QUEUE_EVENT,
  dismissOfflineMutation,
  flushOfflineMutations,
  getOfflineStats,
  prefetchOfflineBootstrap,
} from "@/lib/offline/syncEngine";
import type { OfflineQueuedMutation } from "@/lib/offline/mutationQueue";

export function useOfflineSync(enabled: boolean) {
  const queryClient = useQueryClient();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [conflictItems, setConflictItems] = useState<OfflineQueuedMutation[]>([]);
  const [rejectedItems, setRejectedItems] = useState<OfflineQueuedMutation[]>([]);

  const refreshStats = useCallback(async () => {
    const stats = await getOfflineStats();
    setPendingCount(stats.pendingCount);
    setConflictItems(stats.conflictItems);
    setRejectedItems(stats.rejectedItems);
  }, []);

  const dismissRejected = useCallback(async (clientMutationId: string) => {
    await dismissOfflineMutation(clientMutationId);
    await refreshStats();
  }, [refreshStats]);

  const syncNow = useCallback(async () => {
    if (!enabled || (typeof navigator !== "undefined" && !navigator.onLine)) return;
    setIsSyncing(true);
    try {
      const { synced, conflicts, rejected } = await flushOfflineMutations();
      if (synced > 0) {
        toast.success(`${synced} data offline berhasil disinkronkan.`);
        queryClient.invalidateQueries({ queryKey: ["setoran-history"] });
        queryClient.invalidateQueries({ queryKey: ["all-setoran"] });
        queryClient.invalidateQueries({ queryKey: ["absensi"] });
      }
      if (conflicts > 0) {
        toast.warning(`${conflicts} konflik sinkronisasi memerlukan peninjauan Anda.`);
      }
      if (rejected > 0) {
        toast.error(`${rejected} data offline ditolak oleh server. Silakan periksa detailnya.`);
      }
    } catch (err) {
      if (typeof navigator === "undefined" || navigator.onLine) {
        const stats = await getOfflineStats();
        if (stats.pendingCount > 0) {
          toast.error(getErrorMessage(err, "Gagal menyinkronkan data offline"));
        }
      }
    } finally {
      setIsSyncing(false);
      await refreshStats();
    }
  }, [enabled, queryClient, refreshStats]);

  useEffect(() => {
    if (!enabled) return;
    void refreshStats();
    void prefetchOfflineBootstrap();
    void syncNow();

    const handleOnline = () => {
      setIsOnline(true);
      void syncNow();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    const handleQueueUpdate = () => {
      void refreshStats();
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener(OFFLINE_QUEUE_EVENT, handleQueueUpdate);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener(OFFLINE_QUEUE_EVENT, handleQueueUpdate);
    };
  }, [enabled, refreshStats, syncNow]);

  return {
    isOnline,
    isSyncing,
    pendingCount,
    conflictItems,
    rejectedItems,
    activeConflict: conflictItems[0] || null,
    syncNow,
    refreshStats,
    dismissRejected,
  };
}
