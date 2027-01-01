import { SURAH_PAGE_START, surahNumberToName } from "@/utils/mushafUtils";
import { findJuzBySurahAndAyah } from "../modules/form/utils/findJuz";
import type {
  JenisKesalahan,
  SetoranKesalahanAyatInput,
  WorkspaceSantriItem,
  WorkspaceSetoranSnapshot,
} from "../types";

// Canonical Hafs ayah counts for Surah 1..114 (sum = 6236)
export const SURAH_AYAH_COUNTS: readonly number[] = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109,
  123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
  34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
  60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44,
  28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
  15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3,
  5, 4, 5, 6,
];

export function computeGlobalAyahId(surahNumber: number, ayahNumber: number): number | null {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) return null;
  const maxAyah = SURAH_AYAH_COUNTS[surahNumber - 1];
  if (!Number.isInteger(ayahNumber) || ayahNumber < 1 || ayahNumber > maxAyah) return null;
  let offset = 0;
  for (let i = 0; i < surahNumber - 1; i++) {
    offset += SURAH_AYAH_COUNTS[i];
  }
  return offset + ayahNumber;
}

export interface ContinueRangeResult {
  surat_mulai: string;
  ayat_mulai: number;
  surat_selesai: string;
  ayat_selesai: number;
  juz: number;
  suggestedPage?: number | null;
}

export function computeContinueFromLast(
  last: WorkspaceSetoranSnapshot | null | undefined,
  arah?: "MAJU" | "MUNDUR" | "BEBAS" | null
): ContinueRangeResult | null {
  if (!last) return null;

  if (arah === "MUNDUR") {
    const startSurah = last.start_surat_id ?? last.end_surat_id;
    const startAyat = last.start_ayat ?? last.end_ayat;
    const endSurah = last.end_surat_id ?? last.start_surat_id;
    const endAyat = last.end_ayat ?? last.start_ayat;
    if (!startSurah || !startAyat || !endSurah || !endAyat) return null;
    if (startSurah < 1 || startSurah > 114 || endSurah < 1 || endSurah > 114) {
      return null;
    }

    const totalAyatInEnd = SURAH_AYAH_COUNTS[endSurah - 1];
    let nextSurahNumber: number;
    let nextAyat: number;
    let suggestedPage: number | null;

    if (startSurah === endSurah && startAyat > 1) {
      // Lanjut mundur dalam surah yang sama
      nextSurahNumber = startSurah;
      nextAyat = startAyat - 1;
      suggestedPage = last.start_page ?? last.end_page ?? null;
    } else if (endAyat < totalAyatInEnd) {
      // Surah baru dimulai dari ayat 1 namun belum tuntas
      nextSurahNumber = endSurah;
      nextAyat = endAyat + 1;
      suggestedPage = last.end_page ?? last.start_page ?? null;
    } else {
      // Surah sebelumnya sudah selesai -> mundur ke surah sebelumnya mulai ayat 1
      const minSurah = Math.min(startSurah, endSurah);
      nextSurahNumber = minSurah > 1 ? minSurah - 1 : 1;
      nextAyat = 1;
      suggestedPage =
        SURAH_PAGE_START[nextSurahNumber] ??
        last.start_page ??
        last.end_page ??
        null;
    }

    const nextSurahName = surahNumberToName(nextSurahNumber);
    if (!nextSurahName) return null;

    return {
      surat_mulai: nextSurahName,
      ayat_mulai: nextAyat,
      surat_selesai: nextSurahName,
      ayat_selesai: nextAyat,
      juz: findJuzBySurahAndAyah(nextSurahName, nextAyat),
      suggestedPage,
    };
  }

  if (!last.end_surat_id || !last.end_ayat) return null;
  if (last.end_surat_id < 1 || last.end_surat_id > 114) return null;

  const totalAyatInCurrent = SURAH_AYAH_COUNTS[last.end_surat_id - 1];
  let nextSurahNumber = last.end_surat_id;
  let nextAyat = last.end_ayat + 1;

  if (nextAyat > totalAyatInCurrent) {
    if (last.end_surat_id < 114) {
      nextSurahNumber = last.end_surat_id + 1;
      nextAyat = 1;
    } else {
      nextAyat = totalAyatInCurrent;
    }
  }

  const nextSurahName = surahNumberToName(nextSurahNumber);
  if (!nextSurahName) return null;

  return {
    surat_mulai: nextSurahName,
    ayat_mulai: nextAyat,
    surat_selesai: nextSurahName,
    ayat_selesai: nextAyat,
    juz: findJuzBySurahAndAyah(nextSurahName, nextAyat),
    suggestedPage: last.end_page ?? last.start_page ?? null,
  };
}

export function pickNextQueueSantri(
  items: WorkspaceSantriItem[],
  currentSantriId: number | null | undefined
): WorkspaceSantriItem | null {
  if (!items || items.length === 0) return null;
  const currentIdx = items.findIndex((i) => i.id_santri === currentSantriId);

  const isEligible = (item: WorkspaceSantriItem) =>
    item.id_santri !== currentSantriId &&
    !item.sudah_setor &&
    item.absensi_status !== "IZIN" &&
    item.absensi_status !== "SAKIT" &&
    item.absensi_status !== "ALFA";

  for (let i = currentIdx + 1; i < items.length; i++) {
    if (isEligible(items[i])) return items[i];
  }
  for (let i = 0; i < Math.max(0, currentIdx); i++) {
    if (isEligible(items[i])) return items[i];
  }
  for (let i = currentIdx + 1; i < items.length; i++) {
    if (items[i].id_santri !== currentSantriId && !items[i].sudah_setor) return items[i];
  }
  for (let i = 0; i < Math.max(0, currentIdx); i++) {
    if (items[i].id_santri !== currentSantriId && !items[i].sudah_setor) return items[i];
  }
  return null;
}

export function syncTaqwimWithMistakes(
  currentTaqwim: number | undefined | null,
  mistakeCount: number
): number {
  const safeCurrent =
    typeof currentTaqwim === "number" && Number.isFinite(currentTaqwim) && currentTaqwim >= 0
      ? Math.floor(currentTaqwim)
      : 0;
  return Math.max(safeCurrent, Math.max(0, mistakeCount));
}

export function mapAiManualTagToJenisKesalahan(tag: string | null | undefined): JenisKesalahan {
  const upper = String(tag || "").trim().toUpperCase();
  if (upper.includes("TAJWID")) return "TAJWID";
  if (upper.includes("MAKHRAJ")) return "MAKHRAJ";
  if (upper.includes("HARAKAT") || upper.includes("TASYKIL")) return "HARAKAT";
  if (upper.includes("WAQAF") || upper.includes("IBTIDA")) return "WAQAF";
  return "LUPA";
}

export interface AiFindingLike {
  status: "matched" | "substituted" | "omitted";
  canonical?: string;
  manualTag?: string;
  ayahRef: {
    surahNumber: number;
    surahName: string;
    numberInSurah: number;
  };
}

/**
 * Ekstrak temuan kesalahan dari evaluasi Tahfidz AI (baik tag manual maupun
 * deteksi otomatis omitted/substituted) tanpa duplikasi per (id_ayat_global, jenis_kesalahan).
 */
export function extractAiEvaluationMistakes(
  evaluation:
    | {
        words?: AiFindingLike[];
        findings?: AiFindingLike[];
      }
    | null
    | undefined,
  manualTags: Record<string, string> | null | undefined,
  passage: {
    startSurahNumber: number;
    startSurahName: string;
    startAyah: number;
  },
): SetoranKesalahanAyatInput[] {
  const extracted: SetoranKesalahanAyatInput[] = [];
  const seen = new Set<string>();

  const findingItems: AiFindingLike[] =
    evaluation?.findings ??
    evaluation?.words?.filter(
      (w) => w.status !== "matched" || Boolean(w.manualTag),
    ) ??
    [];

  for (const word of findingItems) {
    const surahNum = word.ayahRef.surahNumber;
    const ayahNum = word.ayahRef.numberInSurah;
    const globalId = computeGlobalAyahId(surahNum, ayahNum);
    if (!globalId) continue;

    let jenis: JenisKesalahan;
    let catatan: string;

    if (word.manualTag) {
      jenis = mapAiManualTagToJenisKesalahan(String(word.manualTag));
      catatan = "Dari Tahfidz AI";
    } else if (word.status === "omitted") {
      jenis = "LUPA";
      catatan = word.canonical
        ? `Deteksi Tahfidz AI: kata terlewat (${word.canonical})`
        : "Deteksi Tahfidz AI: kata terlewat";
    } else if (word.status === "substituted") {
      jenis = "LUPA";
      catatan = word.canonical
        ? `Deteksi Tahfidz AI: kata tertukar (${word.canonical})`
        : "Deteksi Tahfidz AI: kata tertukar";
    } else {
      continue;
    }

    const dedupeKey = `${globalId}:${jenis}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    extracted.push({
      id_ayat_global: globalId,
      jenis_kesalahan: jenis,
      surah_name: word.ayahRef.surahName || surahNumberToName(surahNum),
      nomor_ayat: ayahNum,
      catatan: catatan.slice(0, 300),
    });
  }

  for (const [key, tag] of Object.entries(manualTags || {})) {
    if (!tag) continue;
    const parts = key.split(":");
    const surahNum = Number(parts[0]) || passage.startSurahNumber;
    const ayahNum = Number(parts[1]) || passage.startAyah;
    const jenis = mapAiManualTagToJenisKesalahan(String(tag));
    const globalId = computeGlobalAyahId(surahNum, ayahNum);
    if (!globalId) continue;
    const dedupeKey = `${globalId}:${jenis}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    extracted.push({
      id_ayat_global: globalId,
      jenis_kesalahan: jenis,
      surah_name: surahNumberToName(surahNum),
      nomor_ayat: ayahNum,
      catatan: "Dari Tahfidz AI",
    });
  }

  return extracted;
}
