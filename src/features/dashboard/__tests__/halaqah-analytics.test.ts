import { describe, it, expect, vi, beforeEach } from "vitest";

const axiosGet = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: axiosGet,
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import { sekolahService } from "@/features/sekolah/api/services/sekolahService";

describe("Cross-Halaqah Analytics API contracts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls GET /sekolah/dashboard/halaqah-analytics with days param", async () => {
    axiosGet.mockResolvedValueOnce({
      data: {
        success: true,
        message: "ok",
        data: {
          period: { days: 14, start_date: "2026-12-18", end_date: "2026-12-31", timezone: "Asia/Jakarta" },
          overview: { total_halaqah: 2 },
          operational_alerts: { pending_izin_count: 1, draft_rapor_count: 3, pending_approval_count: 0, total_stagnant_santri: 2 },
          halaqahs: [],
        },
      },
    });

    const res = await sekolahService.getHalaqahAnalytics(14);
    expect(axiosGet).toHaveBeenCalledWith("/sekolah/dashboard/halaqah-analytics", {
      params: { days: 14 },
    });
    expect(res.data?.period.days).toBe(14);
    expect(res.data?.operational_alerts.draft_rapor_count).toBe(3);
  });

  it("requests blob response for GET /sekolah/dashboard/halaqah-analytics/export", async () => {
    const fakeBlob = new Blob(["csv"], { type: "text/csv" });
    axiosGet.mockResolvedValueOnce({ data: fakeBlob });

    const blob = await sekolahService.exportHalaqahAnalyticsCsv(90);
    expect(axiosGet).toHaveBeenCalledWith("/sekolah/dashboard/halaqah-analytics/export", {
      params: { days: 90 },
      responseType: "blob",
    });
    expect(blob).toBe(fakeBlob);
  });
});
