import type { TargetSekolah } from './target';
import { StatusSantri, STATUS_SANTRI_LABELS } from './enums';

export { StatusSantri, STATUS_SANTRI_LABELS };

export type JenisKelamin = "LAKI_LAKI" | "PEREMPUAN";

export const JENIS_KELAMIN_LABELS: Record<JenisKelamin, string> = {
  LAKI_LAKI: "Laki-laki",
  PEREMPUAN: "Perempuan",
};

export interface SantriLevelInfo {
  id_level: number;
  nama_level: string;
  urutan?: number;
  id_program?: number;
  program?: {
    id_program: number;
    nama_program: string;
  } | null;
}

export interface Santri {
  id_santri: number;
  nama_santri: string;
  nomor_induk_santri?: string | null;
  status?: StatusSantri;
  nomor_telepon?: string | null;
  jenis_kelamin?: JenisKelamin | null;
  tempat_lahir?: string | null;
  tanggal_lahir?: string | null;
  alamat?: string | null;
  negara_asal?: string | null;
  catatan_khusus?: string | null;
  id_sekolah: number;
  id_target: number | null;
  target?: TargetSekolah | null;
  id_level?: number | null;
  level?: SantriLevelInfo | null;
  id_halaqah: number;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  halaqah?: {
    id_halaqah: number;
    name_halaqah: string;
  };
  wali?: Array<{
    id_wali: number;
    nama_wali?: string;
    nama?: string;
    hubungan?: string;
    no_telepon?: string | null;
    nomor_telepon?: string | null;
    email?: string | null;
    is_primary_contact?: boolean;
    is_primary?: boolean;
  }>;
}
