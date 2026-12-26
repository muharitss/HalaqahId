import { describe, it, expect } from "vitest";
import { normalizeMuhafiz } from "../api/services/muhafizService";
import {
  getRecentMonthOptions,
  buildRekapStatusMap,
} from "../modules/absensi-asatidz/components/RekapAbsensiAsatidz";

describe("Features 18 & 19 — Muhafiz Normalization & Absensi Rekap", () => {
  it("normalizeMuhafiz merges active non-expired halaqah_muhafiz (PENDAMPING/PENGGANTI) with legacy halaqah", () => {
    const future = new Date(Date.now() + 86400 * 1000 * 30).toISOString();
    const past = new Date(Date.now() - 86400 * 1000 * 5).toISOString();

    const normalized = normalizeMuhafiz({
      id_user: 10,
      name: "Ustadz Ahmad",
      email: "ahmad@test.com",
      halaqah: [],
      halaqah_muhafiz: [
        {
          peran: "PENDAMPING",
          tanggal_selesai: future,
          halaqah: {
            id_halaqah: 5,
            name_halaqah: "Halaqah Subuh",
            halaqah_sesi: [{ id_sesi: 1 }],
          },
        },
        {
          peran: "PENGGANTI",
          tanggal_selesai: past,
          halaqah: {
            id_halaqah: 6,
            name_halaqah: "Halaqah Kedaluwarsa",
            halaqah_sesi: [{ id_sesi: 2 }],
          },
        },
      ],
    });

    expect(normalized.halaqah).not.toBeNull();
    expect(normalized.halaqah?.id_halaqah).toBe(5);
    expect(normalized.halaqah?.name_halaqah).toBe("Halaqah Subuh");
    expect(normalized.halaqah?.halaqah_sesi).toEqual([{ id_sesi: 1 }]);
  });

  it("getRecentMonthOptions does not skip February on March 31", () => {
    const march31 = new Date(2026, 2, 31); // March 31, 2026
    const options = getRecentMonthOptions(3, march31);

    expect(options.map((o) => o.value)).toEqual(["2026-03", "2026-02", "2026-01"]);
  });

  it("buildRekapStatusMap indexes null id_sesi separately so it is never multiplied across sesi", () => {
    const map = buildRekapStatusMap([
      {
        tanggal: "2026-06-24",
        data: [
          {
            id_absensi: 1,
            id_user: 10,
            id_sesi: null,
            nama_asatidz: "Ustadz Ahmad",
            status: "HADIR",
            keterangan: null,
          },
        ],
      },
    ]);

    expect(map.get("10|2026-06-24|null")?.status).toBe("HADIR");
    expect(map.get("10|2026-06-24|1")).toBeUndefined();
    expect(map.get("10|2026-06-24|2")).toBeUndefined();
  });
});
