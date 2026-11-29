import type { TargetSekolah } from './target';

export type HubunganWali = 'AYAH' | 'IBU' | 'KAKEK' | 'NENEK' | 'PAMAN' | 'WALI' | 'LAINNYA';

export interface SantriWali {
  id_wali: number;
  id_santri: number;
  nama_wali: string;
  hubungan: HubunganWali;
  no_telepon?: string | null;
  email?: string | null;
  is_primary_contact: boolean;
  wa_opt_in: boolean;
  created_at?: string;
}

export interface Santri {
  id_santri: number;
  nama_santri: string;
  nomor_induk_santri?: string | null;
  nomor_telepon?: string | null;
  status?: 'AKTIF' | 'NONAKTIF' | 'LULUS' | 'CUTI';
  id_sekolah: number;
  id_target: number | null;
  target?: TargetSekolah | null;
  id_level?: number | null;
  id_halaqah: number;
  wali?: SantriWali[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  halaqah?: {
    id_halaqah: number;
    name_halaqah: string;
  };
}

export interface CreateSantriRequest {
  nama_santri: string;
  nomor_telepon?: string;
  nomor_induk_santri?: string;
  id_target?: number | null;
  id_level?: number | null;
  id_halaqah: number;
}

export interface UpdateSantriRequest {
  nama_santri?: string;
  nomor_telepon?: string;
  nomor_induk_santri?: string | null;
  id_target?: number | null;
  id_level?: number | null;
  id_halaqah?: number;
}
