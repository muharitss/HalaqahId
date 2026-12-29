import { describe, it, expect } from "vitest";
import { normalizeArabic, tokenizeArabic, stripOpeningFormula } from "../utils/normalize";

describe("normalizeArabic", () => {
  it("strips harakat and normalizes alef, ta marbuta, and alif maksura to ya", () => {
    expect(normalizeArabic("إِلَىٰ عَلَىٰ مُوسَىٰ")).toBe("الي علي موسي");
    expect(normalizeArabic("رَحْمَةُ اللَّهِ")).toBe("رحمه الله");
    expect(normalizeArabic("أَنْتَ   آدَمُ")).toBe("انت ادم");
  });

  it("normalizes Alif Wasla, strips tatweel, expands dagger alif, and matches backend ulaika rule", () => {
    expect(normalizeArabic("ٱلْحَمْدُ لِلَّـهِ")).toBe("الحمد لله");
    expect(normalizeArabic("ٱهْدِنَا ٱلصِّرَٰطَ")).toBe("اهدنا الصراط");
    expect(normalizeArabic("أُو۟لَٰٓئِكَ")).toBe("اولئك");
  });
});

describe("tokenizeArabic", () => {
  it("strips ayah end markers and punctuation symbols", () => {
    expect(tokenizeArabic("تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ ۝١")).toEqual([
      "تبارك",
      "الذي",
      "بيده",
      "الملك",
    ]);
  });
});

describe("stripOpeningFormula", () => {
  it("strips leading basmalah when followed by verse words", () => {
    const tokens = tokenizeArabic("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ");
    expect(stripOpeningFormula(tokens)).toEqual(["تبارك", "الذي", "بيده", "الملك"]);
  });

  it("strips ta'awudz and basmalah together when followed by verse words", () => {
    const tokens = tokenizeArabic(
      "أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ بسم الله الرحمن الرحيم قل هو الله أحد"
    );
    expect(stripOpeningFormula(tokens)).toEqual(["قل", "هو", "الله", "احد"]);
  });

  it("keeps basmalah intact when the recitation is only basmalah", () => {
    const tokens = tokenizeArabic("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ");
    expect(stripOpeningFormula(tokens)).toEqual(["بسم", "الله", "الرحمن", "الرحيم"]);
  });
});
