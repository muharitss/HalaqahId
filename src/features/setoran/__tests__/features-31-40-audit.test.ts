import { describe, it, expect, vi } from "vitest";
import { surahNameToNumber, surahNumberToName, hitungTotalBaris } from "@/utils/mushafUtils";
import { extractDateOnly, formatDateOnlyId, getLocalDateStr } from "@/features/akademik/utils/date";
import { rubrikFormSchema } from "@/features/rubrik/modules/rubrik-form/validation/rubrik.schema";

vi.mock("@/features/setoran/api/services/setoranService", () => ({ setoranService: {} }));
vi.mock("@/features/halaqah/api/halaqahManagementService", () => ({ halaqahManagementService: {} }));
vi.mock("@/features/santri", () => ({ santriService: {} }));
vi.mock("@/features/shared", () => ({ absensiService: {} }));

import { laporanService } from "@/features/setoran/api/laporanService";

describe("Features 31-40 audit regressions", () => {
  it("mushafUtils resolves surah names case-insensitively and computes lines across pages", () => {
    expect(surahNumberToName(1)).toBe("Al-Fatihah");
    expect(surahNumberToName(114)).toBe("An-Nas");
    expect(surahNameToNumber("  al-baqarah ")).toBe(2);
    expect(surahNameToNumber("AN-NAS")).toBe(114);
    expect(surahNameToNumber("Unknown")).toBeNull();
    expect(hitungTotalBaris(3, 13, 4, 2)).toBe(5);
    expect(hitungTotalBaris(3, 1, 3, 3)).toBe(3);
  });

  it("laporanService.getSummaryStats returns null rataRataTaqwim when empty/null and deduplicates by id_santri", () => {
    const grouped: any = {
      "Halaqah A": {
        santriGroup: {
          "10": {
            id_santri: 10,
            nama: "Ahmad",
            setoran: [
              { id_santri: 10, taqwim: null, kategori: { nama_kategori: "Ziyadah" } },
            ],
          },
        },
      },
      "Halaqah B": {
        santriGroup: {
          "10": {
            id_santri: 10,
            nama: "Ahmad",
            setoran: [
              { id_santri: 10, taqwim: undefined, kategori: { nama_kategori: "Murajaah" } },
            ],
          },
        },
      },
    };

    const stats = laporanService.getSummaryStats(grouped, "all", "Mei 2026");
    expect(stats.totalSetoran).toBe(2);
    expect(stats.totalSantriAktif).toBe(1);
    expect(stats.rataRataTaqwim).toBeNull();
    expect(stats.distribusiKategori).toEqual({ ZIYADAH: 1, MURAJAAH: 1 });
  });

  it("akademik date utils preserve local YYYY-MM-DD and format ISO UTC without timezone drift", () => {
    const d = new Date(2026, 2, 19, 0, 30, 0);
    expect(getLocalDateStr(d)).toBe("2026-03-19");
    expect(extractDateOnly("2026-03-19T00:00:00.000Z")).toBe("2026-03-19");
    expect(formatDateOnlyId("2026-03-19T00:00:00.000Z")).toContain("19");
    expect(formatDateOnlyId("2026-03-19T00:00:00.000Z")).toContain("2026");
  });

  it("rubrikFormSchema accepts floating-point totals summing to 100 and rejects bobot <= 0", () => {
    const ok = rubrikFormSchema.safeParse({
      nama: "Rubrik Tahfidz",
      tipe: "SETORAN",
      is_default: false,
      kriteria: [
        { nama: "A", bobot: 10.1, skala_min: 1, skala_max: 4 },
        { nama: "B", bobot: 20.2, skala_min: 1, skala_max: 4 },
        { nama: "C", bobot: 69.7, skala_min: 1, skala_max: 4 },
      ],
    });
    expect(ok.success).toBe(true);

    const zero = rubrikFormSchema.safeParse({
      nama: "Rubrik Zero",
      tipe: "SETORAN",
      is_default: false,
      kriteria: [
        { nama: "A", bobot: 0, skala_min: 1, skala_max: 4 },
        { nama: "B", bobot: 100, skala_min: 1, skala_max: 4 },
      ],
    });
    expect(zero.success).toBe(false);
  });
});
