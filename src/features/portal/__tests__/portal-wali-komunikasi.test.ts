import { describe, it, expect, vi, beforeEach } from "vitest";
import { portalAjukanIzinSchema } from "../validation/portal.schema";
import {
  formatDigestTrendText,
  computeIzinDurationDays,
  countUnreadPortalPengumuman,
  formatPortalAbsensiSyncLabel,
} from "../utils/parentDigestUtils";
import { portalClient, portalService } from "../api/services/portalService";

describe("Track 1 — FE Portal Wali komunikasi", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("portalAjukanIzinSchema validates jenis, alasan length, date order, and 90-day limit", () => {
    expect(
      portalAjukanIzinSchema.safeParse({
        jenis: "SAKIT",
        alasan: "Demam sejak semalam",
        tanggal_mulai: "2026-12-31",
        tanggal_selesai: "2027-01-01",
      }).success
    ).toBe(true);

    expect(
      portalAjukanIzinSchema.safeParse({
        jenis: "SAKIT",
        alasan: "ab",
        tanggal_mulai: "2026-12-31",
        tanggal_selesai: "2026-12-31",
      }).success
    ).toBe(false);

    expect(
      portalAjukanIzinSchema.safeParse({
        jenis: "IZIN",
        alasan: "Acara keluarga",
        tanggal_mulai: "2027-01-05",
        tanggal_selesai: "2027-01-01",
      }).success
    ).toBe(false);

    expect(
      portalAjukanIzinSchema.safeParse({
        jenis: "IZIN",
        alasan: "Terlalu lama",
        tanggal_mulai: "2026-01-01",
        tanggal_selesai: "2026-06-01",
      }).success
    ).toBe(false);
  });

  it("parentDigestUtils formats trend text, izin duration, unread count, and absensi sync label", () => {
    expect(formatDigestTrendText("NAIK", 2)).toBe("+2 dibanding pekan lalu");
    expect(formatDigestTrendText("TURUN", -1)).toBe("-1 dibanding pekan lalu");
    expect(formatDigestTrendText("STABIL", 0)).toBe("Sama dengan pekan lalu");

    expect(computeIzinDurationDays("2026-12-31", "2026-12-31")).toBe(1);
    expect(computeIzinDurationDays("2026-12-31", "2027-01-02")).toBe(3);

    expect(
      countUnreadPortalPengumuman([
        { id_pengumuman: 1, judul: "A", isi: "x", prioritas: "NORMAL", is_pinned: false, created_at: "", is_read: false },
        { id_pengumuman: 2, judul: "B", isi: "y", prioritas: "NORMAL", is_pinned: false, created_at: "", is_read: true },
        { id_pengumuman: 3, judul: "C", isi: "z", prioritas: "NORMAL", is_pinned: false, created_at: "" },
      ])
    ).toBe(2);

    expect(formatPortalAbsensiSyncLabel("TERCATAT_SAKIT")).toBe("Tercatat di absensi: SAKIT");
    expect(formatPortalAbsensiSyncLabel("TERCATAT_IZIN")).toBe("Tercatat di absensi: IZIN");
    expect(formatPortalAbsensiSyncLabel("MENUNGGU_PERSETUJUAN")).toBe("Menunggu verifikasi ustadz");
    expect(formatPortalAbsensiSyncLabel("TIDAK_TERCATAT")).toBe("Tidak tercatat di absensi");
  });

  it("portalService calls exact /portal endpoints for izin, weekly-digest, and pengumuman read", async () => {
    const getSpy = vi.spyOn(portalClient, "get");
    const postSpy = vi.spyOn(portalClient, "post");

    getSpy.mockResolvedValueOnce({
      data: { success: true, data: { data: [], summary: { total: 0, pending: 0, disetujui: 0, ditolak: 0 } } },
    } as never);
    await portalService.getIzin();
    expect(getSpy).toHaveBeenCalledWith("/portal/izin");

    postSpy.mockResolvedValueOnce({
      data: { success: true, data: { id_izin: 1, status: "PENDING" } },
    } as never);
    await portalService.ajukanIzin({
      jenis: "SAKIT",
      alasan: "Flu ringan",
      tanggal_mulai: "2026-12-31",
      tanggal_selesai: "2026-12-31",
    });
    expect(postSpy).toHaveBeenCalledWith("/portal/izin", {
      jenis: "SAKIT",
      alasan: "Flu ringan",
      tanggal_mulai: "2026-12-31",
      tanggal_selesai: "2026-12-31",
    });

    getSpy.mockResolvedValueOnce({
      data: { success: true, data: { periode_mulai: "2026-12-25" } },
    } as never);
    await portalService.getWeeklyDigest();
    expect(getSpy).toHaveBeenCalledWith("/portal/weekly-digest");

    postSpy.mockResolvedValueOnce({
      data: { success: true, data: { id_pengumuman: 9, is_read: true } },
    } as never);
    await portalService.markPengumumanRead(9);
    expect(postSpy).toHaveBeenCalledWith("/portal/pengumuman/9/read");
  });
});
