import { describe, it, expect, vi, beforeEach } from "vitest";

const axiosGet = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: axiosGet,
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import { generateQrMatrix } from "../utils/qrMatrix";
import {
  parseSanadChain,
  filterSanadItems,
  buildVisibleSanadRows,
} from "../utils/sanadChain";
import { evaluasiService, type SanadItem } from "../api/evaluasiService";

function hasFinderPattern(matrix: boolean[][], top: number, left: number): boolean {
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const isOuter = r === 0 || r === 6 || c === 0 || c === 6;
      const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      const expected = isOuter || isInner;
      if (matrix[top + r][left + c] !== expected) return false;
    }
  }
  return true;
}

describe("Ijazah QR Matrix, Sanad Lineage & Eligibility (Frontend)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("generateQrMatrix", () => {
    it("generates a valid ISO/IEC 18004 QR matrix with finder, timing, and dark module", () => {
      const url = "https://halaqah.id/ijazah/verify?nomor=PTH%2F2026%2F0001";
      const matrix = generateQrMatrix(url);
      expect(matrix).not.toBeNull();
      const size = matrix!.length;
      expect(size).toBeGreaterThanOrEqual(21);
      expect(size).toBeLessThanOrEqual(41);
      expect((size - 17) % 4).toBe(0);
      expect(matrix!.every((row) => row.length === size)).toBe(true);

      // Three 7x7 finder patterns
      expect(hasFinderPattern(matrix!, 0, 0)).toBe(true);
      expect(hasFinderPattern(matrix!, 0, size - 7)).toBe(true);
      expect(hasFinderPattern(matrix!, size - 7, 0)).toBe(true);

      // Timing patterns alternate along row 6 and column 6
      for (let i = 8; i < size - 8; i++) {
        expect(matrix![6][i]).toBe(i % 2 === 0);
        expect(matrix![i][6]).toBe(i % 2 === 0);
      }

      // Dark module at (4*version + 9, 8) = (size - 8, 8)
      expect(matrix![size - 8][8]).toBe(true);
    });

    it("returns null gracefully on empty or oversized input", () => {
      expect(generateQrMatrix("")).toBeNull();
      expect(generateQrMatrix("   ")).toBeNull();
      expect(generateQrMatrix("x".repeat(300))).toBeNull();
    });
  });

  describe("sanadChain helpers", () => {
    it("parses lineage nodes across newline/arrow delimiters with semantic roles", () => {
      const raw = "Allah SWT -> Malaikat Jibril AS\nRasulullah SAW → Utsman bin Affan » Ustadz Hasan -> Ahmad Fauzi";
      const nodes = parseSanadChain(raw, "Ustadz Hasan");
      expect(nodes).toHaveLength(6);
      expect(nodes[0]).toMatchObject({ generasi: 1, nama: "Allah SWT", role: "SUMBER" });
      expect(nodes[2]).toMatchObject({ generasi: 3, nama: "Rasulullah SAW", role: "PERIWAYAT" });
      expect(nodes[4]).toMatchObject({ generasi: 5, nama: "Ustadz Hasan", role: "GURU" });
      expect(nodes[5]).toMatchObject({ generasi: 6, nama: "Ahmad Fauzi", role: "SANTRI" });
    });

    it("filters sanad items by qiraat and search query matching chain scholars", () => {
      const items: SanadItem[] = [
        {
          id_sanad: 1,
          id_santri: 10,
          nama_sanad: "Sanad Al-Quran 30 Juz",
          qiraat: "Hafs 'an 'Ashim",
          jalur_riwayat: "Syathibiyyah",
          rantai_sanad: "Rasulullah SAW -> Imam Ashim -> Imam Hafs -> Santri",
        },
        {
          id_sanad: 2,
          id_santri: 10,
          nama_sanad: "Sanad Qiraat Warsh",
          qiraat: "Warsh 'an Nafi'",
          jalur_riwayat: "Azraq",
          rantai_sanad: "Rasulullah SAW -> Imam Nafi -> Imam Warsh -> Santri",
        },
      ];

      expect(filterSanadItems(items, { qiraat: "Hafs 'an 'Ashim" })).toHaveLength(1);
      expect(filterSanadItems(items, { search: "warsh" }).map((i) => i.id_sanad)).toEqual([2]);
      expect(filterSanadItems(items, { search: "Imam Ashim" }).map((i) => i.id_sanad)).toEqual([1]);
      expect(filterSanadItems(items, { qiraat: "ALL", search: "" })).toHaveLength(2);
    });

    it("buildVisibleSanadRows handles short, collapsed, search-matched, and expanded chains", () => {
      const shortNodes = parseSanadChain("Rasulullah SAW -> Sahabat -> Guru -> Santri");
      const shortRows = buildVisibleSanadRows(shortNodes, { expanded: false });
      expect(shortRows).toHaveLength(4);
      expect(shortRows.every((r) => r.kind === "node")).toBe(true);

      const longChain = Array.from({ length: 12 }, (_, i) => `Ulama ${i + 1}`);
      longChain[0] = "Rasulullah SAW";
      longChain[6] = "Imam Al-Jazari";
      longChain[10] = "Ust. Salman";
      longChain[11] = "Ahmad Fauzan";
      const longNodes = parseSanadChain(longChain.join(" -> "), "Ust. Salman");

      const collapsedRows = buildVisibleSanadRows(longNodes, { expanded: false });
      expect(collapsedRows.filter((r) => r.kind === "node").map((r) => r.node.generasi)).toEqual([
        1, 2, 3, 11, 12,
      ]);
      const gap = collapsedRows.find((r) => r.kind === "collapsed");
      expect(gap).toEqual({ kind: "collapsed", count: 7, startGen: 4, endGen: 10 });

      const searchRows = buildVisibleSanadRows(longNodes, {
        expanded: false,
        search: "al-jazari",
      });
      const matched = searchRows.find((r) => r.kind === "node" && r.isMatch);
      expect(matched && matched.kind === "node" ? matched.node.nama : null).toBe("Imam Al-Jazari");
      expect(searchRows.filter((r) => r.kind === "collapsed")).toHaveLength(2);

      const expandedRows = buildVisibleSanadRows(longNodes, { expanded: true });
      expect(expandedRows).toHaveLength(12);
      expect(expandedRows.every((r) => r.kind === "node")).toBe(true);
    });
  });

  describe("evaluasiService.getIjazahEligibility", () => {
    it("calls GET /ijazah/eligibility/:santriId", async () => {
      axiosGet.mockResolvedValueOnce({
        data: {
          data: {
            siap_terbit: true,
            checklist: [],
            ringkasan: { total_juz_selesai: 30 },
          },
        },
      });

      const res = await evaluasiService.getIjazahEligibility(10);
      expect(axiosGet).toHaveBeenCalledWith("/ijazah/eligibility/10");
      expect(res.siap_terbit).toBe(true);
    });
  });
});
