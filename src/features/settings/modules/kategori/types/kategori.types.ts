import type {
  JenisKategoriSetoran,
  JenisKontenSetoran,
} from "@/features/sekolah/api/services/sekolahService";

export type { JenisKategoriSetoran, JenisKontenSetoran };

export const JENIS_KONTEN_OPTIONS: Array<{
  value: JenisKontenSetoran;
  label: string;
  description: string;
}> = [
  { value: "QURAN", label: "Al-Quran", description: "Terhubung ke Mushaf 15 baris, Juz, Surah & Ayat" },
  { value: "HADITS", label: "Hadits", description: "Nama kitab, nomor hadits, dan judul materi" },
  { value: "DOA_DZIKIR", label: "Doa & Dzikir", description: "Judul doa/dzikir dan keterangan" },
  { value: "MATAN", label: "Matan / Nazham", description: "Nama kitab/matan dan judul bab/bait" },
  { value: "CUSTOM", label: "Materi Kustom", description: "Materi bebas sesuai kebutuhan lembaga" },
];

export const JENIS_KATEGORI_OPTIONS: Array<{
  value: JenisKategoriSetoran;
  label: string;
}> = [
  { value: "ZIYADAH", label: "Ziyadah (Hafalan Baru)" },
  { value: "MURAJAAH", label: "Murajaah (Pengulangan)" },
  { value: "BACAAN", label: "Bacaan / Tahsin" },
  { value: "TASMI", label: "Tasmi'" },
  { value: "LAINNYA", label: "Lainnya" },
];

export const MAX_ACTIVE_KATEGORI = 15;

export function getJenisKontenLabel(value?: JenisKontenSetoran | string | null): string {
  const match = JENIS_KONTEN_OPTIONS.find((opt) => opt.value === value);
  return match?.label ?? "Al-Quran";
}

export function getJenisKategoriLabel(value?: JenisKategoriSetoran | string | null): string {
  const match = JENIS_KATEGORI_OPTIONS.find((opt) => opt.value === value);
  return match?.label ?? "Lainnya";
}

export interface KategoriSetoran {
  id_kategori: number;
  nama_kategori: string;
  jenis_kategori?: JenisKategoriSetoran;
  jenis_konten?: JenisKontenSetoran;
  deskripsi: string | null;
  perlu_validasi_urutan?: boolean;
  id_rubrik?: number | null;
  rubrik?: {
    id_rubrik: number;
    nama: string;
  } | null;
  _count?: {
    setoran: number;
  };
}
