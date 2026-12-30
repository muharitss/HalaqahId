import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  buildSambungAyatDeck,
  formatDueStatusLabel,
  groupWordsByAyah,
  groupWordsByLine,
  isWordHiddenInMode,
} from "../utils/latihanUtils";
import {
  getPracticedSurahIdsToday,
  getTodayPracticeStats,
  loadPracticeSessions,
  recordPracticeSession,
} from "../utils/selfPracticeStorage";
import type { PortalMurajaahQueueItem, PortalMushafWord } from "../types";

const sampleWords: PortalMushafWord[] = [
  { position: 1, text_uthmani: "عَمَّ", line_number: 1, char_type_name: "word", verse_key: "78:1", surah_number: 78, ayah_number: 1 },
  { position: 2, text_uthmani: "يَتَسَآءَلُونَ", line_number: 1, char_type_name: "word", verse_key: "78:1", surah_number: 78, ayah_number: 1 },
  { position: 3, text_uthmani: "﴿1﴾", line_number: 1, char_type_name: "end", verse_key: "78:1", surah_number: 78, ayah_number: 1 },
  { position: 4, text_uthmani: "عَنِ", line_number: 2, char_type_name: "word", verse_key: "78:2", surah_number: 78, ayah_number: 2 },
  { position: 5, text_uthmani: "ٱلنَّبَإِ", line_number: 2, char_type_name: "word", verse_key: "78:2", surah_number: 78, ayah_number: 2 },
  { position: 6, text_uthmani: "ٱلْعَظِيمِ", line_number: 2, char_type_name: "word", verse_key: "78:2", surah_number: 78, ayah_number: 2 },
  { position: 7, text_uthmani: "﴿2﴾", line_number: 2, char_type_name: "end", verse_key: "78:2", surah_number: 78, ayah_number: 2 },
  { position: 8, text_uthmani: "إِنَّا", line_number: 3, char_type_name: "word", verse_key: "79:1", surah_number: 79, ayah_number: 1 },
  { position: 9, text_uthmani: "﴿1﴾", line_number: 3, char_type_name: "end", verse_key: "79:1", surah_number: 79, ayah_number: 1 },
];

const createMemoryStorage = (): Storage => {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
};

describe("Portal latihanUtils", () => {
  it("groups words by line up to linesPerPage", () => {
    const map = groupWordsByLine(sampleWords, 15);
    expect(map.size).toBe(15);
    expect(map.get(1)).toHaveLength(3);
    expect(map.get(2)).toHaveLength(4);
    expect(map.get(3)).toHaveLength(2);
    expect(map.get(15)).toHaveLength(0);
  });

  it("groups words by ayah without end marker in fullText", () => {
    const groups = groupWordsByAyah(sampleWords);
    expect(groups).toHaveLength(3);
    expect(groups[0].verseKey).toBe("78:1");
    expect(groups[0].fullText).toBe("عَمَّ يَتَسَآءَلُونَ");
    expect(groups[1].verseKey).toBe("78:2");
    expect(groups[1].fullText).toBe("عَنِ ٱلنَّبَإِ ٱلْعَظِيمِ");
  });

  it("evaluates masking across all 4 modes and manual reveal override", () => {
    expect(isWordHiddenInMode("normal", 3, 5, 1, false)).toBe(false);
    expect(isWordHiddenInMode("sembunyi", 0, 1, 1, false)).toBe(true);
    expect(isWordHiddenInMode("sembunyi", 0, 1, 1, true)).toBe(false);
    expect(isWordHiddenInMode("awal_ayat", 0, 1, 1, false)).toBe(false);
    expect(isWordHiddenInMode("awal_ayat", 1, 1, 1, false)).toBe(false);
    expect(isWordHiddenInMode("awal_ayat", 2, 1, 1, false)).toBe(true);
    expect(isWordHiddenInMode("awal_ayat", 2, 1, 1, true)).toBe(false);
    expect(isWordHiddenInMode("baris", 0, 2, 2, false)).toBe(false);
    expect(isWordHiddenInMode("baris", 0, 3, 2, false)).toBe(true);
    expect(isWordHiddenInMode("baris", 0, 3, 2, true)).toBe(false);
  });

  it("builds sambung ayat deck including cross-surah pairs and handles single ayah", () => {
    const deck = buildSambungAyatDeck(sampleWords);
    expect(deck).toHaveLength(2);
    expect(deck[0].id).toBe("78:1->78:2");
    expect(deck[1].id).toBe("78:2->79:1");

    const singleAyahDeck = buildSambungAyatDeck(sampleWords.slice(0, 3));
    expect(singleAyahDeck).toEqual([]);
  });

  it("formats due status labels clearly in Bahasa Indonesia", () => {
    const base = {
      id_surat: 78,
      nama_surat: "An-Naba'",
      nama_arab: null,
      status: "SELESAI",
      persentase: 100,
      ayat_terakhir: 40,
      jumlah_ayat: 40,
      total_pengulangan: 0,
      last_activity: null,
      days_since_review: null,
      srs_interval_days: 3,
      srs_ease_factor: 2.5,
      next_murajaah_due: "2026-12-30T00:00:00Z",
      days_overdue: 0,
      due_status: "JATUH_TEMPO",
      priority: "HIGH",
      urgency_score: 120,
      mistake_count: 0,
      kesalahan_score: 0,
      start_page: 582,
      rekomendasi_porsi: "Ulangi penuh",
    } satisfies PortalMurajaahQueueItem;

    expect(formatDueStatusLabel({ ...base, due_status: "JATUH_TEMPO", days_overdue: 4 })).toBe(
      "Terlambat 4 hari"
    );
    expect(formatDueStatusLabel({ ...base, due_status: "JATUH_TEMPO", days_overdue: 0 })).toBe(
      "Jatuh tempo hari ini"
    );
    expect(
      formatDueStatusLabel({ ...base, due_status: "JATUH_TEMPO", days_overdue: -1, mistake_count: 2 })
    ).toBe("Perlu koreksi muhafiz");
    expect(formatDueStatusLabel({ ...base, due_status: "SEGERA", days_overdue: -1 })).toBe("Besok");
    expect(formatDueStatusLabel({ ...base, due_status: "SEGERA", days_overdue: -2 })).toBe(
      "2 hari lagi"
    );
    expect(formatDueStatusLabel({ ...base, due_status: "TERJAGA", days_overdue: -5 })).toBe(
      "Terjaga"
    );
  });
});

describe("Portal selfPracticeStorage", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMemoryStorage());
  });

  it("isolates sessions per scopeKey and caps history at 50 entries", () => {
    const now = new Date("2026-12-30T10:00:00");
    for (let i = 0; i < 55; i++) {
      recordPracticeSession(
        "sekolah-a:nis001",
        {
          mode: "mushaf",
          page: 582 + (i % 5),
          surah_id: 78,
          surah_name: "An-Naba'",
          rating: i % 2 === 0 ? "LANCAR" : "RAGU",
        },
        now
      );
    }
    recordPracticeSession(
      "sekolah-b:nis999",
      {
        mode: "sambung-ayat",
        page: 604,
        surah_id: 114,
        surah_name: "An-Nas",
        rating: "ULANG",
        total_items: 4,
        lancar_count: 1,
      },
      now
    );

    const sessionsA = loadPracticeSessions("sekolah-a:nis001");
    const sessionsB = loadPracticeSessions("sekolah-b:nis999");

    expect(sessionsA).toHaveLength(50);
    expect(sessionsB).toHaveLength(1);
    expect(sessionsB[0].surah_id).toBe(114);
  });

  it("computes today practiced surahs and stats correctly", () => {
    const today = new Date("2026-12-30T12:00:00");
    const yesterday = new Date("2026-12-29T12:00:00");

    recordPracticeSession(
      "demo:001",
      { mode: "mushaf", page: 582, surah_id: 78, rating: "LANCAR" },
      today
    );
    recordPracticeSession(
      "demo:001",
      { mode: "sambung-ayat", page: 583, surah_id: 79, rating: "RAGU" },
      today
    );
    recordPracticeSession(
      "demo:001",
      { mode: "mushaf", page: 604, surah_id: 114, rating: "ULANG" },
      yesterday
    );

    const sessions = loadPracticeSessions("demo:001");
    const practicedToday = getPracticedSurahIdsToday(sessions, today);
    const stats = getTodayPracticeStats(sessions, today);

    expect(practicedToday).toEqual(new Set([78, 79]));
    expect(stats).toEqual({
      totalSessions: 2,
      lancarCount: 1,
      raguCount: 1,
      ulangCount: 0,
    });
  });
});
