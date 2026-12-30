import { describe, it, expect, vi, beforeEach } from "vitest";

const axiosGet = vi.hoisted(() => vi.fn());
const axiosPost = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: axiosGet,
    post: axiosPost,
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import { evaluasiService } from "../api/evaluasiService";
import { authService } from "@/features/auth/api/services/authService";

describe("Admin Rapor & Audit Log API contracts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls GET /rapor/overview with filters and unwraps data, summary, pagination", async () => {
    const payload = {
      success: true,
      message: "ok",
      data: [{ id_rapor: 1, judul: "Rapor 1" }],
      summary: { total_santri_aktif: 10, draft_count: 2, published_count: 8 },
      pagination: { page: 1, limit: 15, total: 1, totalPages: 1 },
    };
    axiosGet.mockResolvedValueOnce({ data: payload });

    const res = await evaluasiService.getRaporOverview({
      page: 1,
      limit: 15,
      id_semester: 3,
      status: "DRAFT",
    });

    expect(axiosGet).toHaveBeenCalledWith("/rapor/overview", {
      params: { page: 1, limit: 15, id_semester: 3, status: "DRAFT" },
    });
    expect(res.data).toHaveLength(1);
    expect(res.summary.draft_count).toBe(2);
    expect(res.pagination.totalPages).toBe(1);
  });

  it("calls POST /rapor/batch-publish and returns publish counts", async () => {
    axiosPost.mockResolvedValueOnce({
      data: {
        success: true,
        data: { published_count: 3, skipped_count: 1, published_ids: [1, 2, 3] },
      },
    });

    const res = await evaluasiService.batchPublishRapor({
      rapor_ids: [1, 2, 3, 4],
      catatan_wali: "Barakallah",
    });

    expect(axiosPost).toHaveBeenCalledWith("/rapor/batch-publish", {
      rapor_ids: [1, 2, 3, 4],
      catatan_wali: "Barakallah",
    });
    expect(res.published_count).toBe(3);
  });

  it("requests blob response for GET /rapor/export", async () => {
    const fakeBlob = new Blob(["csv"], { type: "text/csv" });
    axiosGet.mockResolvedValueOnce({ data: fakeBlob });

    const res = await evaluasiService.exportRaporCsv({ id_halaqah: 2 });

    expect(axiosGet).toHaveBeenCalledWith("/rapor/export", {
      params: { id_halaqah: 2 },
      responseType: "blob",
    });
    expect(res).toBe(fakeBlob);
  });

  it("calls GET /audit-logs/summary and GET /audit-logs/export with blob responseType", async () => {
    axiosGet.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          total_logs: 12,
          sensitive_count: 3,
          impersonation_count: 1,
          unique_actors: 4,
          available_actions: ["AUTH_LOGIN"],
          top_actions: [],
        },
      },
    });

    const summary = await authService.getAuditLogSummary({ severity: "SENSITIVE" });
    expect(axiosGet).toHaveBeenCalledWith("/audit-logs/summary", {
      params: { severity: "SENSITIVE" },
    });
    expect(summary.data?.sensitive_count).toBe(3);

    const fakeBlob = new Blob(["audit"], { type: "text/csv" });
    axiosGet.mockResolvedValueOnce({ data: fakeBlob });

    const csvBlob = await authService.exportAuditLogsCsv({
      actor_role: "ADMIN",
      start_date: "2026-12-01",
    });
    expect(axiosGet).toHaveBeenCalledWith("/audit-logs/export", {
      params: { actor_role: "ADMIN", start_date: "2026-12-01" },
      responseType: "blob",
    });
    expect(csvBlob).toBe(fakeBlob);
  });
});
