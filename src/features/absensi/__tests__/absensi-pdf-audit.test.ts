import { describe, it, expect } from "vitest";
import { buildAbsensiPdfData, sanitizePdfFilenameSegment } from "../hooks/useAbsensiPdf";

describe("absensi PDF audit fixes", () => {
  it("returns null persentase for santri with 0 records and excludes them from average", () => {
    const santriList = [
      { id_santri: 1, nama_santri: "Ahmad", id_halaqah: 10, halaqah: { name_halaqah: "Halaqah A" } },
      { id_santri: 2, nama_santri: "Budi", id_halaqah: 10, halaqah: { name_halaqah: "Halaqah A" } },
    ] as any;
    const filteredSesiList = [{ id_sesi: 1, nama_sesi: "Pagi", halaqahs: [{ id_halaqah: 10 }] }] as any;
    const monthlyData = [
      {
        tanggal: "2026-04-01",
        data: [
          { id_santri: 1, id_sesi: 1, status: "HADIR" },
          { id_santri: 1, id_sesi: 1, status: "ALFA" },
        ],
      },
    ] as any;

    const { rows, stats } = buildAbsensiPdfData({ santriList, monthlyData, filteredSesiList });

    expect(rows[0].persentase).toBe(50);
    expect(rows[1].persentase).toBeNull();
    expect(stats.rataRataKehadiran).toBe(50);
    expect(stats.totalHadir).toBe(1);
    expect(stats.totalAlfa).toBe(1);
  });

  it("returns rataRataKehadiran = 0 when no santri has attendance records", () => {
    const santriList = [{ id_santri: 1, nama_santri: "Ahmad", id_halaqah: 10 }] as any;
    const { rows, stats } = buildAbsensiPdfData({
      santriList,
      monthlyData: [],
      filteredSesiList: [],
    });

    expect(rows[0].persentase).toBeNull();
    expect(stats.rataRataKehadiran).toBe(0);
  });

  it("counts multiple records in fallback sesiId=0 mode without dropping duplicates on same day", () => {
    const santriList = [{ id_santri: 1, nama_santri: "Ahmad", id_halaqah: 10 }] as any;
    const monthlyData = [
      {
        tanggal: "2026-04-01",
        data: [
          { id_santri: 1, id_sesi: 1, status: "HADIR" },
          { id_santri: 1, id_sesi: 2, status: "SAKIT" },
        ],
      },
    ] as any;

    const { rows, stats } = buildAbsensiPdfData({
      santriList,
      monthlyData,
      filteredSesiList: [],
    });

    expect(rows[0].hadir).toBe(1);
    expect(rows[0].sakit).toBe(1);
    expect(rows[0].persentase).toBe(50);
    expect(stats.rataRataKehadiran).toBe(50);
  });

  it("sanitizes PDF filename segments safely", () => {
    expect(sanitizePdfFilenameSegment("Halaqah Umar / Kelas 1!")).toBe("halaqah-umar-kelas-1");
    expect(sanitizePdfFilenameSegment("  April 2026  ")).toBe("april-2026");
  });
});
