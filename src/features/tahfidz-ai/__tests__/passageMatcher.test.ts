import { describe, expect, it } from "vitest";
import { normalizeArabic } from "../utils/normalize";
import { createPassageIndex, searchPassages } from "../utils/passageMatcher";
import type { Ayah } from "../types";

const makeAyah = (
  globalIndex: number,
  surahNumber: number,
  surahName: string,
  numberInSurah: number,
  text: string,
  juz = 29,
  page = 562
): Ayah => ({
  globalIndex,
  surahNumber,
  surahName,
  numberInSurah,
  juz,
  page,
  text,
  normalizedText: normalizeArabic(text),
});

const SAMPLE_CORPUS: Ayah[] = [
  makeAyah(0, 1, "Al-Fatihah", 1, "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", 1, 1),
  makeAyah(1, 2, "Al-Baqarah", 5, "أُو۟لَٰٓئِكَ عَلَىٰ هُدًى مِّن رَّبِّهِمْ ۖ وَأُو۟لَٰٓئِكَ هُمُ ٱلْمُفْلِحُونَ", 1, 2),
  makeAyah(2, 25, "Al-Furqan", 1, "تَبَارَكَ ٱلَّذِى نَزَّلَ ٱلْفُرْقَانَ عَلَىٰ عَبْدِهِۦ لِيَكُونَ لِلْعَٰلَمِينَ نَذِيرًا", 18, 359),
  makeAyah(3, 31, "Luqman", 5, "أُو۟لَٰٓئِكَ عَلَىٰ هُدًى مِّن رَّبِّهِمْ ۖ وَأُو۟لَٰٓئِكَ هُمُ ٱلْمُفْلِحُونَ", 21, 411),
  makeAyah(4, 67, "Al-Mulk", 1, "تَبَارَكَ ٱلَّذِى بِيَدِهِ ٱلْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَىْءٍ قَدِيرٌ", 29, 562),
  makeAyah(5, 67, "Al-Mulk", 2, "ٱلَّذِى خَلَقَ ٱلْمَوْتَ وَٱلْحَيَوٰةَ لِيَبْلُوَكُمْ أَيُّكُمْ أَحْسَنُ عَمَلًا ۚ وَهُوَ ٱلْعَزِيزُ ٱلْغَفُورُ", 29, 562),
  makeAyah(6, 67, "Al-Mulk", 3, "ٱلَّذِى خَلَقَ سَبْعَ سَمَٰوَٰتٍ طِبَاقًا", 29, 562),
  makeAyah(7, 67, "Al-Mulk", 30, "قُلْ أَرَءَيْتُمْ إِنْ أَصْبَحَ مَآؤُكُمْ غَوْرًا فَمَن يَأْتِيكُم بِمَآءٍ مَّعِينٍ", 29, 564),
  makeAyah(8, 68, "Al-Qalam", 1, "نٓ ۚ وَٱلْقَلَمِ وَمَا يَسْطُرُونَ", 29, 564),
];

describe("passageMatcher", () => {
  const index = createPassageIndex(SAMPLE_CORPUS);

  it("detects consecutive multi-ayah passages (Al-Mulk 1-2)", () => {
    const res = searchPassages(
      index,
      "تبارك الذي بيده الملك وهو على كل شيء قدير الذي خلق الموت والحياة ليبلوكم أيكم أحسن عملا وهو العزيز الغفور"
    );
    expect(res.primary).not.toBeNull();
    expect(res.primary?.startSurahNumber).toBe(67);
    expect(res.primary?.startAyah).toBe(1);
    expect(res.primary?.endAyah).toBe(2);
    expect(res.primary?.confidence).toBeGreaterThanOrEqual(85);
  });

  it("ignores leading basmalah when matching a non-Fatihah passage", () => {
    const res = searchPassages(
      index,
      "بسم الله الرحمن الرحيم تبارك الذي بيده الملك وهو على كل شيء قدير"
    );
    expect(res.primary?.startSurahNumber).toBe(67);
    expect(res.primary?.startAyah).toBe(1);
  });

  it("matches Al-Fatihah:1 when reciting only basmalah", () => {
    const res = searchPassages(index, "بسم الله الرحمن الرحيم");
    expect(res.primary?.startSurahNumber).toBe(1);
    expect(res.primary?.startAyah).toBe(1);
  });

  it("detects cross-surah passages seamlessly", () => {
    const res = searchPassages(
      index,
      "قل أرأيتم إن أصبح ماؤكم غورا فمن يأتيكم بماء معين ن والقلم وما يسطرون"
    );
    expect(res.primary?.startSurahNumber).toBe(67);
    expect(res.primary?.startAyah).toBe(30);
    expect(res.primary?.endSurahNumber).toBe(68);
    expect(res.primary?.endAyah).toBe(1);
  });

  it("flags needsDisambiguation when two identical mutasyabihat verses tie", () => {
    const res = searchPassages(index, "اولئك علي هدي من ربهم واولئك هم المفلحون");
    expect(res.primary).not.toBeNull();
    expect(res.alternatives.length).toBeGreaterThanOrEqual(1);
    expect(res.needsDisambiguation).toBe(true);
  });

  it("returns null primary for unrelated noise", () => {
    const res = searchPassages(index, "مرحبا بكم في اختبار الصوت");
    expect(res.primary).toBeNull();
    expect(res.alternatives).toEqual([]);
  });
});
