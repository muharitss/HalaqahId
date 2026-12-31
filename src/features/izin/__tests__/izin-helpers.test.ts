import { describe, it, expect } from "vitest";
import {
  normalizeIzinCounts,
  formatAbsensiSyncToast,
  getIzinAbsensiSyncLabel,
  parseIzinStatusParam,
  QUICK_APPROVE_NOTES,
  QUICK_REJECT_NOTES,
} from "../utils/izinHelpers";
import { JenisIzin, StatusIzin } from "../types";

describe("izinHelpers", () => {
  it("normalizeIzinCounts supports lowercase, uppercase, and missing fields", () => {
    expect(
      normalizeIzinCounts({ all: 10, pending: 3, disetujui: 5, ditolak: 2 }, 1)
    ).toEqual({ all: 10, pending: 3, disetujui: 5, ditolak: 2 });

    expect(
      normalizeIzinCounts({ all: 7, PENDING: 2, DISETUJUI: 4, DITOLAK: 1 }, 1)
    ).toEqual({ all: 7, pending: 2, disetujui: 4, ditolak: 1 });

    expect(normalizeIzinCounts(undefined, 9)).toEqual({
      all: 9,
      pending: 0,
      disetujui: 0,
      ditolak: 0,
    });
  });

  it("formatAbsensiSyncToast formats created, updated, skipped HADIR, and zero-session messages", () => {
    expect(
      formatAbsensiSyncToast(
        {
          status_absensi: "SAKIT",
          created_count: 2,
          updated_count: 1,
          skipped_hadir_count: 1,
          total_sessions: 4,
        },
        JenisIzin.SAKIT
      )
    ).toContain("3 sesi dicatat SAKIT");

    expect(
      formatAbsensiSyncToast(
        {
          status_absensi: "SAKIT",
          created_count: 2,
          updated_count: 1,
          skipped_hadir_count: 1,
          total_sessions: 4,
        },
        JenisIzin.SAKIT
      )
    ).toContain("1 sesi sudah Hadir tetap dipertahankan");

    expect(
      formatAbsensiSyncToast(
        {
          status_absensi: "IZIN",
          created_count: 0,
          updated_count: 0,
          skipped_hadir_count: 0,
          total_sessions: 0,
        },
        JenisIzin.IZIN
      )
    ).toContain("tidak ada jadwal sesi");
  });

  it("getIzinAbsensiSyncLabel returns label only for DISETUJUI", () => {
    expect(getIzinAbsensiSyncLabel(StatusIzin.DISETUJUI, JenisIzin.SAKIT)).toBe(
      "Absensi: SAKIT"
    );
    expect(getIzinAbsensiSyncLabel(StatusIzin.DISETUJUI, JenisIzin.KELUARGA)).toBe(
      "Absensi: IZIN"
    );
    expect(getIzinAbsensiSyncLabel(StatusIzin.PENDING, JenisIzin.SAKIT)).toBeNull();
    expect(getIzinAbsensiSyncLabel(StatusIzin.DITOLAK, JenisIzin.IZIN)).toBeNull();
  });

  it("parseIzinStatusParam parses valid URL status and falls back by approver role", () => {
    expect(parseIzinStatusParam("PENDING", false)).toBe(StatusIzin.PENDING);
    expect(parseIzinStatusParam("disetujui", true)).toBe(StatusIzin.DISETUJUI);
    expect(parseIzinStatusParam("ALL", true)).toBe("ALL");
    expect(parseIzinStatusParam("invalid", true)).toBe(StatusIzin.PENDING);
    expect(parseIzinStatusParam(null, true)).toBe(StatusIzin.PENDING);
    expect(parseIzinStatusParam(null, false)).toBe("ALL");
  });

  it("exports quick approve and reject note presets", () => {
    expect(QUICK_APPROVE_NOTES.length).toBeGreaterThanOrEqual(2);
    expect(QUICK_REJECT_NOTES.length).toBeGreaterThanOrEqual(2);
  });
});
