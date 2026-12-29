// Quranic annotation signs (U+06D6–U+06ED) are intentionally stripped as individual code points
// eslint-disable-next-line no-misleading-character-class
export const QURAN_SYMBOLS_REGEX = /[\u06DD\u06DE\u06E9\u06D6-\u06ED\uFD3E\uFD3F0-9٠-٩.,،؛:!?()[\]{}"'«»]/g;

const TAAWUDZ_TOKENS = ["اعوذ", "بالله", "من", "الشيطان", "الرجيم"];
const BASMALAH_TOKENS = ["بسم", "الله", "الرحمن", "الرحيم"];

export const normalizeArabic = (text: string): string => {
  return (text || "")
    // 1. Strip standard Arabic diacritics, Quranic annotation signs, and tatweel
    .replace(/[\u064B-\u065F\u06D6-\u06ED\u0640]/g, "")
    // 2. Keep common demonstratives and divine names normalized to standard spelling
    .replace(/ه\u0670ذ/g, "هذ")
    .replace(/ه\u0670ؤ/g, "هؤ")
    .replace(/ذ\u0670ل/g, "ذل")
    .replace(/ل\u0670ئك/g, "لئك")
    .replace(/رحم\u0670ن/g, "رحمن")
    .replace(/إل\u0670ه/g, "إله")
    .replace(/ال\u0670ه/g, "اله")
    // 3. Expand remaining dagger alifs following consonants (excluding alif maqsura ى and alif variants)
    .replace(/([^\sاإأآٱى])\u0670/g, "$1ا")
    // 4. Strip any remaining standalone dagger alif
    .replace(/\u0670/g, "")
    // 5. Normalize alif variants including Alif Wasla (ٱ U+0671)
    .replace(/[إأآٱ]/g, "ا")
    // 6. Normalize alif maqsura and ta marbuta
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    // 7. Collapse whitespace
    .replace(/\s+/g, " ")
    .trim();
};

export const tokenizeArabic = (text: string): string[] => {
  const cleaned = normalizeArabic((text || "").replace(QURAN_SYMBOLS_REGEX, " "));
  if (!cleaned) return [];
  return cleaned
    .split(" ")
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && /[\u0600-\u06FF]/.test(t));
};

const startsWithSequence = (tokens: string[], seq: string[], offset: number): boolean => {
  if (tokens.length - offset < seq.length) return false;
  for (let i = 0; i < seq.length; i++) {
    if (tokens[offset + i] !== seq[i]) return false;
  }
  return true;
};

/**
 * Strip leading ta'awudz and/or basmalah ONLY if actual verse words remain after stripping.
 * If the user recited only basmalah, return the original tokens so Al-Fatihah:1 still matches.
 */
export const stripOpeningFormula = (tokens: string[]): string[] => {
  let offset = 0;
  if (startsWithSequence(tokens, TAAWUDZ_TOKENS, offset)) {
    offset += TAAWUDZ_TOKENS.length;
  }
  if (startsWithSequence(tokens, BASMALAH_TOKENS, offset)) {
    offset += BASMALAH_TOKENS.length;
  }
  if (offset > 0 && offset < tokens.length) {
    return tokens.slice(offset);
  }
  return tokens;
};

export const isPureQuranOrnament = (word: string): boolean => {
  const stripped = word.replace(QURAN_SYMBOLS_REGEX, "").replace(/[\u064B-\u065F\u0640]/g, "").trim();
  return stripped.length === 0;
};
