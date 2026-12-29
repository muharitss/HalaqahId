import { describe, expect, it } from "vitest";
import { normalizeArabic } from "../utils/normalize";
import { alignRecitationWords, buildSetoranNote } from "../utils/wordAligner";
import type { Ayah } from "../types";

const makeAyah = (surahNumber: number, surahName: string, numberInSurah: number, text: string): Ayah => ({
  globalIndex: numberInSurah,
  surahNumber,
  surahName,
  numberInSurah,
  text,
  normalizedText: normalizeArabic(text),
});

describe("wordAligner", () => {
  const alMulk1To2: Ayah[] = [
    makeAyah(67, "Al-Mulk", 1, "تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ"),
    makeAyah(67, "Al-Mulk", 2, "الَّذِي خَلَقَ الْمَوْتَ وَالْحَيَاةَ لِيَبْلُوَكُمْ أَيُّكُمْ أَحْسَنُ عَمَلًا ۚ وَهُوَ الْعَزِيزُ الْغَفُورُ"),
  ];

  it("scores 100% when recitation matches canonically (ignoring leading basmalah)", () => {
    const res = alignRecitationWords(
      "بسم الله الرحمن الرحيم تبارك الذي بيده الملك وهو على كل شيء قدير الذي خلق الموت والحياة ليبلوكم أيكم أحسن عملا وهو العزيز الغفور",
      alMulk1To2
    );
    expect(res.accuracyPercent).toBe(100);
    expect(res.substitutedCount).toBe(0);
    expect(res.omittedCount).toBe(0);
    expect(res.findings).toEqual([]);
  });

  it("detects substituted and omitted words accurately", () => {
    const res = alignRecitationWords(
      "تبارك الذي بيده الملك وهو على كل شيء قدير الذي خلق الموت والحياة أيكم أحسن عملا وهو العزيز الحكيم",
      alMulk1To2
    );
    expect(res.substitutedCount).toBe(1);
    expect(res.omittedCount).toBe(1);
    expect(res.accuracyPercent).toBeGreaterThan(80);
    expect(res.accuracyPercent).toBeLessThan(100);
    expect(res.findings.some((w) => w.status === "substituted" && w.spoken === "الحكيم")).toBe(true);
    expect(res.findings.some((w) => w.status === "omitted")).toBe(true);
  });

  it("applies manual muhafiz tags and formats a concise Setoran note <= 300 chars", () => {
    const firstPass = alignRecitationWords(
      "تبارك الذي بيده الملك وهو على كل شيء قدير الذي خلق الموت والحياة أيكم أحسن عملا وهو العزيز الحكيم",
      alMulk1To2
    );
    const taggedKey = firstPass.words[0].key;
    const summary = alignRecitationWords(
      "تبارك الذي بيده الملك وهو على كل شيء قدير الذي خلق الموت والحياة أيكم أحسن عملا وهو العزيز الحكيم",
      alMulk1To2,
      { [taggedKey]: "tajwid" }
    );
    expect(summary.manualTagCount).toBe(1);
    const note = buildSetoranNote(summary, "QS. Al-Mulk : 1–2");
    expect(note.length).toBeLessThanOrEqual(300);
    expect(note).toContain("Tahfidz AI");
    expect(note).toContain("Tajwid");
  });
});
