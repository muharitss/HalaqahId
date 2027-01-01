import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { postMock, getMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
  getMock: vi.fn(),
}));

vi.mock("@/lib/axiosClient", () => ({
  default: {
    post: postMock,
    get: getMock,
  },
}));

import { setoranService } from "../api/services/setoranService";
import { isOfflineOrNetworkError } from "../api/mutations/useUpdateSetoran";
import { buildDefaultRubrikScores } from "../modules/form/utils/rubrikDefaults";
import { resolveCheckSetoranResult } from "../hooks/useSmartSetoranMode";
import {
  computeContinueFromLast,
  extractAiEvaluationMistakes,
} from "../utils/workspaceHelpers";
import {
  compareMushafWordPosition,
  isMushafWordInSelection,
  hitungTotalBarisPresisi,
} from "@/utils/mushafUtils";
import { getTodayString } from "../modules/form/constants/form.constants";
import { buildPayload } from "../modules/form/hooks/usePayloadBuilder";
import type { RubrikKriteria } from "@/features/rubrik/types";
import type { SetoranRecord } from "../types";

const makeKriteria = (
  id_kriteria: number,
  skala_min: number,
  skala_max: number,
  nama = `K${id_kriteria}`,
): RubrikKriteria => ({
  id_kriteria,
  id_rubrik: 1,
  nama,
  bobot: 50,
  skala_min,
  skala_max,
  urutan: id_kriteria,
});

const makeSetoran = (overrides: Partial<SetoranRecord> = {}): SetoranRecord => ({
  id_setoran: 1,
  id_santri: 10,
  tanggal_setoran: "2026-04-10",
  juz: 1,
  surat: "Al-Fatihah",
  ayat: "1-7",
  id_kategori: 2,
  taqwim: 0,
  keterangan: "",
  nilai: 100,
  ...overrides,
});

describe("setoran audit fixes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("[A] uploadAudioBlob", () => {
    it("calls POST /murajaah/audio-presign and PUTs blob to object storage", async () => {
      postMock.mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            uploadUrl: "https://storage.example/put-url",
            storageKey: "audio/tenant-1/rec-1.webm",
          },
        },
      });
      const fetchMock = vi.fn().mockResolvedValueOnce({ ok: true, status: 200 });
      vi.stubGlobal("fetch", fetchMock);

      const blob = new Blob(["audio-bytes"], { type: "audio/webm;codecs=opus" });
      const result = await setoranService.uploadAudioBlob(blob, "rec-1.webm", 12.6);

      expect(postMock).toHaveBeenCalledTimes(1);
      expect(postMock).toHaveBeenCalledWith("/murajaah/audio-presign", {
        file_name: "rec-1.webm",
        content_type: "audio/webm",
      });
      expect(fetchMock).toHaveBeenCalledWith("https://storage.example/put-url", {
        method: "PUT",
        headers: { "Content-Type": "audio/webm" },
        body: blob,
      });
      expect(result).toEqual({
        storage_key: "audio/tenant-1/rec-1.webm",
        mime_type: "audio/webm",
        duration_sec: 13,
      });
    });
  });

  describe("[C.4] isOfflineOrNetworkError", () => {
    it("detects navigator offline, network, timeout, OFFLINE_MODE, and ERR_NETWORK", () => {
      vi.stubGlobal("navigator", { onLine: true });
      expect(isOfflineOrNetworkError(new Error("Network Error"))).toBe(true);
      expect(isOfflineOrNetworkError(new Error("Failed to fetch"))).toBe(true);
      expect(isOfflineOrNetworkError(new Error("timeout of 10000ms exceeded"))).toBe(true);
      expect(isOfflineOrNetworkError(new Error("OFFLINE_MODE"))).toBe(true);
      expect(isOfflineOrNetworkError(new Error("ERR_NETWORK"))).toBe(true);
      expect(isOfflineOrNetworkError(new Error("Request failed with status code 400"))).toBe(false);

      vi.stubGlobal("navigator", { onLine: false });
      expect(isOfflineOrNetworkError(new Error("Any error"))).toBe(true);
    });
  });

  describe("[D.1 & D.2] buildDefaultRubrikScores", () => {
    const oldKriteria = [makeKriteria(1, 1, 5), makeKriteria(2, 1, 5)];
    const newKriteria = [makeKriteria(10, 60, 100), makeKriteria(11, 1, 4)];

    it("sets every criterion to skala_min on fresh reset (preserveExisting = false)", () => {
      expect(buildDefaultRubrikScores(oldKriteria, { 1: 4, 2: 5 }, false)).toEqual({
        1: 1,
        2: 1,
      });
    });

    it("drops old criterion IDs and initializes new ones to skala_min when switching categories", () => {
      expect(buildDefaultRubrikScores(newKriteria, { 1: 4, 2: 5 }, true)).toEqual({
        10: 60,
        11: 1,
      });
    });

    it("preserves valid scores and replaces out-of-range or missing ones with skala_min", () => {
      expect(
        buildDefaultRubrikScores(
          newKriteria,
          { 10: 85, 11: 999 },
          true,
        ),
      ).toEqual({
        10: 85,
        11: 1,
      });
    });

    it("returns an empty object when criteria list is empty", () => {
      expect(buildDefaultRubrikScores([], { 1: 4 }, true)).toEqual({});
    });
  });

  describe("[I - FE] checkSetoran optional id_sesi and multi-juz resolution", () => {
    it("omits id_sesi from GET /setoran/check params when not provided", async () => {
      getMock.mockResolvedValueOnce({
        data: { success: true, data: { exists: false, setoran: null } },
      });

      await setoranService.checkSetoran({
        id_santri: 10,
        tanggal: "2026-04-10",
        id_kategori: 2,
      });

      expect(getMock).toHaveBeenCalledWith("/setoran/check", {
        params: {
          id_santri: 10,
          tanggal: "2026-04-10",
          id_kategori: 2,
        },
        signal: undefined,
      });
    });

    it("resolves exists: false and single-juz exists: true responses", () => {
      expect(resolveCheckSetoranResult({ exists: false, setoran: null })).toEqual({
        mode: "create",
        recordId: null,
        existingData: null,
        existingRecords: [],
        isMultiJuz: false,
        multiJuzCount: 0,
      });

      const single = makeSetoran({ id_setoran: 42, juz: 30 });
      expect(resolveCheckSetoranResult({ exists: true, setoran: single })).toEqual({
        mode: "edit",
        recordId: 42,
        existingData: single,
        existingRecords: [single],
        isMultiJuz: false,
        multiJuzCount: 1,
      });
    });

    it("resolves multi-juz responses across segments/setorans/setoran_list/records and flags", () => {
      const seg1 = makeSetoran({ id_setoran: 101, juz: 1 });
      const seg2 = makeSetoran({ id_setoran: 102, juz: 2 });

      expect(
        resolveCheckSetoranResult({
          exists: true,
          setoran: null,
          segments: [seg1, seg2],
        }),
      ).toEqual({
        mode: "edit",
        recordId: 101,
        existingData: seg1,
        existingRecords: [seg1, seg2],
        isMultiJuz: true,
        multiJuzCount: 2,
      });

      expect(
        resolveCheckSetoranResult({
          exists: true,
          setoran: seg1,
          setorans: [seg1, seg2],
        }).isMultiJuz,
      ).toBe(true);

      expect(
        resolveCheckSetoranResult({
          exists: true,
          setoran: seg1,
          setoran_list: [seg1, seg2],
        }).multiJuzCount,
      ).toBe(2);

      expect(
        resolveCheckSetoranResult({
          exists: true,
          setoran: seg1,
          records: [seg1, seg2],
        }).recordId,
      ).toBe(101);

      expect(
        resolveCheckSetoranResult({
          exists: true,
          setoran: seg1,
          is_multi_juz: true,
          total_segments: 3,
        }),
      ).toEqual({
        mode: "edit",
        recordId: 101,
        existingData: seg1,
        existingRecords: [seg1],
        isMultiJuz: true,
        multiJuzCount: 3,
      });
    });
  });

  describe("[J - FE] cross-page partial-ayah word comparison and selection", () => {
    it("compares word positions safely even when word.position resets on the next page", () => {
      const endOfPage48 = {
        surahNumber: 2,
        ayahNumber: 282,
        page: 48,
        line: 15,
        position: 120,
      };
      const startOfPage49 = {
        surahNumber: 2,
        ayahNumber: 282,
        page: 49,
        line: 1,
        position: 2,
      };

      expect(compareMushafWordPosition(startOfPage49, endOfPage48)).toBeGreaterThan(0);
      expect(compareMushafWordPosition(endOfPage48, startOfPage49)).toBeLessThan(0);

      const selection = {
        startSurahNumber: 2,
        startAyah: 282,
        endSurahNumber: 2,
        endAyah: 282,
        startPage: 48,
        startLine: 14,
        endPage: 49,
        endLine: 2,
        isPartialAyah: true,
        startWordPosition: 100,
        endWordPosition: 5,
      };

      expect(
        isMushafWordInSelection(
          { surah_number: 2, ayah_number: 282, line_number: 15, position: 110 },
          selection,
          48,
        ),
      ).toBe(true);
      expect(
        isMushafWordInSelection(
          { surah_number: 2, ayah_number: 282, line_number: 14, position: 90 },
          selection,
          48,
        ),
      ).toBe(false);
      expect(
        isMushafWordInSelection(
          { surah_number: 2, ayah_number: 282, line_number: 1, position: 3 },
          selection,
          49,
        ),
      ).toBe(true);
      expect(
        isMushafWordInSelection(
          { surah_number: 2, ayah_number: 282, line_number: 2, position: 10 },
          selection,
          49,
        ),
      ).toBe(false);
    });

    it("hitungTotalBarisPresisi calculates same-page partial lines with compareMushafWordPosition", () => {
      const words = [
        { line_number: 1, char_type_name: "word", position: 1, surah_number: 2, ayah_number: 255 },
        { line_number: 1, char_type_name: "word", position: 2, surah_number: 2, ayah_number: 255 },
        { line_number: 2, char_type_name: "word", position: 3, surah_number: 2, ayah_number: 255 },
        { line_number: 2, char_type_name: "word", position: 4, surah_number: 2, ayah_number: 255 },
      ];
      expect(
        hitungTotalBarisPresisi(
          {
            startPage: 42,
            startLine: 1,
            endPage: 42,
            endLine: 2,
            startSurahNumber: 2,
            startAyah: 255,
            endSurahNumber: 2,
            endAyah: 255,
            startWordPosition: 1,
            endWordPosition: 4,
            isPartialAyah: true,
          },
          words,
        ),
      ).toBe(2);
    });
  });

  describe("[K.2] extractAiEvaluationMistakes", () => {
    it("extracts auto-detected omitted/substituted findings and deduplicates manual tags", () => {
      const passage = {
        startSurahNumber: 112,
        startSurahName: "Al-Ikhlas",
        startAyah: 1,
      };
      const result = extractAiEvaluationMistakes(
        {
          findings: [
            {
              status: "omitted",
              canonical: "أَحَدٌ",
              ayahRef: { surahNumber: 112, surahName: "Al-Ikhlas", numberInSurah: 1 },
            },
            {
              status: "substituted",
              canonical: "الصَّمَدُ",
              ayahRef: { surahNumber: 112, surahName: "Al-Ikhlas", numberInSurah: 2 },
            },
            {
              status: "matched",
              canonical: "يَلِدْ",
              manualTag: "tajwid",
              ayahRef: { surahNumber: 112, surahName: "Al-Ikhlas", numberInSurah: 3 },
            },
            {
              status: "substituted",
              canonical: "يُولَدْ",
              ayahRef: { surahNumber: 112, surahName: "Al-Ikhlas", numberInSurah: 2 },
            },
          ],
        },
        {
          "112:3:1": "tajwid",
          "112:4:0": "makhraj",
        },
        passage,
      );

      expect(result).toHaveLength(4);
      expect(result[0]).toMatchObject({
        nomor_ayat: 1,
        jenis_kesalahan: "LUPA",
        surah_name: "Al-Ikhlas",
      });
      expect(result[0].catatan).toContain("kata terlewat");
      expect(result[1]).toMatchObject({
        nomor_ayat: 2,
        jenis_kesalahan: "LUPA",
      });
      expect(result[1].catatan).toContain("kata tertukar");
      expect(result[2]).toMatchObject({
        nomor_ayat: 3,
        jenis_kesalahan: "TAJWID",
      });
      expect(result[3]).toMatchObject({
        nomor_ayat: 4,
        jenis_kesalahan: "MAKHRAJ",
      });
    });
  });

  describe("[K.3] computeContinueFromLast MUNDUR direction", () => {
    it("rolls back to previous surah when finishing An-Nas", () => {
      const res = computeContinueFromLast(
        {
          id_setoran: 1,
          id_kategori: 1,
          start_surat_id: 114,
          start_ayat: 1,
          end_surat_id: 114,
          end_ayat: 6,
          start_page: 604,
          end_page: 604,
        },
        "MUNDUR",
      );
      expect(res).toMatchObject({
        surat_mulai: "Al-Falaq",
        ayat_mulai: 1,
        surat_selesai: "Al-Falaq",
        ayat_selesai: 1,
        juz: 30,
      });
    });

    it("steps backwards within same surah when partial range starts after ayat 1", () => {
      const res = computeContinueFromLast(
        {
          id_setoran: 2,
          id_kategori: 1,
          start_surat_id: 78,
          start_ayat: 21,
          end_surat_id: 78,
          end_ayat: 40,
          start_page: 583,
          end_page: 583,
        },
        "MUNDUR",
      );
      expect(res).toMatchObject({
        surat_mulai: "An-Naba'",
        ayat_mulai: 20,
        surat_selesai: "An-Naba'",
        ayat_selesai: 20,
      });
    });

    it("continues forward within same surah when started at ayat 1 and unfinished", () => {
      const res = computeContinueFromLast(
        {
          id_setoran: 3,
          id_kategori: 1,
          start_surat_id: 78,
          start_ayat: 1,
          end_surat_id: 78,
          end_ayat: 20,
          start_page: 582,
          end_page: 582,
        },
        "MUNDUR",
      );
      expect(res).toMatchObject({
        surat_mulai: "An-Naba'",
        ayat_mulai: 21,
        surat_selesai: "An-Naba'",
        ayat_selesai: 21,
      });
    });

    it("clamps at Al-Fatihah ayat 1 when finished in MUNDUR mode", () => {
      const res = computeContinueFromLast(
        {
          id_setoran: 4,
          id_kategori: 1,
          start_surat_id: 1,
          start_ayat: 1,
          end_surat_id: 1,
          end_ayat: 7,
          start_page: 1,
          end_page: 1,
        },
        "MUNDUR",
      );
      expect(res).toMatchObject({
        surat_mulai: "Al-Fatihah",
        ayat_mulai: 1,
        surat_selesai: "Al-Fatihah",
        ayat_selesai: 1,
      });
    });
  });

  describe("[L.1] getTodayString timezone handling", () => {
    it("formats date using school timezone and falls back safely to Asia/Jakarta", () => {
      const instant = new Date("2026-04-10T16:30:00.000Z"); // 23:30 WIB, 01:30 WIT (+9)
      expect(getTodayString("Asia/Jakarta", instant)).toBe("2026-04-10");
      expect(getTodayString("Asia/Jayapura", instant)).toBe("2026-04-11");
      expect(getTodayString("", instant)).toBe("2026-04-10");
      expect(getTodayString("Invalid/Timezone", instant)).toBe("2026-04-10");
    });
  });

  describe("[L.2] buildPayload auto-swap alignment", () => {
    it("swaps surat, ayat, and recalculated juz when range crosses surahs in reverse", () => {
      const payload = buildPayload(
        {
          id_santri: 1,
          id_kategori: 2,
          tanggal_setoran: "2026-04-10",
          juz: 1,
          surat_mulai: "Al-Baqarah",
          ayat_mulai: 10,
          surat_selesai: "Al-Fatihah",
          ayat_selesai: 1,
          taqwim: 0,
        } as any,
        null,
        false,
      );
      expect(payload.start_surat_id).toBe(1);
      expect(payload.start_ayat).toBe(1);
      expect(payload.end_surat_id).toBe(2);
      expect(payload.end_ayat).toBe(10);
      expect(payload.surat).toBe("Al-Fatihah - Al-Baqarah");
      expect(payload.ayat).toBe("1-10");
      expect(payload.juz).toBe(1);
    });

    it("keeps single surah name and swaps ayat when reversed within same surah", () => {
      const payload = buildPayload(
        {
          id_santri: 1,
          id_kategori: 2,
          tanggal_setoran: "2026-04-10",
          juz: 1,
          surat_mulai: "Al-Baqarah",
          ayat_mulai: 20,
          surat_selesai: "Al-Baqarah",
          ayat_selesai: 5,
          taqwim: 0,
        } as any,
        null,
        false,
      );
      expect(payload.surat).toBe("Al-Baqarah");
      expect(payload.ayat).toBe("5-20");
      expect(payload.start_ayat).toBe(5);
      expect(payload.end_ayat).toBe(20);
    });
  });
});
