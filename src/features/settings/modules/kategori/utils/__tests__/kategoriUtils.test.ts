import { describe, it, expect } from "vitest";
import {
  getKategoriSummary,
  isKategoriLocked,
  validateKategoriInput,
} from "../kategoriUtils";
import type { KategoriSetoran } from "../../types/kategori.types";

const SAMPLE_KATEGORI: KategoriSetoran[] = [
  {
    id_kategori: 1,
    nama_kategori: "Ziyadah Harian",
    jenis_konten: "QURAN",
    deskripsi: null,
    _count: { setoran: 12 },
  },
  {
    id_kategori: 2,
    nama_kategori: "Murajaah Pagi",
    deskripsi: null,
    _count: { setoran: 0 },
  },
  {
    id_kategori: 3,
    nama_kategori: "Hadits Arbain",
    jenis_konten: "HADITS",
    deskripsi: "42 hadits",
    _count: { setoran: 5 },
  },
];

describe("kategoriUtils", () => {
  it("summarizes Quran vs Non-Quran categories and remaining slots", () => {
    expect(getKategoriSummary(SAMPLE_KATEGORI, 15)).toEqual({
      total: 3,
      quranCount: 2,
      nonQuranCount: 1,
      remainingSlots: 12,
      isLimitReached: false,
    });
    expect(getKategoriSummary(SAMPLE_KATEGORI, 3).isLimitReached).toBe(true);
  });

  it("locks jenis_konten when category has active setoran records", () => {
    expect(isKategoriLocked(SAMPLE_KATEGORI[0])).toBe(true);
    expect(isKategoriLocked(SAMPLE_KATEGORI[1])).toBe(false);
    expect(isKategoriLocked(null)).toBe(false);
  });

  it("validates category name and description length", () => {
    expect(validateKategoriInput("   ").valid).toBe(false);
    expect(validateKategoriInput("a".repeat(101)).namaError).toBeDefined();
    expect(
      validateKategoriInput("Ziyadah", "x".repeat(301)).deskripsiError
    ).toBeDefined();
    expect(validateKategoriInput("Ziyadah", "Hafalan baru harian").valid).toBe(
      true
    );
  });
});
