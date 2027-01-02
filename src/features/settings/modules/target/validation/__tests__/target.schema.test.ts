import { describe, it, expect } from "vitest";
import { targetSchema } from "../target.schema";

describe("targetSchema", () => {
  it("accepts valid daily target with active days and juz range", () => {
    const res = targetSchema.safeParse({
      nama_target: "Setoran Harian Reguler",
      id_kategori: 1,
      tipe: "HARIAN",
      nilai_target: 1,
      satuan: "HALAMAN",
      hari_aktif: [1, 2, 3, 4, 5],
      start_juz: 1,
      end_juz: 30,
      arah: "MAJU",
    });
    expect(res.success).toBe(true);
  });

  it("rejects daily target with empty hari_aktif array", () => {
    const res = targetSchema.safeParse({
      nama_target: "Setoran Tanpa Hari",
      id_kategori: 1,
      tipe: "HARIAN",
      nilai_target: 1,
      satuan: "HALAMAN",
      hari_aktif: [],
      arah: "BEBAS",
    });
    expect(res.success).toBe(false);
  });

  it("rejects invalid juz range where start_juz > end_juz or only one bound set", () => {
    const inverted = targetSchema.safeParse({
      nama_target: "Target Terbalik",
      id_kategori: 1,
      tipe: "MINGGUAN",
      nilai_target: 1,
      satuan: "JUZ",
      start_juz: 20,
      end_juz: 10,
    });
    expect(inverted.success).toBe(false);

    const half = targetSchema.safeParse({
      nama_target: "Target Setengah",
      id_kategori: 1,
      tipe: "MINGGUAN",
      nilai_target: 1,
      satuan: "JUZ",
      start_juz: 5,
      end_juz: null,
    });
    expect(half.success).toBe(false);
  });
});
