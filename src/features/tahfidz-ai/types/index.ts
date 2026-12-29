export type TahfidzAiMode = "detect" | "target";

export type TahfidzAiViewStyle = "highlight" | "clean";

export type WordDiffStatus = "matched" | "substituted" | "omitted";

export type ManualWordTag = "tajwid" | "makhraj" | "kurang_lancar" | "lupa";

export interface Ayah {
  globalIndex: number;
  text: string;
  surahNumber: number;
  surahName: string;
  numberInSurah: number;
  juz?: number;
  page?: number;
  normalizedText: string;
}

export interface MatchedPassage {
  id: string;
  startSurahNumber: number;
  startSurahName: string;
  startAyah: number;
  endSurahNumber: number;
  endSurahName: string;
  endAyah: number;
  juz?: number;
  page?: number;
  ayahs: Ayah[];
  score: number;
  confidence: number;
}

export interface AlignedWord {
  key: string;
  index: number;
  canonical: string;
  normalized: string;
  status: WordDiffStatus;
  spoken?: string;
  ayahRef: {
    surahNumber: number;
    surahName: string;
    numberInSurah: number;
  };
  manualTag?: ManualWordTag;
}

export interface WordEvaluationSummary {
  words: AlignedWord[];
  accuracyPercent: number;
  totalWords: number;
  matchedCount: number;
  substitutedCount: number;
  omittedCount: number;
  manualTagCount: number;
  findings: AlignedWord[];
}

export interface MutasyabihatMatch {
  surah: string;
  surahId: number;
  ayat: number;
  text: string;
  similarity: number;
  catatanPerbedaan?: string;
  source: string;
}

export interface SessionHistoryItem {
  id: string;
  timestamp: number;
  mode: TahfidzAiMode;
  passage: MatchedPassage;
  transcript: string;
  accuracyPercent: number;
  audioUrl?: string;
  durationSec?: number;
}

export interface TahfidzAiErrorState {
  message: string;
  status?: number;
  canRetryAudio: boolean;
  isDegradedMode?: boolean;
}

export interface TargetConfig {
  santriId: number | null;
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  hideText: boolean;
}

export type TranscriptionEngine = "whisper" | "gemini" | "manual";

export interface DetectedAyahState {
  primary: Ayah;
  others: Ayah[];
}

export interface ISpeechRecognitionEvent {
  results: ArrayLike<{ 0: { transcript: string } }>;
}

export interface ISpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: ISpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
}

export const MANUAL_TAG_LABELS: Record<ManualWordTag, string> = {
  tajwid: "Tajwid",
  makhraj: "Makhraj",
  kurang_lancar: "Kurang Lancar",
  lupa: "Lupa",
};

export function formatPassageLabel(passage: MatchedPassage): string {
  if (passage.startSurahNumber === passage.endSurahNumber) {
    if (passage.startAyah === passage.endAyah) {
      return `QS. ${passage.startSurahName} : ${passage.startAyah}`;
    }
    return `QS. ${passage.startSurahName} : ${passage.startAyah}–${passage.endAyah}`;
  }
  return `QS. ${passage.startSurahName} : ${passage.startAyah} – ${passage.endSurahName} : ${passage.endAyah}`;
}
