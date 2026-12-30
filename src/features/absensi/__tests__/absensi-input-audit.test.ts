import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockPost, mockListMutations, mockUpdateStatus, mockPrune } = vi.hoisted(() => ({
  mockPost: vi.fn(),
  mockListMutations: vi.fn(),
  mockUpdateStatus: vi.fn(),
  mockPrune: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/axiosClient", () => ({
  default: {
    post: mockPost,
    get: vi.fn(),
  },
}));

vi.mock("@/lib/offline/mutationQueue", () => ({
  listOfflineMutations: mockListMutations,
  updateOfflineMutationStatus: mockUpdateStatus,
  pruneSyncedOfflineMutations: mockPrune,
  deleteOfflineMutation: vi.fn(),
}));

import { flushOfflineMutations, MAX_SYNC_BATCH_SIZE } from "@/lib/offline/syncEngine";
import { absensiService } from "../api/services/absensiService";

describe("absensi input & offline sync chunking", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("flushOfflineMutations chunks > 100 pending mutations into batches of <= 100", async () => {
    const items = Array.from({ length: 125 }, (_, i) => ({
      client_mutation_id: `mut-${i + 1}`,
      type: "ABSENSI_UPSERT" as const,
      client_recorded_at: "2026-06-24T05:00:00.000Z",
      status: "PENDING" as const,
      payload: { id_santri: i + 1, id_sesi: 1, status: "HADIR", tanggal: "2026-06-24" },
    }));
    mockListMutations.mockResolvedValue(items);
    mockPost.mockImplementation(async (_url: string, body: { mutations: Array<{ client_mutation_id: string }> }) => ({
      data: {
        data: {
          results: body.mutations.map((m) => ({
            client_mutation_id: m.client_mutation_id,
            status: "APPLIED",
          })),
        },
      },
    }));

    const result = await flushOfflineMutations();

    expect(MAX_SYNC_BATCH_SIZE).toBe(100);
    expect(mockPost).toHaveBeenCalledTimes(2);
    expect(mockPost.mock.calls[0][1].mutations).toHaveLength(100);
    expect(mockPost.mock.calls[1][1].mutations).toHaveLength(25);
    expect(result).toEqual({ synced: 125, conflicts: 0, rejected: 0 });
  });

  it("absensiService.catatAbsensi chunks > 200 items into batches of <= 200", async () => {
    const payloads = Array.from({ length: 250 }, (_, i) => ({
      id_santri: i + 1,
      id_sesi: 1,
      status: "HADIR" as const,
      tanggal: "2026-06-24",
    }));
    mockPost.mockResolvedValue({ data: { success: true, data: [] } });

    await absensiService.catatAbsensi(payloads);

    expect(mockPost).toHaveBeenCalledTimes(2);
    expect(mockPost.mock.calls[0][0]).toBe("/absensi");
    expect(mockPost.mock.calls[0][1]).toHaveLength(200);
    expect(mockPost.mock.calls[1][1]).toHaveLength(50);
  });
});
