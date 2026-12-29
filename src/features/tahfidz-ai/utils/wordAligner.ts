import {
  MANUAL_TAG_LABELS,
  type AlignedWord,
  type Ayah,
  type ManualWordTag,
  type WordEvaluationSummary,
} from "../types";
import {
  QURAN_SYMBOLS_REGEX,
  isPureQuranOrnament,
  normalizeArabic,
  stripOpeningFormula,
  tokenizeArabic,
} from "./normalize";

interface CanonicalToken {
  canonical: string;
  normalized: string;
  ayahRef: {
    surahNumber: number;
    surahName: string;
    numberInSurah: number;
  };
  key: string;
}

function buildCanonicalTokens(ayahs: Ayah[]): CanonicalToken[] {
  const result: CanonicalToken[] = [];
  for (const ayah of ayahs) {
    const rawWords = (ayah.text || "").split(/\s+/).filter(Boolean);
    let localIdx = 0;
    for (const raw of rawWords) {
      if (isPureQuranOrnament(raw)) continue;
      const norm = normalizeArabic(raw.replace(QURAN_SYMBOLS_REGEX, ""));
      if (!norm || !/[\u0600-\u06FF]/.test(norm)) continue;
      result.push({
        canonical: raw,
        normalized: norm,
        ayahRef: {
          surahNumber: ayah.surahNumber,
          surahName: ayah.surahName,
          numberInSurah: ayah.numberInSurah,
        },
        key: `${ayah.surahNumber}:${ayah.numberInSurah}:${localIdx}`,
      });
      localIdx++;
    }
  }
  return result;
}

function isBasmalahTarget(ayahs: Ayah[]): boolean {
  const first = ayahs[0];
  if (!first) return false;
  if (first.surahNumber === 1 && first.numberInSurah === 1) return true;
  if (first.surahNumber === 27 && first.numberInSurah === 30) return true;
  return false;
}

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const n = a.length;
  const m = b.length;
  if (Math.abs(n - m) > 2) return 99;
  const dp: number[] = Array.from({ length: m + 1 }, (_, i) => i);
  for (let i = 1; i <= n; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= m; j++) {
      const tmp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = tmp;
    }
  }
  return dp[m];
}

function tokenMatchScore(canon: string, spoken: string): number {
  if (canon === spoken) return 2;
  if (canon.length >= 4 && spoken.length >= 4 && editDistance(canon, spoken) <= 1) {
    return 1.2;
  }
  return -1.2;
}

/**
 * Deterministic Needleman-Wunsch alignment comparing normalized spoken tokens
 * against canonical Mushaf tokens.
 */
export function alignRecitationWords(
  rawTranscript: string,
  ayahs: Ayah[],
  manualTags: Record<string, ManualWordTag> = {}
): WordEvaluationSummary {
  const canonical = buildCanonicalTokens(ayahs);
  const rawSpokenTokens = tokenizeArabic(rawTranscript);
  const spoken = isBasmalahTarget(ayahs)
    ? rawSpokenTokens
    : stripOpeningFormula(rawSpokenTokens);

  const n = canonical.length;
  const m = spoken.length;

  if (n === 0) {
    return {
      words: [],
      accuracyPercent: 0,
      totalWords: 0,
      matchedCount: 0,
      substitutedCount: 0,
      omittedCount: 0,
      manualTagCount: 0,
      findings: [],
    };
  }

  const gapCanon = -1.0; // omitted word in canonical
  const gapSpoken = -0.8; // extra word in spoken transcript

  // Build DP table (flattened for speed)
  const cols = m + 1;
  const dp = new Float32Array((n + 1) * cols);
  // 0 = diag, 1 = up (omit canonical), 2 = left (skip extra spoken)
  const bt = new Uint8Array((n + 1) * cols);

  for (let i = 1; i <= n; i++) {
    dp[i * cols] = dp[(i - 1) * cols] + gapCanon;
    bt[i * cols] = 1;
  }
  for (let j = 1; j <= m; j++) {
    dp[j] = dp[j - 1] + gapSpoken;
    bt[j] = 2;
  }

  for (let i = 1; i <= n; i++) {
    const cNorm = canonical[i - 1].normalized;
    for (let j = 1; j <= m; j++) {
      const diag = dp[(i - 1) * cols + (j - 1)] + tokenMatchScore(cNorm, spoken[j - 1]);
      const up = dp[(i - 1) * cols + j] + gapCanon;
      const left = dp[i * cols + (j - 1)] + gapSpoken;

      if (diag >= up && diag >= left) {
        dp[i * cols + j] = diag;
        bt[i * cols + j] = 0;
      } else if (up >= left) {
        dp[i * cols + j] = up;
        bt[i * cols + j] = 1;
      } else {
        dp[i * cols + j] = left;
        bt[i * cols + j] = 2;
      }
    }
  }

  // Backtrack
  const alignedRev: AlignedWord[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const dir = bt[i * cols + j];
    if (i > 0 && j > 0 && dir === 0) {
      const c = canonical[i - 1];
      const s = spoken[j - 1];
      const isExact = c.normalized === s;
      const manualTag = manualTags[c.key];
      alignedRev.push({
        key: c.key,
        index: i - 1,
        canonical: c.canonical,
        normalized: c.normalized,
        status: isExact ? "matched" : "substituted",
        ...(isExact ? {} : { spoken: s }),
        ayahRef: c.ayahRef,
        ...(manualTag ? { manualTag } : {}),
      });
      i--;
      j--;
    } else if (i > 0 && (j === 0 || dir === 1)) {
      const c = canonical[i - 1];
      const manualTag = manualTags[c.key];
      alignedRev.push({
        key: c.key,
        index: i - 1,
        canonical: c.canonical,
        normalized: c.normalized,
        status: "omitted",
        ayahRef: c.ayahRef,
        ...(manualTag ? { manualTag } : {}),
      });
      i--;
    } else {
      // Extra spoken word — ignore from canonical word list
      j--;
    }
  }

  const words = alignedRev.reverse();
  let matchedCount = 0;
  let substitutedCount = 0;
  let omittedCount = 0;
  let manualTagCount = 0;

  for (const w of words) {
    if (w.status === "matched") matchedCount++;
    else if (w.status === "substituted") substitutedCount++;
    else omittedCount++;
    if (w.manualTag) manualTagCount++;
  }

  const accuracyPercent = Math.round((matchedCount / words.length) * 100);
  const findings = words.filter(
    (w) => w.status !== "matched" || Boolean(w.manualTag)
  );

  return {
    words,
    accuracyPercent,
    totalWords: words.length,
    matchedCount,
    substitutedCount,
    omittedCount,
    manualTagCount,
    findings,
  };
}

export function buildSetoranNote(
  summary: WordEvaluationSummary,
  passageLabel?: string
): string {
  const parts: string[] = [
    `Tahfidz AI${passageLabel ? ` (${passageLabel})` : ""}: akurasi ${summary.accuracyPercent}% (${summary.matchedCount} tepat, ${summary.substitutedCount} keliru, ${summary.omittedCount} terlewat)`,
  ];

  const tagged = summary.words.filter((w) => w.manualTag);
  if (tagged.length > 0) {
    const tagText = tagged
      .slice(0, 4)
      .map((w) => `${MANUAL_TAG_LABELS[w.manualTag!]} Ayat ${w.ayahRef.numberInSurah}`)
      .join(", ");
    parts.push(`Tag: ${tagText}`);
  }

  return parts.join("; ").slice(0, 300);
}
