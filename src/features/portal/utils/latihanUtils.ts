import { surahNumberToName } from "@/utils/mushafUtils";
import type {
  LatihanMaskMode,
  PortalMurajaahQueueItem,
  PortalMushafWord,
} from "../types";

export interface GroupedAyah {
  verseKey: string;
  surahNumber: number;
  ayahNumber: number;
  surahName: string;
  words: PortalMushafWord[];
  fullText: string;
}

export interface SambungAyatCard {
  id: string;
  promptVerseKey: string;
  promptSurahName: string;
  promptAyahNumber: number;
  promptText: string;
  answerVerseKey: string;
  answerSurahName: string;
  answerAyahNumber: number;
  answerText: string;
}

export function groupWordsByLine(
  words: PortalMushafWord[],
  linesPerPage: number = 15
): Map<number, PortalMushafWord[]> {
  const map = new Map<number, PortalMushafWord[]>();
  for (let i = 1; i <= linesPerPage; i++) {
    map.set(i, []);
  }
  for (const word of words || []) {
    const line = Math.max(1, Math.min(linesPerPage, word.line_number || 1));
    const list = map.get(line);
    if (list) {
      list.push(word);
    } else {
      map.set(line, [word]);
    }
  }
  return map;
}

export function groupWordsByAyah(words: PortalMushafWord[]): GroupedAyah[] {
  const order: string[] = [];
  const map = new Map<string, GroupedAyah>();

  for (const word of words || []) {
    const key = word.verse_key || `${word.surah_number}:${word.ayah_number}`;
    let group = map.get(key);
    if (!group) {
      group = {
        verseKey: key,
        surahNumber: word.surah_number,
        ayahNumber: word.ayah_number,
        surahName: surahNumberToName(word.surah_number),
        words: [],
        fullText: "",
      };
      map.set(key, group);
      order.push(key);
    }
    group.words.push(word);
  }

  return order.map((key) => {
    const group = map.get(key)!;
    const textTokens = group.words
      .filter((w) => w.char_type_name !== "end")
      .map((w) => w.text_uthmani);
    return {
      ...group,
      fullText: textTokens.join(" ").trim(),
    };
  });
}

export function isWordHiddenInMode(
  mode: LatihanMaskMode,
  wordIndexInAyah: number,
  lineNumber: number,
  revealedLineLimit: number,
  isRevealedManually: boolean
): boolean {
  if (isRevealedManually || mode === "normal") return false;
  if (mode === "sembunyi") return true;
  if (mode === "awal_ayat") return wordIndexInAyah >= 2;
  if (mode === "baris") return lineNumber > revealedLineLimit;
  return false;
}

export function buildSambungAyatDeck(words: PortalMushafWord[]): SambungAyatCard[] {
  const ayahs = groupWordsByAyah(words).filter((a) => a.fullText.length > 0);
  if (ayahs.length < 2) return [];

  const cards: SambungAyatCard[] = [];
  for (let i = 0; i < ayahs.length - 1; i++) {
    const current = ayahs[i];
    const next = ayahs[i + 1];
    cards.push({
      id: `${current.verseKey}->${next.verseKey}`,
      promptVerseKey: current.verseKey,
      promptSurahName: current.surahName,
      promptAyahNumber: current.ayahNumber,
      promptText: current.fullText,
      answerVerseKey: next.verseKey,
      answerSurahName: next.surahName,
      answerAyahNumber: next.ayahNumber,
      answerText: next.fullText,
    });
  }
  return cards;
}

export function formatDueStatusLabel(item: PortalMurajaahQueueItem): string {
  if (item.due_status === "JATUH_TEMPO") {
    if (item.days_overdue > 0) return `Terlambat ${item.days_overdue} hari`;
    if (item.mistake_count >= 2) return "Perlu koreksi muhafiz";
    return "Jatuh tempo hari ini";
  }
  if (item.due_status === "SEGERA") {
    const daysLeft = Math.abs(item.days_overdue);
    if (daysLeft === 0) return "Hari ini";
    if (daysLeft === 1) return "Besok";
    return `${daysLeft} hari lagi`;
  }
  return "Terjaga";
}

export const MISTAKE_TYPE_LABEL: Record<string, string> = {
  LUPA: "Lupa Ayat",
  TAJWID: "Tajwid",
  MAKHRAJ: "Makhraj",
  HARAKAT: "Harakat",
  WAQAF: "Waqaf",
};

export const JUZ_START_PAGE: Record<number, number> = {
  1: 1, 2: 22, 3: 42, 4: 62, 5: 82,
  6: 102, 7: 121, 8: 142, 9: 162, 10: 182,
  11: 201, 12: 222, 13: 242, 14: 262, 15: 282,
  16: 302, 17: 322, 18: 342, 19: 362, 20: 382,
  21: 402, 22: 422, 23: 442, 24: 462, 25: 482,
  26: 502, 27: 522, 28: 542, 29: 562, 30: 582,
};
