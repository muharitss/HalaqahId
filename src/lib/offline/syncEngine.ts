import axiosClient from "@/lib/axiosClient";
import {
  deleteOfflineMutation,
  listOfflineMutations,
  pruneSyncedOfflineMutations,
  updateOfflineMutationStatus,
  type OfflineQueuedMutation,
} from "./mutationQueue";

export const OFFLINE_QUEUE_EVENT = "halaqah:offline-queue-updated";
export const OFFLINE_BOOTSTRAP_CACHE_KEY = "halaqah_offline_bootstrap_v1";

function getActiveSessionScope(): { id_user?: number; id_sekolah?: number | null } {
  if (typeof localStorage === "undefined") return {};
  try {
    const rawUser = localStorage.getItem("user");
    if (!rawUser) return {};
    const parsed = JSON.parse(rawUser) as { id_user?: number; id_sekolah?: number | null };
    return {
      id_user: parsed.id_user,
      id_sekolah: parsed.id_sekolah ?? null,
    };
  } catch {
    return {};
  }
}

function matchesActiveScope(
  item: OfflineQueuedMutation,
  scope: { id_user?: number; id_sekolah?: number | null }
): boolean {
  if (item.id_user !== undefined && scope.id_user !== undefined && item.id_user !== scope.id_user) {
    return false;
  }
  if (
    item.id_sekolah !== undefined &&
    scope.id_sekolah !== undefined &&
    item.id_sekolah !== scope.id_sekolah
  ) {
    return false;
  }
  return true;
}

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
  server_state?: Record<string, unknown>;
}

export async function getOfflineStats(): Promise<{
  pendingCount: number;
  conflictItems: OfflineQueuedMutation[];
  rejectedItems: OfflineQueuedMutation[];
}> {
  try {
    const scope = getActiveSessionScope();
    const all = (await listOfflineMutations()).filter((m) => matchesActiveScope(m, scope));
    return {
      pendingCount: all.filter((m) => m.status === "PENDING").length,
      conflictItems: all.filter((m) => m.status === "NEEDS_REVIEW"),
      rejectedItems: all.filter((m) => m.status === "REJECTED"),
    };
  } catch {
    return { pendingCount: 0, conflictItems: [], rejectedItems: [] };
  }
}

export async function dismissOfflineMutation(clientMutationId: string): Promise<void> {
  await deleteOfflineMutation(clientMutationId);
  notifyOfflineQueueChanged();
}

let flushInFlight: Promise<{ synced: number; conflicts: number; rejected: number }> | null = null;
export const MAX_SYNC_BATCH_SIZE = 100;

async function runFlushOfflineMutations(
  forceResolution?: { clientMutationId: string; resolution: "MERGE" | "OVERWRITE" | "DISCARD" }
): Promise<{ synced: number; conflicts: number; rejected: number }> {
  const scope = getActiveSessionScope();
  const all = await listOfflineMutations();
  const pending = all.filter((m) => {
    const isTarget =
      m.status === "PENDING" ||
      (forceResolution && m.client_mutation_id === forceResolution.clientMutationId);
    if (!isTarget) return false;
    return matchesActiveScope(m, scope);
  });

  if (pending.length === 0) return { synced: 0, conflicts: 0, rejected: 0 };

  let synced = 0;
  let conflicts = 0;
  let rejected = 0;

  try {
    for (let i = 0; i < pending.length; i += MAX_SYNC_BATCH_SIZE) {
      const chunk = pending.slice(i, i + MAX_SYNC_BATCH_SIZE);
      const res = await axiosClient.post("/sync/batch", {
        mutations: chunk.map((m: OfflineQueuedMutation) => ({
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
    }
  } finally {
    await pruneSyncedOfflineMutations().catch(() => {});
    notifyOfflineQueueChanged();
  }

  return { synced, conflicts, rejected };
}

export async function flushOfflineMutations(
  forceResolution?: { clientMutationId: string; resolution: "MERGE" | "OVERWRITE" | "DISCARD" }
): Promise<{ synced: number; conflicts: number; rejected: number }> {
  if (flushInFlight) {
    if (!forceResolution) {
      return flushInFlight;
    }
    await flushInFlight.catch(() => {});
  }

  const current = runFlushOfflineMutations(forceResolution);
  flushInFlight = current;
  try {
    return await current;
  } finally {
    if (flushInFlight === current) {
      flushInFlight = null;
    }
  }
}
