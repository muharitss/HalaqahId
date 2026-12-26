export const normalizeArabic = (text: string): string => {
  return (text || "")
    // 1. Strip standard Arabic diacritics, Quranic annotation signs, and tatweel
    .replace(/[\u064B-\u065F\u06D6-\u06ED\u0640]/g, "")
    // 2. Keep common demonstratives and divine names normalized to standard spelling
    .replace(/ه\u0670ذ/g, "هذ")
    .replace(/ه\u0670ؤ/g, "هؤ")
    .replace(/ذ\u0670ل/g, "ذل")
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
    .replace(/\s+/g, " ")
    .trim();
};
