import { useState, useEffect, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  OFFLINE_QUEUE_EVENT,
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

  const refreshStats = useCallback(async () => {
    const stats = await getOfflineStats();
    setPendingCount(stats.pendingCount);
    setConflictItems(stats.conflictItems);
  }, []);

  const syncNow = useCallback(async () => {
    if (!enabled || (typeof navigator !== "undefined" && !navigator.onLine)) return;
    setIsSyncing(true);
    try {
      const { synced, conflicts } = await flushOfflineMutations();
      if (synced > 0) {
        toast.success(`${synced} data offline berhasil disinkronkan.`);
        queryClient.invalidateQueries({ queryKey: ["setoran-history"] });
        queryClient.invalidateQueries({ queryKey: ["all-setoran"] });
        queryClient.invalidateQueries({ queryKey: ["absensi"] });
      }
      if (conflicts > 0) {
        toast.warning(`${conflicts} konflik sinkronisasi memerlukan peninjauan Anda.`);
      }
    } catch {
      // Non-blocking fallback
    } finally {
      setIsSyncing(false);
      refreshStats();
    }
  }, [enabled, queryClient, refreshStats]);

  useEffect(() => {
    if (!enabled) return;
    refreshStats();
    prefetchOfflineBootstrap();
    syncNow();

    const handleOnline = () => {
      setIsOnline(true);
      syncNow();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    const handleQueueUpdate = () => {
      refreshStats();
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
    activeConflict: conflictItems[0] || null,
    syncNow,
    refreshStats,
  };
}
