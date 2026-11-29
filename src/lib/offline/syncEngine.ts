import axiosClient from "@/lib/axiosClient";
import {
  listOfflineMutations,
  updateOfflineMutationStatus,
  type OfflineQueuedMutation,
} from "./mutationQueue";

export const OFFLINE_QUEUE_EVENT = "halaqah:offline-queue-updated";
export const OFFLINE_BOOTSTRAP_CACHE_KEY = "halaqah_offline_bootstrap_v1";

export function notifyOfflineQueueChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OFFLINE_QUEUE_EVENT));
  }
}

export async function prefetchOfflineBootstrap() {
  if (typeof navigator !== "undefined" && !navigator.onLine) return null;
  try {
    const res = await axiosClient.get("/sync/bootstrap");
    const bootstrapData = res.data?.data;
    if (bootstrapData && typeof localStorage !== "undefined") {
      localStorage.setItem(OFFLINE_BOOTSTRAP_CACHE_KEY, JSON.stringify(bootstrapData));
    }
    return bootstrapData;
  } catch {
    return null;
  }
}

export async function getOfflineStats(): Promise<{
  pendingCount: number;
  conflictItems: OfflineQueuedMutation[];
}> {
  try {
    const all = await listOfflineMutations();
    return {
      pendingCount: all.filter((m) => m.status === "PENDING").length,
      conflictItems: all.filter((m) => m.status === "NEEDS_REVIEW"),
    };
  } catch {
    return { pendingCount: 0, conflictItems: [] };
  }
}

export async function flushOfflineMutations(
  forceResolution?: { clientMutationId: string; resolution: "MERGE" | "OVERWRITE" | "DISCARD" }
) {
  const all = await listOfflineMutations();
  const pending = all.filter(
    (m) =>
      m.status === "PENDING" ||
      (forceResolution && m.client_mutation_id === forceResolution.clientMutationId)
  );

  if (pending.length === 0) return { synced: 0, conflicts: 0 };

  const res = await axiosClient.post("/sync/batch", {
    mutations: pending.map((m: OfflineQueuedMutation) => ({
      client_mutation_id: m.client_mutation_id,
      type: m.type,
      client_recorded_at: m.client_recorded_at,
      force_resolution:
        forceResolution?.clientMutationId === m.client_mutation_id
          ? forceResolution.resolution
          : undefined,
      payload: m.payload,
    })),
  });

  const results = res.data?.data?.results || [];
  let synced = 0;
  let conflicts = 0;

  for (const item of results) {
    if (item.status === "APPLIED" || item.status === "DUPLICATE_IDEMPOTENT" || item.status === "DISCARDED") {
      await updateOfflineMutationStatus(item.client_mutation_id, "SYNCED");
      synced++;
    } else if (item.status === "CONFLICT_NEEDS_REVIEW") {
      await updateOfflineMutationStatus(
        item.client_mutation_id,
        "NEEDS_REVIEW",
        item.server_state
      );
      conflicts++;
    }
  }

  notifyOfflineQueueChanged();
  return { synced, conflicts };
}
