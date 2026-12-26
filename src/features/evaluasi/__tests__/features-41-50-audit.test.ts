import { describe, it, expect, vi, beforeEach } from "vitest";
import { validateFormulaSyntax } from "@/features/settings/modules/ujian/utils/evaluateFormula";
import { targetSchema } from "@/features/settings/modules/target/validation/target.schema";
import {
  HARI_LABELS_SHORT,
  parseHariAktif,
  formatHariAktif,
} from "@/types/domain/target";

const axiosGet = vi.hoisted(() => vi.fn());
const axiosPost = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: axiosGet,
    post: axiosPost,
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import { evaluasiService } from "../api/evaluasiService";

describe("Audit Fixes — Features 41–50 (Frontend)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("validateFormulaSyntax", () => {
    it("accepts valid arithmetic formulas", () => {
      expect(validateFormulaSyntax("100 - (total_salah_jali * 5) - (total_salah_khafi * 2)").valid).toBe(true);
      expect(validateFormulaSyntax("-5 + skor").valid).toBe(true);
    });

    it("rejects broken operators, trailing ops, unbalanced parens, and reserved keys", () => {
      expect(validateFormulaSyntax("").valid).toBe(false);
      expect(validateFormulaSyntax("100 + * 5").valid).toBe(false);
      expect(validateFormulaSyntax("100 +").valid).toBe(false);
      expect(validateFormulaSyntax("(100 + 20").valid).toBe(false);
      expect(validateFormulaSyntax("100 + ()").valid).toBe(false);
      expect(validateFormulaSyntax("100 - __proto__").valid).toBe(false);
    });
  });

  describe("evaluasiService contracts", () => {
    it("normalizes backend url into uploadUrl for audio presign", async () => {
      axiosPost.mockResolvedValueOnce({
        data: {
          data: {
            url: "https://storage.example/signed-put",
            storageKey: "t-1/s-1/audio-setoran/test.webm",
            encryptedAtRest: true,
            expiresInSeconds: 300,
          },
        },
      });

      const res = await evaluasiService.presignAudioSetoran({
        file_name: "test.webm",
        content_type: "audio/webm",
      });

      expect(res.uploadUrl).toBe("https://storage.example/signed-put");
      expect(res.storageKey).toBe("t-1/s-1/audio-setoran/test.webm");
    });

    it("uses query parameter for verifyIjazahPublic so slashes in nomor_ijazah work", async () => {
      axiosGet.mockResolvedValueOnce({
        data: {
          data: {
            valid: true,
            status_sah: "SAH_TERVERIFIKASI",
            nomor_ijazah: "PTH/2026/0001",
          },
        },
      });

      const res = await evaluasiService.verifyIjazahPublic("PTH/2026/0001");
      expect(axiosGet).toHaveBeenCalledWith("/ijazah/verify", {
        params: { nomor: "PTH/2026/0001" },
      });
      expect(res.valid).toBe(true);
    });
  });

  describe("target domain & schema helpers", () => {
    it("parses and formats hari aktif labels cleanly", () => {
      expect(parseHariAktif("[1,3,5]")).toEqual([1, 3, 5]);
      expect(parseHariAktif("invalid")).toBeNull();
      expect(HARI_LABELS_SHORT[1]).toBe("Sen");
      expect(formatHariAktif([1, 2, 3, 4, 5])).toBe("Sen, Sel, Rab, Kam, Jum (5 hari/pekan)");
    });

    it("validates paired start_juz/end_juz in targetSchema", () => {
      const bad = targetSchema.safeParse({
        nama_target: "Target Juz",
        id_kategori: 1,
        tipe: "HARIAN",
        nilai_target: 1,
        satuan: "HALAMAN",
        hari_aktif: [1, 2],
        start_juz: 10,
        end_juz: 5,
      });
      expect(bad.success).toBe(false);

      const good = targetSchema.safeParse({
        nama_target: "Target Juz",
        id_kategori: 1,
        tipe: "HARIAN",
        nilai_target: 1,
        satuan: "HALAMAN",
        hari_aktif: [1, 2],
        start_juz: 1,
        end_juz: 5,
      });
      expect(good.success).toBe(true);
    });
  });
});
