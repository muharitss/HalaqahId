import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  switchUserSchoolMock,
  getCurrentUserMock,
  getUserSchoolsMock,
  resetQueriesMock,
  clearMock,
  listOfflineMutationsMock,
  axiosPostMock,
} = vi.hoisted(() => ({
  switchUserSchoolMock: vi.fn(),
  getCurrentUserMock: vi.fn(),
  getUserSchoolsMock: vi.fn(),
  resetQueriesMock: vi.fn().mockResolvedValue(undefined),
  clearMock: vi.fn(),
  listOfflineMutationsMock: vi.fn().mockResolvedValue([]),
  axiosPostMock: vi.fn().mockResolvedValue({ data: { data: { results: [] } } }),
}));

const storage = new Map<string, string>();
const localStorageMock = {
  getItem: vi.fn((k: string) => storage.get(k) ?? null),
  setItem: vi.fn((k: string, v: string) => {
    storage.set(k, v);
  }),
  removeItem: vi.fn((k: string) => {
    storage.delete(k);
  }),
  clear: vi.fn(() => {
    storage.clear();
  }),
};
vi.stubGlobal("localStorage", localStorageMock);
vi.stubGlobal("sessionStorage", localStorageMock);

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

vi.mock("@/lib/react-query", () => ({
  queryClient: {
    clear: clearMock,
    resetQueries: resetQueriesMock,
    invalidateQueries: vi.fn(),
  },
}));

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: vi.fn(),
    post: axiosPostMock,
    defaults: { headers: { common: {} } },
  },
}));

vi.mock("@/features/sekolah/api/services/sekolahService", () => ({
  sekolahService: {
    switchUserSchool: switchUserSchoolMock,
    getUserSchools: getUserSchoolsMock,
  },
}));

vi.mock("@/features/auth/api/services/authService", () => ({
  authService: {
    getCurrentUser: getCurrentUserMock,
    stopImpersonateUser: vi.fn().mockResolvedValue({ data: null }),
  },
}));

vi.mock("@/lib/offline/mutationQueue", () => ({
  listOfflineMutations: listOfflineMutationsMock,
  updateOfflineMutationStatus: vi.fn().mockResolvedValue(undefined),
  deleteOfflineMutation: vi.fn().mockResolvedValue(undefined),
  pruneSyncedOfflineMutations: vi.fn().mockResolvedValue(undefined),
}));

import { useAuthStore } from "@/store/useAuthStore";
import { flushOfflineMutations, OFFLINE_BOOTSTRAP_CACHE_KEY } from "@/lib/offline/syncEngine";

describe("Feature 15 — Sekolah Switcher & Offline Sync Scoping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storage.clear();
    useAuthStore.setState({
      user: {
        id_user: 10,
        name: "Muhafiz",
        email: "m@test.com",
        role: "MUHAFIZ",
        id_sekolah: 1,
        id_tenant: 1,
        token: "old-token",
        isImpersonating: false,
      } as any,
      isImpersonating: false,
      sekolahList: [
        { id_user: 10, id_sekolah: 1, is_primary: true, sekolah: { id_sekolah: 1, nama_sekolah: "Sekolah 1" } },
        { id_user: 10, id_sekolah: 2, is_primary: false, sekolah: { id_sekolah: 2, nama_sekolah: "Sekolah 2" } },
      ] as any,
      activeSekolah: { id_sekolah: 1, nama_sekolah: "Sekolah 1" } as any,
    });
  });

  it("switchSekolah clears bootstrap cache, does not write stray localStorage.token, refreshes user, and resets active queries", async () => {
    storage.set(OFFLINE_BOOTSTRAP_CACHE_KEY, '{"santri":[1,2]}');
    switchUserSchoolMock.mockResolvedValueOnce({
      success: true,
      data: {
        id_user: 10,
        id_sekolah: 2,
        is_primary: true,
        token: "new-school-token",
        sekolah: { id_sekolah: 2, nama_sekolah: "Sekolah 2" },
      },
    });
    getCurrentUserMock.mockResolvedValueOnce({
      success: true,
      data: {
        user: {
          id_user: 10,
          name: "Muhafiz",
          email: "m@test.com",
          role: "MUHAFIZ",
          id_sekolah: 2,
          id_tenant: 1,
          has_halaqah: true,
        },
      },
    });
    getUserSchoolsMock.mockResolvedValueOnce({ data: [] });

    await useAuthStore.getState().switchSekolah(2);

    expect(storage.has(OFFLINE_BOOTSTRAP_CACHE_KEY)).toBe(false);
    expect(storage.has("token")).toBe(false);
    expect(getCurrentUserMock).toHaveBeenCalledTimes(1);
    expect(resetQueriesMock).toHaveBeenCalledTimes(1);
    expect(clearMock).not.toHaveBeenCalled();
    expect(useAuthStore.getState().user?.token).toBe("new-school-token");
    expect(useAuthStore.getState().user?.id_sekolah).toBe(2);
  });

  it("stopImpersonating removes stray localStorage.token and offline bootstrap cache", async () => {
    storage.set("token", "stranded-imp-token");
    storage.set(OFFLINE_BOOTSTRAP_CACHE_KEY, '{"old":true}');
    storage.set(
      "superadmin_session",
      JSON.stringify({ id_user: 1, role: "SUPERADMIN", token: "sa-token", id_tenant: 1 })
    );
    getCurrentUserMock.mockResolvedValueOnce({
      data: { user: { id_user: 1, role: "SUPERADMIN", id_tenant: 1 } },
    });
    getUserSchoolsMock.mockResolvedValueOnce({ data: [] });

    await useAuthStore.getState().stopImpersonating();

    expect(storage.has("token")).toBe(false);
    expect(storage.has(OFFLINE_BOOTSTRAP_CACHE_KEY)).toBe(false);
  });

  it("flushOfflineMutations skips queued mutations from a different school", async () => {
    storage.set("user", JSON.stringify({ id_user: 10, id_sekolah: 2 }));
    listOfflineMutationsMock.mockResolvedValueOnce([
      {
        client_mutation_id: "m-school-1",
        type: "SETORAN_UPSERT",
        client_recorded_at: "2026-06-24T01:00:00Z",
        status: "PENDING",
        id_user: 10,
        id_sekolah: 1,
        payload: { id_santri: 1 },
      },
      {
        client_mutation_id: "m-school-2",
        type: "SETORAN_UPSERT",
        client_recorded_at: "2026-06-24T02:00:00Z",
        status: "PENDING",
        id_user: 10,
        id_sekolah: 2,
        payload: { id_santri: 2 },
      },
    ]);

    await flushOfflineMutations();

    expect(axiosPostMock).toHaveBeenCalledTimes(1);
    const body = axiosPostMock.mock.calls[0][1];
    expect(body.mutations).toHaveLength(1);
    expect(body.mutations[0].client_mutation_id).toBe("m-school-2");
  });
});
