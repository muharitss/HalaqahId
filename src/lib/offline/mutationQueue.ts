export interface OfflineQueuedMutation {
  client_mutation_id: string;
  type: "SETORAN_UPSERT" | "ABSENSI_UPSERT";
  client_recorded_at: string;
  status: "PENDING" | "SYNCED" | "NEEDS_REVIEW" | "REJECTED";
  payload: Record<string, any>;
  id_user?: number;
  id_sekolah?: number | null;
  server_conflict?: Record<string, any>;
  error_reason?: string;
}

const DB_NAME = "halaqah_offline_db";
const STORE_NAME = "mutation_queue";

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "client_mutation_id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueueOfflineMutation(
  mutation: Omit<OfflineQueuedMutation, "status">
): Promise<OfflineQueuedMutation> {
  let id_user = mutation.id_user;
  let id_sekolah = mutation.id_sekolah;
  if ((id_user === undefined || id_sekolah === undefined) && typeof localStorage !== "undefined") {
    try {
      const rawUser = localStorage.getItem("user");
      if (rawUser) {
        const parsed = JSON.parse(rawUser) as { id_user?: number; id_sekolah?: number | null };
        if (id_user === undefined) id_user = parsed.id_user;
        if (id_sekolah === undefined) id_sekolah = parsed.id_sekolah ?? null;
      }
    } catch {
      // Ignore malformed stored user
    }
  }
  const item: OfflineQueuedMutation = {
    ...mutation,
    id_user,
    id_sekolah,
    status: "PENDING",
  };
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(item);
    tx.oncomplete = () => resolve(item);
    tx.onerror = () => reject(tx.error);
  });
}

export async function listOfflineMutations(): Promise<OfflineQueuedMutation[]> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function updateOfflineMutationStatus(
  clientMutationId: string,
  status: OfflineQueuedMutation["status"],
  serverConflict?: Record<string, any>,
  errorReason?: string
): Promise<void> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(clientMutationId);
    getReq.onsuccess = () => {
      const existing = getReq.result;
      if (existing) {
        existing.status = status;
        if (serverConflict) existing.server_conflict = serverConflict;
        if (errorReason) existing.error_reason = errorReason;
        store.put(existing);
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteOfflineMutation(clientMutationId: string): Promise<void> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(clientMutationId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function pruneSyncedOfflineMutations(): Promise<void> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const items = (req.result || []) as OfflineQueuedMutation[];
      for (const item of items) {
        if (item.status === "SYNCED") {
          store.delete(item.client_mutation_id);
        }
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

