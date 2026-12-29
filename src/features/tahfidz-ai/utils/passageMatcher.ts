import type { Ayah, MatchedPassage } from "../types";
import { stripOpeningFormula, tokenizeArabic } from "./normalize";

export interface PassageIndex {
  ayahs: Ayah[];
  ayahTokens: string[][];
  inverted: Map<string, number[]>;
  idf: Map<string, number>;
}

export interface PassageSearchOptions {
  maxWindowAyahs?: number;
  maxResults?: number;
  minScore?: number;
}

export interface PassageSearchResult {
  primary: MatchedPassage | null;
  alternatives: MatchedPassage[];
  needsDisambiguation: boolean;
}

const DEFAULT_MAX_WINDOW = 10;
const DEFAULT_MAX_RESULTS = 5;
const DEFAULT_MIN_SCORE = 0.28;
const MAX_SEEDS = 18;
const DISAMBIGUATION_DELTA = 0.08;

export function createPassageIndex(ayahs: Ayah[]): PassageIndex {
  const ayahTokens: string[][] = [];
  const inverted = new Map<string, number[]>();
  const docFreq = new Map<string, number>();

  for (let i = 0; i < ayahs.length; i++) {
    const tokens = tokenizeArabic(ayahs[i].normalizedText || ayahs[i].text);
    ayahTokens.push(tokens);
    const seenInDoc = new Set<string>();
    for (const token of tokens) {
      if (seenInDoc.has(token)) continue;
      seenInDoc.add(token);
      const list = inverted.get(token);
      if (list) {
        list.push(i);
      } else {
        inverted.set(token, [i]);
      }
      docFreq.set(token, (docFreq.get(token) ?? 0) + 1);
    }
  }

  const totalDocs = Math.max(ayahs.length, 1);
  const idf = new Map<string, number>();
  for (const [token, df] of docFreq.entries()) {
    idf.set(token, Math.log(1 + totalDocs / df));
  }

  return { ayahs, ayahTokens, inverted, idf };
}

function lcsRatio(query: string[], candidate: string[]): number {
  const n = query.length;
  const m = candidate.length;
  if (n === 0 || m === 0) return 0;

  // Bounded DP row for speed on long passages
  let prev = new Array<number>(m + 1).fill(0);
  let curr = new Array<number>(m + 1).fill(0);

  for (let i = 1; i <= n; i++) {
    const q = query[i - 1];
    for (let j = 1; j <= m; j++) {
      if (q === candidate[j - 1]) {
        curr[j] = prev[j - 1] + 1;
      } else {
        curr[j] = prev[j] > curr[j - 1] ? prev[j] : curr[j - 1];
      }
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
    curr.fill(0);
  }

  return prev[m] / n;
}

function buildPassage(ayahsSlice: Ayah[], score: number): MatchedPassage {
  const first = ayahsSlice[0];
  const last = ayahsSlice[ayahsSlice.length - 1];
  const clamped = Math.max(0, Math.min(1, score));
  return {
    id: `${first.surahNumber}:${first.numberInSurah}-${last.surahNumber}:${last.numberInSurah}`,
    startSurahNumber: first.surahNumber,
    startSurahName: first.surahName,
    startAyah: first.numberInSurah,
    endSurahNumber: last.surahNumber,
    endSurahName: last.surahName,
    endAyah: last.numberInSurah,
    juz: first.juz,
    page: first.page,
    ayahs: ayahsSlice,
    score: clamped,
    confidence: Math.round(clamped * 100),
  };
}

function scoreWindow(
  queryTokens: string[],
  queryTokenCounts: Map<string, number>,
  totalQueryIdf: number,
  windowTokens: string[],
  idf: Map<string, number>
): number {
  if (windowTokens.length === 0 || queryTokens.length === 0) return 0;

  const windowCounts = new Map<string, number>();
  for (const t of windowTokens) {
    windowCounts.set(t, (windowCounts.get(t) ?? 0) + 1);
  }

  let matchedCount = 0;
  let matchedIdf = 0;
  for (const [token, qCount] of queryTokenCounts.entries()) {
    const wCount = windowCounts.get(token) ?? 0;
    if (wCount > 0) {
      const overlap = Math.min(qCount, wCount);
      matchedCount += overlap;
      matchedIdf += overlap * (idf.get(token) ?? 1);
    }
  }

  if (matchedCount === 0) return 0;

  const idfRecall = totalQueryIdf > 0 ? matchedIdf / totalQueryIdf : 0;
  const precision = matchedCount / windowTokens.length;
  const orderRatio = lcsRatio(queryTokens, windowTokens);

  return 0.45 * idfRecall + 0.30 * precision + 0.25 * orderRatio;
}

function rangesOverlap(a: MatchedPassage, b: MatchedPassage): boolean {
  const aStart = a.ayahs[0].globalIndex;
  const aEnd = a.ayahs[a.ayahs.length - 1].globalIndex;
  const bStart = b.ayahs[0].globalIndex;
  const bEnd = b.ayahs[b.ayahs.length - 1].globalIndex;
  if (aStart !== bStart || aEnd !== bEnd) {
    // Allow close alternatives of different length only if they are actually distinct candidates
    return false;
  }
  return true;
}

export function searchPassages(
  index: PassageIndex,
  rawTranscript: string,
  options: PassageSearchOptions = {}
): PassageSearchResult {
  const maxWindow = options.maxWindowAyahs ?? DEFAULT_MAX_WINDOW;
  const maxResults = options.maxResults ?? DEFAULT_MAX_RESULTS;
  const minScore = options.minScore ?? DEFAULT_MIN_SCORE;

  const rawTokens = tokenizeArabic(rawTranscript);
  if (rawTokens.length === 0 || index.ayahs.length === 0) {
    return { primary: null, alternatives: [], needsDisambiguation: false };
  }

  const strippedTokens = stripOpeningFormula(rawTokens);
  const queryTokens = strippedTokens.length > 0 ? strippedTokens : rawTokens;

  const queryTokenCounts = new Map<string, number>();
  let totalQueryIdf = 0;
  for (const token of queryTokens) {
    queryTokenCounts.set(token, (queryTokenCounts.get(token) ?? 0) + 1);
    totalQueryIdf += index.idf.get(token) ?? 1;
  }

  // Score individual seed ayahs via inverted index
  const seedScores = new Map<number, number>();
  for (const token of queryTokenCounts.keys()) {
    const postings = index.inverted.get(token);
    if (!postings) continue;
    const weight = index.idf.get(token) ?? 1;
    for (const docIdx of postings) {
      seedScores.set(docIdx, (seedScores.get(docIdx) ?? 0) + weight);
    }
  }

  if (seedScores.size === 0) {
    return { primary: null, alternatives: [], needsDisambiguation: false };
  }

  const topSeeds = Array.from(seedScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_SEEDS)
    .map(([docIdx]) => docIdx);

  // Expand candidate start/end windows around each seed (naturally spans surah boundaries)
  const seenWindowKeys = new Set<string>();
  const scoredPassages: MatchedPassage[] = [];

  for (const seed of topSeeds) {
    const minStart = Math.max(0, seed - 2);
    const maxStart = seed;

    for (let start = minStart; start <= maxStart; start++) {
      let windowTokens: string[] = [];
      for (let len = 1; len <= maxWindow && start + len <= index.ayahs.length; len++) {
        const end = start + len - 1;
        windowTokens = windowTokens.concat(index.ayahTokens[end]);
        const key = `${start}:${end}`;
        if (seenWindowKeys.has(key)) continue;
        seenWindowKeys.add(key);

        // Skip absurdly long windows relative to short query (after at least 1 ayah)
        if (len > 1 && windowTokens.length > queryTokens.length * 2.2 + 8) {
          break;
        }

        const score = scoreWindow(
          queryTokens,
          queryTokenCounts,
          totalQueryIdf,
          windowTokens,
          index.idf
        );

        if (score >= minScore) {
          scoredPassages.push(buildPassage(index.ayahs.slice(start, end + 1), score));
        }
      }
    }
  }

  if (scoredPassages.length === 0) {
    return { primary: null, alternatives: [], needsDisambiguation: false };
  }

  scoredPassages.sort((a, b) => {
    if (Math.abs(b.score - a.score) > 0.0001) return b.score - a.score;
    // Prefer shorter tighter passage on exact tie
    return a.ayahs.length - b.ayahs.length;
  });

  const unique: MatchedPassage[] = [];
  for (const candidate of scoredPassages) {
    if (unique.some((existing) => rangesOverlap(existing, candidate))) continue;
    unique.push(candidate);
    if (unique.length >= maxResults) break;
  }

  const primary = unique[0] ?? null;
  const alternatives = unique.slice(1);

  const needsDisambiguation =
    primary !== null &&
    alternatives.length > 0 &&
    (primary.score - alternatives[0].score < DISAMBIGUATION_DELTA || queryTokens.length <= 5);

  return {
    primary,
    alternatives,
    needsDisambiguation,
  };
}
