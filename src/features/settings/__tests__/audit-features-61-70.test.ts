import { describe, it, expect, vi, beforeEach } from "vitest";

const mockPost = vi.fn();

vi.mock("@/lib/axiosClient", () => ({
  default: {
    post: (...args: unknown[]) => mockPost(...args),
    get: vi.fn(),
  },
}));

const mockListMutations = vi.fn();
const mockUpdateStatus = vi.fn();
const mockPruneSynced = vi.fn();
const mockDeleteMutation = vi.fn();

vi.mock("@/lib/offline/mutationQueue", () => ({
  listOfflineMutations: (...args: unknown[]) => mockListMutations(...args),
  updateOfflineMutationStatus: (...args: unknown[]) => mockUpdateStatus(...args),
  pruneSyncedOfflineMutations: (...args: unknown[]) => mockPruneSynced(...args),
  deleteOfflineMutation: (...args: unknown[]) => mockDeleteMutation(...args),
}));

import { uploadToCloudinary } from "@/lib/cloudinary";
import { gantiPasswordSchema } from "@/features/profil/validation/password.schema";
import { resolveEffectiveTheme, useThemeStore } from "@/store/useThemeStore";
import { flushOfflineMutations, getOfflineStats } from "@/lib/offline/syncEngine";

describe("Audit Features 61–70 Frontend Fixes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPruneSynced.mockResolvedValue(undefined);
    mockUpdateStatus.mockResolvedValue(undefined);
  });

  it("uploadToCloudinary uses signed backend signature without upload_preset", async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          signature: "sig-123",
          timestamp: 1700000000,
          api_key: "key-abc",
          cloud_name: "halaqah-cloud",
          folder: "halaqah/t-1/s-1/avatars",
          transformation: "fl_strip_profile",
          allowed_formats: "jpg,png,webp",
          upload_url: "https://api.cloudinary.com/v1_1/halaqah-cloud/image/upload",
        },
      },
    });

    let capturedBody: FormData | undefined;
    const mockFetch = vi.fn(async (_url: string, init?: RequestInit) => {
      capturedBody = init?.body as FormData;
      return {
        ok: true,
        json: async () => ({
          secure_url: "https://res.cloudinary.com/halaqah-cloud/image/upload/avatar.jpg",
          public_id: "avatar",
          width: 300,
          height: 300,
          format: "jpg",
          bytes: 1200,
        }),
      } as Response;
    });
    vi.stubGlobal("fetch", mockFetch);

    const file = new File([new Uint8Array(1200)], "avatar.jpg", { type: "image/jpeg" });
    const result = await uploadToCloudinary(file, "halaqah/avatars");

    expect(mockPost).toHaveBeenCalledWith("/media/cloudinary-signature", {
      folder: "avatars",
      file_type: "image/jpeg",
      file_size: 1200,
    });
    expect(capturedBody?.get("signature")).toBe("sig-123");
    expect(capturedBody?.get("api_key")).toBe("key-abc");
    expect(capturedBody?.get("upload_preset")).toBeNull();
    expect(capturedBody?.get("transformation")).toBe("fl_strip_profile");
    expect(capturedBody?.get("allowed_formats")).toBe("jpg,png,webp");
    expect(result.secure_url).toContain("avatar.jpg");

    vi.unstubAllGlobals();
  });

  it("gantiPasswordSchema enforces minimum 8 characters and matching confirmation", () => {
    expect(
      gantiPasswordSchema.safeParse({
        password_lama: "old",
        password_baru: "1234567",
        konfirmasi_password: "1234567",
      }).success
    ).toBe(false);

    expect(
      gantiPasswordSchema.safeParse({
        password_lama: "old",
        password_baru: "12345678",
        konfirmasi_password: "different",
      }).success
    ).toBe(false);

    expect(
      gantiPasswordSchema.safeParse({
        password_lama: "old",
        password_baru: "12345678",
        konfirmasi_password: "12345678",
      }).success
    ).toBe(true);
  });

  it("useThemeStore and resolveEffectiveTheme resolve explicit and system themes safely", () => {
    expect(resolveEffectiveTheme("dark")).toBe("dark");
    expect(resolveEffectiveTheme("light")).toBe("light");
    expect(resolveEffectiveTheme("system")).toBe("light");
    expect(["dark", "light", "system"]).toContain(useThemeStore.getState().theme);
  });

  it("getOfflineStats scopes counts by active user/school and flushOfflineMutations coalesces concurrent calls", async () => {
    const store = new Map<string, string>();
    store.set("user", JSON.stringify({ id_user: 10, id_sekolah: 2 }));
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });

    const items = [
      {
        client_mutation_id: "u10-s2",
        type: "SETORAN_UPSERT",
        client_recorded_at: "2026-12-26T00:00:00Z",
        status: "PENDING",
        id_user: 10,
        id_sekolah: 2,
        payload: {},
      },
      {
        client_mutation_id: "u99-s2",
        type: "SETORAN_UPSERT",
        client_recorded_at: "2026-12-26T00:00:00Z",
        status: "NEEDS_REVIEW",
        id_user: 99,
        id_sekolah: 2,
        payload: {},
      },
    ];
    mockListMutations.mockResolvedValue(items);

    const stats = await getOfflineStats();
    expect(stats.pendingCount).toBe(1);
    expect(stats.conflictItems).toHaveLength(0);

    let resolvePost!: (val: unknown) => void;
    mockPost.mockReturnValue(
      new Promise((resolve) => {
        resolvePost = resolve;
      })
    );

    const p1 = flushOfflineMutations();
    const p2 = flushOfflineMutations();
    await new Promise((r) => setTimeout(r, 10));
    expect(mockPost).toHaveBeenCalledTimes(1);

    resolvePost({
      data: {
        data: {
          results: [{ client_mutation_id: "u10-s2", status: "APPLIED" }],
        },
      },
    });
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toEqual({ synced: 1, conflicts: 0, rejected: 0 });
    expect(r2).toEqual({ synced: 1, conflicts: 0, rejected: 0 });
    expect(mockPruneSynced).toHaveBeenCalledTimes(1);

    vi.unstubAllGlobals();
  });
});
