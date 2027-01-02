import {
  MAX_ACTIVE_KATEGORI,
  type KategoriSetoran,
} from "../types/kategori.types";

export interface KategoriSummary {
  total: number;
  quranCount: number;
  nonQuranCount: number;
  remainingSlots: number;
  isLimitReached: boolean;
}

export function getKategoriSummary(
  list: KategoriSetoran[],
  maxActive: number = MAX_ACTIVE_KATEGORI
): KategoriSummary {
  const total = list.length;
  const quranCount = list.filter(
    (kat) => !kat.jenis_konten || kat.jenis_konten === "QURAN"
  ).length;
  const nonQuranCount = Math.max(0, total - quranCount);
  const remainingSlots = Math.max(0, maxActive - total);
  return {
    total,
    quranCount,
    nonQuranCount,
    remainingSlots,
    isLimitReached: total >= maxActive,
  };
}

export function isKategoriLocked(
  kat: KategoriSetoran | null | undefined
): boolean {
  return (kat?._count?.setoran ?? 0) > 0;
}

export function validateKategoriInput(
  nama: string,
  deskripsi?: string
): { namaError?: string; deskripsiError?: string; valid: boolean } {
  const trimmedName = nama.trim();
  const trimmedDesc = (deskripsi ?? "").trim();

  let namaError: string | undefined;
  let deskripsiError: string | undefined;

  if (!trimmedName) {
    namaError = "Nama kategori wajib diisi.";
  } else if (trimmedName.length > 100) {
    namaError = "Nama kategori maksimal 100 karakter.";
  }

  if (trimmedDesc.length > 300) {
    deskripsiError = "Deskripsi maksimal 300 karakter.";
  }

  return {
    namaError,
    deskripsiError,
    valid: !namaError && !deskripsiError,
  };
}
