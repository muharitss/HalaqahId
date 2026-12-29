import { describe, expect, it } from "vitest";
import { parseAiHandoffParams } from "../modules/form/hooks/useDraftManager";

describe("parseAiHandoffParams", () => {
  it("parses full range with santriId and catatan", () => {
    const result = parseAiHandoffParams(
      "?surahId=67&ayatMulai=1&surahAkhirId=67&ayatSelesai=5&santriId=12&catatan=Tahfidz+AI:+94%25+tepat"
    );
    expect(result).toEqual({
      surahStartId: 67,
      surahStartName: "Al-Mulk",
      ayatMulai: 1,
      surahEndId: 67,
      surahEndName: "Al-Mulk",
      ayatSelesai: 5,
      juz: 29,
      santriId: 12,
      catatan: "Tahfidz AI: 94% tepat",
    });
  });

  it("supports cross-surah ranges", () => {
    const result = parseAiHandoffParams("?surahId=67&ayatMulai=29&surahAkhirId=68&ayatSelesai=2");
    expect(result).not.toBeNull();
    expect(result?.surahStartName).toBe("Al-Mulk");
    expect(result?.surahEndName).toBe("Al-Qalam");
    expect(result?.ayatMulai).toBe(29);
    expect(result?.ayatSelesai).toBe(2);
  });

  it("supports legacy ?surahId=2&ayat=255 query params", () => {
    const result = parseAiHandoffParams("?surahId=2&ayat=255");
    expect(result).not.toBeNull();
    expect(result?.surahStartId).toBe(2);
    expect(result?.surahEndId).toBe(2);
    expect(result?.ayatMulai).toBe(255);
    expect(result?.ayatSelesai).toBe(255);
    expect(result?.santriId).toBeUndefined();
    expect(result?.catatan).toBeUndefined();
  });

  it("clamps inverted single-surah ranges safely", () => {
    const result = parseAiHandoffParams("?surahId=67&ayatMulai=5&ayatSelesai=2");
    expect(result?.ayatMulai).toBe(5);
    expect(result?.ayatSelesai).toBe(5);
  });

  it("truncates catatan to 300 chars max", () => {
    const longNote = "a".repeat(380);
    const result = parseAiHandoffParams(`?surahId=2&ayatMulai=1&catatan=${longNote}`);
    expect(result?.catatan?.length).toBe(300);
  });

  it("returns null for out-of-range surah IDs or invalid ayahs", () => {
    expect(parseAiHandoffParams("?surahId=0&ayatMulai=1")).toBeNull();
    expect(parseAiHandoffParams("?surahId=115&ayatMulai=1")).toBeNull();
    expect(parseAiHandoffParams("?surahId=2&ayatMulai=0")).toBeNull();
    expect(parseAiHandoffParams("?surahId=2&ayatMulai=abc")).toBeNull();
    expect(parseAiHandoffParams("")).toBeNull();
  });

  it("ignores invalid santriId and invalid surahAkhirId gracefully", () => {
    const result = parseAiHandoffParams("?surahId=2&ayatMulai=5&surahAkhirId=999&santriId=-3");
    expect(result?.surahEndId).toBe(2);
    expect(result?.santriId).toBeUndefined();
  });
});
