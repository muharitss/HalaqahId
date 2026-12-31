import { describe, it, expect } from "vitest";
import {
  formatPresetJuzRange,
  isPresetAlreadyApplied,
} from "../utils/preset-helpers";

describe("program curriculum preset helpers", () => {
  it("detects already-applied preset names case-insensitively and ignores whitespace", () => {
    const existing = ["  Tahfidz Reguler (5 Juz)  ", "Program Khusus"];
    expect(isPresetAlreadyApplied("tahfidz reguler (5 juz)", existing)).toBe(true);
    expect(isPresetAlreadyApplied("Takhassus 30 Juz", existing)).toBe(false);
  });

  it("summarizes juz span across preset levels", () => {
    expect(
      formatPresetJuzRange([
        { target_juz_min: 30, target_juz_max: 30 },
        { target_juz_min: 26, target_juz_max: 27 },
      ])
    ).toBe("Juz 26–30");

    expect(
      formatPresetJuzRange([
        { target_juz_min: 30, target_juz_max: 30 },
        { target_juz_min: null, target_juz_max: null },
      ])
    ).toBe("Juz 30");

    expect(
      formatPresetJuzRange([{ target_juz_min: null, target_juz_max: null }])
    ).toBe("Tahsin / Dasar");
  });
});
