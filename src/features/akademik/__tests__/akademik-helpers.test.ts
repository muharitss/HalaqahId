import { describe, it, expect } from "vitest";
import {
  suggestCurrentAcademicYear,
  buildDefaultSemestersForYear,
  isHolidayAlreadyRecorded,
} from "../utils/academic-helpers";

describe("akademik helper utilities", () => {
  it("suggests Indonesian academic year spanning Jul 1 to Jun 30", () => {
    expect(suggestCurrentAcademicYear(new Date("2026-08-10T00:00:00Z"))).toEqual({
      nama: "2026/2027",
      tanggal_mulai: "2026-07-01",
      tanggal_selesai: "2027-06-30",
      is_aktif: true,
    });

    expect(suggestCurrentAcademicYear(new Date("2026-02-15T00:00:00Z"))).toEqual({
      nama: "2025/2026",
      tanggal_mulai: "2025-07-01",
      tanggal_selesai: "2026-06-30",
      is_aktif: true,
    });
  });

  it("splits an academic year cleanly into non-overlapping Semester Ganjil & Genap", () => {
    const semesters = buildDefaultSemestersForYear("2026-07-01", "2027-06-30");
    expect(semesters).toHaveLength(2);
    expect(semesters[0].nama).toBe("Semester Ganjil");
    expect(semesters[0].tanggal_mulai).toBe("2026-07-01");
    expect(semesters[1].nama).toBe("Semester Genap");
    expect(semesters[1].tanggal_selesai).toBe("2027-06-30");
    expect(semesters[0].tanggal_selesai < semesters[1].tanggal_mulai).toBe(true);
  });

  it("detects already-recorded holidays by date and case-insensitive label", () => {
    const existing = [
      { tanggal: "2026-08-17T00:00:00.000Z", keterangan: "Hari Kemerdekaan Republik Indonesia" },
    ];
    expect(
      isHolidayAlreadyRecorded(
        { tanggal: "2026-08-17", keterangan: "hari kemerdekaan republik indonesia" },
        existing
      )
    ).toBe(true);
    expect(
      isHolidayAlreadyRecorded(
        { tanggal: "2026-12-25", keterangan: "Hari Raya Natal" },
        existing
      )
    ).toBe(false);
  });
});
