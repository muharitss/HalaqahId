export type { LevelHafalan, ProgramTahfidz } from "@/types/domain/program";

export interface CreateProgramPayload {
  nama_program: string;
  deskripsi?: string | null;
}

export interface UpdateProgramPayload {
  nama_program?: string;
  deskripsi?: string | null;
}

export interface CreateLevelPayload {
  nama_level: string;
  urutan?: number;
  target_juz_min?: number | null;
  target_juz_max?: number | null;
  keterangan?: string | null;
}

export interface UpdateLevelPayload {
  nama_level?: string;
  urutan?: number;
  target_juz_min?: number | null;
  target_juz_max?: number | null;
  keterangan?: string | null;
}

export interface CurriculumPresetLevel {
  nama_level: string;
  urutan: number;
  target_juz_min: number | null;
  target_juz_max: number | null;
  keterangan: string;
}

export interface CurriculumPresetTarget {
  nama_target: string;
  tipe: "HARIAN" | "MINGGUAN" | "BULANAN" | "SEMESTER" | "GLOBAL";
  nilai_target: number;
  satuan: "BARIS" | "HALAMAN" | "AYAT" | "JUZ";
  deskripsi: string;
  hari_aktif: string | null;
  start_juz: number;
  end_juz: number;
  arah: "MAJU" | "MUNDUR" | "BEBAS";
}

export interface CurriculumPreset {
  code: string;
  nama_program: string;
  deskripsi: string;
  cocok_untuk: string;
  levels: CurriculumPresetLevel[];
  default_target: CurriculumPresetTarget;
}

export interface ApplyCurriculumPresetResult {
  preset_code: string;
  program: import("@/types/domain/program").ProgramTahfidz;
  levels_created: number;
  target_created: { id_target: number; nama_target: string } | null;
}
