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

export interface SyncBatchItemResult {
  client_mutation_id: string;
  status:
    | "APPLIED"
    | "DUPLICATE_IDEMPOTENT"
    | "CONFLICT_NEEDS_REVIEW"
    | "DISCARDED"
    | "REJECTED";
  record_type?: "SETORAN" | "ABSENSI";
  record_id?: number;
  reason?: string;
  server_state?: Record<string, any>;
}

export async function getOfflineStats(): Promise<{
  pendingCount: number;
  conflictItems: OfflineQueuedMutation[];
  rejectedItems: OfflineQueuedMutation[];
}> {
  try {
    const all = await listOfflineMutations();
    return {
      pendingCount: all.filter((m) => m.status === "PENDING").length,
      conflictItems: all.filter((m) => m.status === "NEEDS_REVIEW"),
      rejectedItems: all.filter((m) => m.status === "REJECTED"),
    };
  } catch {
    return { pendingCount: 0, conflictItems: [], rejectedItems: [] };
  }
}

export async function flushOfflineMutations(
  forceResolution?: { clientMutationId: string; resolution: "MERGE" | "OVERWRITE" | "DISCARD" }
) {
  let activeUserId: number | undefined;
  let activeSekolahId: number | null | undefined;
  if (typeof localStorage !== "undefined") {
    try {
      const rawUser = localStorage.getItem("user");
      if (rawUser) {
        const parsed = JSON.parse(rawUser) as { id_user?: number; id_sekolah?: number | null };
        activeUserId = parsed.id_user;
        activeSekolahId = parsed.id_sekolah ?? null;
      }
    } catch {
      // Ignore parse errors
    }
  }

  const all = await listOfflineMutations();
  const pending = all.filter((m) => {
    const isTarget =
      m.status === "PENDING" ||
      (forceResolution && m.client_mutation_id === forceResolution.clientMutationId);
    if (!isTarget) return false;
    if (m.id_user !== undefined && activeUserId !== undefined && m.id_user !== activeUserId) {
      return false;
    }
    if (
      m.id_sekolah !== undefined &&
      activeSekolahId !== undefined &&
      m.id_sekolah !== activeSekolahId
    ) {
      return false;
    }
    return true;
  });

  if (pending.length === 0) return { synced: 0, conflicts: 0, rejected: 0 };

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

  const results: SyncBatchItemResult[] = res.data?.data?.results || [];
  let synced = 0;
  let conflicts = 0;
  let rejected = 0;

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
    } else if (item.status === "REJECTED") {
      await updateOfflineMutationStatus(
        item.client_mutation_id,
        "REJECTED",
        undefined,
        item.reason || "Mutasi ditolak oleh server"
      );
      rejected++;
    }
  }

  notifyOfflineQueueChanged();
  return { synced, conflicts, rejected };
}
