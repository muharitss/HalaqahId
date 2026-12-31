import { describe, it, expect, vi, beforeEach } from "vitest";

const axiosGet = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: axiosGet,
  },
}));

import {
  buildDisplaySlides,
  getNextSlideIndex,
  getDisplayConnectionState,
  formatRelativeSyncTime,
  getInitials,
  getRelativeBarPercent,
} from "../utils/displayRotation";
import { displayService } from "../api/services/displayService";

describe("Public TV Display Kiosk Helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("buildDisplaySlides builds highlights, chunked halaqah slides (max 12), and setoran slide", () => {
    const santriList = Array.from({ length: 15 }, (_, i) => ({
      id_santri: i + 1,
      nama_santri: `Santri ${i + 1}`,
      nama_halaqah: "Halaqah Abu Bakar",
    }));

    const slides = buildDisplaySlides({
      highlights: {
        sekolah: { nama_sekolah: "PP Al-Amin" },
        periode: { bulan: 12, tahun: 2026 },
        ringkasan_bulan_ini: {
          total_setoran_bulan_ini: 20,
          total_santri_aktif_setor: 10,
          total_juz_baru_bulan_ini: 2,
        },
        santri_paling_konsisten: [
          { id_santri: 1, nama_santri: "Santri 1", nama_halaqah: "Halaqah Abu Bakar", hari_aktif: 10, total_setoran: 12 },
        ],
        capaian_juz_baru: [],
      },
      halaqahList: [
        { id_halaqah: 1, nama_halaqah: "Halaqah Abu Bakar", nama_muhafiz: "Ust. Hasan", jumlah_santri: 15 },
      ],
      santriList,
      setoranList: [
        { id_setoran: 1, nama_santri: "Santri 1", nama_halaqah: "Halaqah Abu Bakar", surat: "Al-Mulk", ayat: "1-10", juz: 29, kategori: "ZIYADAH", tanggal: "2026-12-10T01:00:00Z" },
      ],
    });

    expect(slides.map((s) => s.type)).toEqual(["highlights", "halaqah", "halaqah", "setoran"]);
    const firstHalaqah = slides[1];
    const secondHalaqah = slides[2];
    if (firstHalaqah.type === "halaqah" && secondHalaqah.type === "halaqah") {
      expect(firstHalaqah.santri).toHaveLength(12);
      expect(firstHalaqah.page).toBe(1);
      expect(firstHalaqah.totalPages).toBe(2);
      expect(secondHalaqah.santri).toHaveLength(3);
      expect(secondHalaqah.muhafiz).toBe("Ust. Hasan");
    }
  });

  it("buildDisplaySlides handles empty datasets gracefully without crashing", () => {
    expect(buildDisplaySlides({ highlights: null, halaqahList: [], santriList: [], setoranList: [] })).toEqual([]);
  });

  it("getNextSlideIndex wraps cleanly forward and backward and handles empty total", () => {
    expect(getNextSlideIndex(0, 0, 1)).toBe(0);
    expect(getNextSlideIndex(2, 3, 1)).toBe(0);
    expect(getNextSlideIndex(0, 3, -1)).toBe(2);
    expect(getNextSlideIndex(1, 3, 1)).toBe(2);
  });

  it("getDisplayConnectionState preserves stale cached data states calmly", () => {
    expect(
      getDisplayConnectionState({ isOnline: false, isFetching: false, isError: false, hasData: true })
    ).toBe("offline_stale");
    expect(
      getDisplayConnectionState({ isOnline: true, isFetching: false, isError: true, hasData: true })
    ).toBe("degraded_stale");
    expect(
      getDisplayConnectionState({ isOnline: true, isFetching: true, isError: false, hasData: true })
    ).toBe("syncing");
    expect(
      getDisplayConnectionState({ isOnline: true, isFetching: false, isError: false, hasData: true })
    ).toBe("connected");
    expect(
      getDisplayConnectionState({ isOnline: true, isFetching: false, isError: true, hasData: false })
    ).toBe("error");
  });

  it("formatRelativeSyncTime formats sync timestamps cleanly", () => {
    const ts = new Date("2026-12-31T08:05:00");
    expect(formatRelativeSyncTime(ts.getTime())).toMatch(/\d{2}:\d{2}/);
    expect(formatRelativeSyncTime(0)).toBe("—");
  });

  it("displayService.getHighlights calls /display/:slug/highlights with x-display-token header", async () => {
    axiosGet.mockResolvedValueOnce({ data: { data: { sekolah: { nama_sekolah: "PP" } } } });
    const res = await displayService.getHighlights("pp-al-amin", "tok-123");
    expect(axiosGet).toHaveBeenCalledWith("/display/pp-al-amin/highlights", {
      headers: { "x-display-token": "tok-123" },
    });
    expect(res.sekolah.nama_sekolah).toBe("PP");
  });

  it("getInitials returns 2-letter uppercase monograms with safe fallback", () => {
    expect(getInitials("Pesantren Darul Ilmi")).toBe("PD");
    expect(getInitials("Ahmad")).toBe("AH");
    expect(getInitials("  ")).toBe("H");
  });

  it("getRelativeBarPercent clamps ratio cleanly to 0-100", () => {
    expect(getRelativeBarPercent(24, 26)).toBe(92);
    expect(getRelativeBarPercent(30, 20)).toBe(100);
    expect(getRelativeBarPercent(5, 0)).toBe(0);
    expect(getRelativeBarPercent(-3, 10)).toBe(0);
  });
});
