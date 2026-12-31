import { describe, it, expect } from "vitest";
import {
  getSurahJuzList,
  filterSurahsByJuzAndStatus,
  buildClientJuzBreakdown,
  formatKhatamDuration,
  buildShareableProgressSummary,
} from "../utils/quranJuzMap";
import type { SurahProgressItem, ProgressSummaryData } from "../types";

const mkSurah = (
  id_surat: number,
  nama_latin: string,
  status: SurahProgressItem["status"],
  persentase: number,
  juz_list?: number[]
): SurahProgressItem => ({
  id_surat,
  nama_surat: nama_latin,
  nama_latin,
  jumlah_ayat: 10,
  tempat_turun: "Mekah",
  arti: "",
  status,
  persentase,
  ayat_terakhir: null,
  halaman_terakhir: null,
  total_pengulangan: 0,
  last_setoran: null,
  last_murajaah: null,
  updated_at: null,
  juz_list,
});

describe("Progress 30 Juz & Khatam Projection Helpers (Frontend)", () => {
  it("getSurahJuzList covers all 114 surahs accurately", () => {
    expect(getSurahJuzList(1)).toEqual([1]);
    expect(getSurahJuzList(2)).toEqual([1, 2, 3]);
    expect(getSurahJuzList(78)).toEqual([30]);
    expect(getSurahJuzList(114)).toEqual([30]);
  });

  it("filterSurahsByJuzAndStatus filters by juz, status (incl. TUNTAS), and search", () => {
    const items = [
      mkSurah(1, "Al-Fatihah", "LANCAR", 100),
      mkSurah(2, "Al-Baqarah", "PROSES", 40),
      mkSurah(78, "An-Naba", "SELESAI", 100),
      mkSurah(79, "An-Naziat", "LANCAR", 100),
      mkSurah(80, "Abasa", "BELUM", 0),
    ];

    expect(filterSurahsByJuzAndStatus(items, { juz: 30 }).map((s) => s.id_surat)).toEqual([78, 79, 80]);
    expect(filterSurahsByJuzAndStatus(items, { juz: 30, status: "TUNTAS" }).map((s) => s.id_surat)).toEqual([78, 79]);
    expect(filterSurahsByJuzAndStatus(items, { juz: 30, search: "abasa" }).map((s) => s.id_surat)).toEqual([80]);
    expect(filterSurahsByJuzAndStatus(items, { juz: 1 }).map((s) => s.id_surat)).toEqual([1, 2]);
  });

  it("buildClientJuzBreakdown returns 30 Juz items with accurate statuses", () => {
    const items = [
      mkSurah(78, "An-Naba", "SELESAI", 100),
      mkSurah(79, "An-Naziat", "PROSES", 50),
    ];
    const bd = buildClientJuzBreakdown(items, [1]);
    expect(bd).toHaveLength(30);
    expect(bd[0].status).toBe("SELESAI");
    expect(bd[0].persentase).toBe(100);
    expect(bd[1].status).toBe("BELUM");
    expect(bd[29].status).toBe("PROSES");
    expect(bd[29].total_surat_selesai).toBe(1);
    expect(bd[29].total_surat_proses).toBe(1);
  });

  it("formatKhatamDuration formats days into calm Indonesian duration strings", () => {
    expect(formatKhatamDuration(0)).toBe("Sudah khatam");
    expect(formatKhatamDuration(20)).toBe("20 hari");
    expect(formatKhatamDuration(75)).toBe("2 bulan 15 hari");
    expect(formatKhatamDuration(400)).toBe("1 tahun 1 bulan");
    expect(formatKhatamDuration(null)).toBe("—");
  });

  it("buildShareableProgressSummary builds clean readable summary text", () => {
    const summary: ProgressSummaryData = {
      santri: { id_santri: 1, nama_santri: "Ahmad Fauzi", halaqah: "Halaqah Abu Bakar" },
      summary: {
        total_surat_selesai: 40,
        total_surat_lancar: 30,
        total_surat_proses: 3,
        total_surat_belum: 71,
        total_juz_selesai: 5,
        daftar_juz_selesai: [1, 2, 3, 29, 30],
        total_halaman_selesai: 104,
        total_ayat_selesai: 950,
        persentase_keseluruhan: 15.23,
        last_setoran: "2026-12-30T00:00:00Z",
        last_murajaah: null,
        proyeksi_khatam: {
          status: "PROYEKSI_TERSEDIA",
          sumber: "SNAPSHOT",
          sisa_halaman: 500,
          halaman_per_hari: 2,
          halaman_per_pekan: 14,
          estimasi_hari: 250,
          estimasi_tanggal_khatam: "2027-09-07",
        },
      },
    };

    const text = buildShareableProgressSummary(summary, "PP Al-Hikmah");
    expect(text).toContain("PP Al-Hikmah");
    expect(text).toContain("Ahmad Fauzi");
    expect(text).toContain("5 / 30 Juz");
    expect(text).toContain("15.23%");
    expect(text).toContain("14 hal/pekan");
    expect(text).toContain("2027-09-07");
  });
});
