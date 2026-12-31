import { describe, expect, it } from "vitest";
import {
  formatShortWeekRange,
  getTagTone,
  toggleQuickTagSelection,
} from "../utils/bukuPenghubungUtils";

describe("bukuPenghubungUtils", () => {
  it("menentukan tone chip adab secara konsisten", () => {
    expect(getTagTone("Khusyuk")).toBe("POSITIF");
    expect(getTagTone("Adab Baik")).toBe("POSITIF");
    expect(getTagTone("Perlu Pendampingan Tajwid")).toBe("PERHATIAN");
    expect(getTagTone("Kurang Tidur")).toBe("PERHATIAN");
  });

  it("membatasi pemilihan quick tags maksimal 3", () => {
    let selected: string[] = [];
    selected = toggleQuickTagSelection(selected, "Khusyuk").next;
    selected = toggleQuickTagSelection(selected, "Adab Baik").next;
    selected = toggleQuickTagSelection(selected, "Semangat Tinggi").next;
    expect(selected).toHaveLength(3);

    const over = toggleQuickTagSelection(selected, "Perlu Tajwid");
    expect(over.limitReached).toBe(true);
    expect(over.next).toHaveLength(3);

    const removed = toggleQuickTagSelection(selected, "Adab Baik");
    expect(removed.limitReached).toBe(false);
    expect(removed.next).toEqual(["Khusyuk", "Semangat Tinggi"]);
  });

  it("memformat rentang pekan pendek dalam Bahasa Indonesia", () => {
    const label = formatShortWeekRange("2026-12-28", "2027-01-03");
    expect(label).toContain("Des");
    expect(label).toContain("Jan");
  });
});
