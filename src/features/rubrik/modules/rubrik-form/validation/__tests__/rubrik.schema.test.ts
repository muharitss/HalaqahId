import { describe, it, expect } from "vitest";
import { rubrikFormSchema } from "../rubrik.schema";

describe("rubrikFormSchema", () => {
  it("accepts a valid rubric whose criteria weights sum to 100%", () => {
    const res = rubrikFormSchema.safeParse({
      nama: "Rubrik Ziyadah Standar",
      tipe: "SETORAN",
      is_default: true,
      kriteria: [
        { nama: "Tajwid", bobot: 40, skala_min: 1, skala_max: 4, urutan: 1 },
        { nama: "Kelancaran", bobot: 40, skala_min: 1, skala_max: 4, urutan: 2 },
        { nama: "Adab", bobot: 20, skala_min: 1, skala_max: 4, urutan: 3 },
      ],
    });
    expect(res.success).toBe(true);
  });

  it("rejects when total weight is not 100%", () => {
    const res = rubrikFormSchema.safeParse({
      nama: "Rubrik Tidak Seimbang",
      tipe: "UJIAN",
      is_default: false,
      kriteria: [
        { nama: "Tajwid", bobot: 50, skala_min: 1, skala_max: 4 },
        { nama: "Kelancaran", bobot: 30, skala_min: 1, skala_max: 4 },
      ],
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0].path).toContain("kriteria");
    }
  });

  it("rejects when skala_max is not greater than skala_min", () => {
    const res = rubrikFormSchema.safeParse({
      nama: "Rubrik Skala Salah",
      tipe: "SETORAN",
      is_default: false,
      kriteria: [{ nama: "Tajwid", bobot: 100, skala_min: 5, skala_max: 5 }],
    });
    expect(res.success).toBe(false);
  });
});
